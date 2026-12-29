import { errorOnce } from '../warn.js';
import type { GpuChannel } from './side.js';
import { type GpuBuffer, type GpuDevice, MAP_READ, Usage } from './webgpu.js';

/**
 * One channel's folded values, copied back from the GPU: the registered subjects in the order the
 * fold used, each with the channel's `axes` numbers.
 *
 * @category gpu
 */
export interface GpuRead<I> {
  /**
   * `subjects.length × axes` numbers; subject `i`'s axis `a` at `i * axes + a`. An `into` of
   * exactly this length is returned as is. For a longer `into`, this is a view of its first
   * numbers on the same buffer. Omit `into` or give one that's too short to get a new array.
   */
  readonly values: Float32Array;
  readonly axes: number;
  /** The mix time of the fold these came from. */
  readonly now: number;
  /** The host's timestamp at that frame's sync. */
  readonly timestamp: number;
  /** The registered subjects the fold used, in its order. */
  readonly subjects: readonly I[];
}

/** A fold the side made: where its channels sit, and when it was made. */
export interface Fold<I> {
  readonly out: GpuBuffer;
  readonly outputs: ReadonlyMap<string, GpuChannel>;
  /** `mix.frame` when it folded. */
  readonly frame: number;
  /** `mix.seq` when it folded. */
  readonly seq: number;
  readonly now: number;
  readonly timestamp: number;
  readonly list: readonly I[];
}

/** A buffer of `bytes` the GPU copies into and the CPU maps to read. */
export function staging(device: GpuDevice, bytes: number, label: string): GpuBuffer {
  return device.createBuffer({ size: bytes, usage: Usage.MAP_READ | Usage.COPY_DST, label });
}

/** One copy from a GPU buffer into a staging buffer, in bytes. */
export interface Copy {
  readonly from: GpuBuffer;
  readonly offset: number;
  readonly at: number;
  readonly bytes: number;
}

/**
 * Submits `copies` into `into` and maps it to read: then `mapped(true)` once it is, or
 * `mapped(false)` where the map is refused, as on a device lost before it settles. Unmapping or
 * destroying `into` after is the caller's.
 */
export function mapCopy(
  device: GpuDevice,
  into: GpuBuffer,
  copies: readonly Copy[],
  mapped: (ok: boolean) => void,
): void {
  const enc = device.createCommandEncoder();
  for (const c of copies) enc.copyBufferToBuffer(c.from, c.offset, into, c.at, c.bytes);
  device.queue.submit([enc.finish()]);
  into.mapAsync(MAP_READ).then(
    () => mapped(true),
    () => mapped(false),
  );
}

/** The most staging buffers the ring holds. */
export const SLOTS = 3;

interface Slot {
  buffer: GpuBuffer;
  busy: boolean;
}

/** Where one channel goes in a staging buffer. */
interface Part {
  readonly name: string;
  readonly offset: number;
  readonly axes: number;
  readonly at: number;
  readonly bytes: number;
}

/**
 * One channel's copy out of one fold: its values in an array the readback reuses, kept while the
 * copy is held or a read is still taking them.
 */
interface Shot<I> {
  readonly name: string;
  readonly generation: number;
  readonly meta: Omit<GpuRead<I>, 'values'>;
  values: Float32Array | null;
  /** Reads still taking the values. */
  takers: number;
  held: boolean;
  /** The read handed out to reads given no array, made at the first. */
  fresh: GpuRead<I> | null;
}

/** The newest copy of one channel, and the fold it came from. */
interface Held<I> {
  readonly fold: Fold<I>;
  readonly shot: Shot<I>;
  /** Whether the copy mapped. */
  readonly done: Promise<boolean>;
}

/** The most spare arrays the readback keeps a channel. */
const SPARE = 2;

/**
 * Copies a fold's read channels into a ring of mapped staging buffers. A frame whose copy finds no
 * free buffer skips it rather than wait, and reads keep the copy they had.
 */
export class Readback<I> {
  private readonly wanted = new Set<string>();
  private last: Fold<I> | null = null;
  private previous: Fold<I> | null = null;
  private attempted = Number.NaN;
  /** The channels of `last` copied so far. */
  private copied = new Set<string>();
  private readonly held = new Map<string, Held<I>>();
  /** Arrays a channel's copies left, to copy the next into. */
  private generation = 0;
  private readonly spare = new Map<string, Float32Array[]>();
  private readonly slots: Slot[] = [];
  /** The output a waiting copy can still use, even after registration changes. */
  private source: Fold<I> | null = null;
  private readonly queued = new Map<
    string,
    {
      promise: Promise<GpuRead<I> | null>;
      resolve: (result: GpuRead<I> | null | Promise<GpuRead<I> | null>) => void;
    }
  >();
  /** How to resolve each copy still mapping. */
  private readonly waiting = new Set<() => void>();
  /** The channels a turn could not copy, and the frame that turn opened. */
  private readonly skipped = new Set<string>();
  private skippedFrame = Number.NaN;
  private closed = false;

  constructor(private readonly device: GpuDevice) {}

  /** Marks `name` read since the last copy, so the next turn copies it. */
  want(name: string): void {
    if (!this.closed) this.wanted.add(name);
  }

  /** Records the side's newest fold. */
  fold(f: Fold<I>): void {
    if (this.closed) return;
    this.attempted = f.frame;
    this.last = f;
    this.source = f;
    this.copied = new Set();
    for (const name of this.held.keys()) if (!f.outputs.has(name)) this.unhold(name);
  }

  /** Copies wanted channels from the preceding attempted frame, before it is overwritten. */
  turn(frame: number, seq: number): void {
    if (this.closed || this.attempted === frame) return;
    const f = this.last;
    this.previous =
      f !== null && f.frame === this.attempted && f.seq >= seq - 1 && f.seq <= seq ? f : null;
    this.attempted = frame;
    for (const [name, h] of this.held)
      if (!this.wanted.has(name) && h.fold.seq < seq - 1) this.unhold(name);
    if (f === null || this.previous !== f) {
      this.wanted.clear();
      return;
    }
    const names = [...this.wanted].filter((n) => f.outputs.has(n) && !this.copied.has(n));
    if (f.seq !== seq) this.wanted.clear();
    if (names.length === 0) return;
    const parts = layout(f, names);
    const slot = this.slot(size(parts));
    if (slot === null) {
      if (this.skippedFrame !== frame) this.skipped.clear();
      this.skippedFrame = frame;
      for (const name of names) this.skipped.add(name);
    } else this.copy(f, parts, slot);
  }

  /**
   * The newest copy of `name` from a fold before `frame`, if that fold was made at most one `seq`
   * before `seq` or this channel's copy was skipped. Otherwise copies the current fold, or gives
   * an older copy of the channel if all staging slots are busy. Resolves `null`
   * when there is no fold holding `name`, and never rejects. On a real device loss, a map that
   * resolves with zeros before the loss is reported may still reach the host. Copies the values into
   * `into` where it holds them all.
   */
  read(name: string, frame: number, into?: Float32Array): Promise<GpuRead<I> | null> {
    if (this.closed) return Promise.resolve(null);
    let h = this.held.get(name);
    const skipped = this.skippedFrame === frame && this.skipped.has(name);
    if (
      h === undefined ||
      !((h.fold === this.last && h.fold.frame === frame) || h.fold === this.previous || skipped)
    ) {
      const f = this.last;
      if (f === null || !f.outputs.has(name)) return Promise.resolve(null);
      const parts = layout(f, [name]);
      const slot = this.slot(size(parts));
      if (slot !== null) {
        this.copy(f, parts, slot);
        h = this.held.get(name) as Held<I>;
      } else if (h === undefined) {
        const pending = this.enqueue(name);
        if (into === undefined) return pending;
        return pending.then((read) => {
          if (read === null || into.length < read.values.length) return read;
          into.set(read.values);
          const values =
            into.length === read.values.length ? into : into.subarray(0, read.values.length);
          return { ...read, values };
        });
      }
    }
    return this.result(h, into);
  }

  private enqueue(name: string): Promise<GpuRead<I> | null> {
    const queued = this.queued.get(name);
    if (queued !== undefined) return queued.promise;
    let resolve!: (result: GpuRead<I> | null | Promise<GpuRead<I> | null>) => void;
    const promise = new Promise<GpuRead<I> | null>((done) => {
      resolve = done;
    });
    this.queued.set(name, { promise, resolve });
    return promise;
  }

  /** Gives newly free staging to readers that have no copy to use yet. */
  private drain(): void {
    for (const [name, pending] of this.queued) {
      const f = this.source;
      try {
        if (f === null || !f.outputs.has(name)) {
          pending.resolve(null);
        } else {
          const parts = layout(f, [name]);
          const slot = this.slot(size(parts));
          if (slot === null) return;
          this.copy(f, parts, slot);
          const h = this.held.get(name) as Held<I>;
          pending.resolve(this.result(h));
          if (f !== this.last) this.unhold(name);
        }
      } catch {
        pending.resolve(null);
      }
      this.queued.delete(name);
    }
  }

  private result(h: Held<I>, into?: Float32Array): Promise<GpuRead<I> | null> {
    const shot = h.shot;
    shot.takers++;
    return h.done.then((mapped) => {
      shot.takers--;
      if (!mapped) this.unholdFailed(shot, h.fold);
      const values = shot.values;
      const read = !this.closed && mapped && values !== null ? this.take(shot, values, into) : null;
      this.release(shot);
      return read;
    });
  }

  /** A shot's values as a read: in `into` where it holds them, else in the shot's own copy. */
  private take(shot: Shot<I>, values: Float32Array, into?: Float32Array): GpuRead<I> {
    if (into !== undefined && into.length >= values.length) {
      into.set(values);
      const out = into.length === values.length ? into : into.subarray(0, values.length);
      return { ...shot.meta, values: out };
    }
    shot.fresh ??= { ...shot.meta, values: values.slice() };
    return shot.fresh;
  }

  /** Lets go of `name`'s held copy. */
  private unhold(name: string): void {
    const h = this.held.get(name);
    if (h === undefined) return;
    this.held.delete(name);
    h.shot.held = false;
    this.release(h.shot);
  }

  private unholdFailed(shot: Shot<I>, fold: Fold<I>): void {
    if (this.held.get(shot.name)?.shot !== shot) return;
    this.unhold(shot.name);
    if (this.last === fold) this.copied.delete(shot.name);
  }

  /** Gives a shot's array back for the next copy, once nothing holds or takes it. */
  private release(shot: Shot<I>): void {
    if (shot.held || shot.takers > 0 || shot.values === null) return;
    if (!this.closed && shot.generation === this.generation) {
      const spare = this.spare.get(shot.name) ?? [];
      if (spare.length < SPARE) spare.push(shot.values);
      this.spare.set(shot.name, spare);
    }
    shot.values = null;
  }

  /** An array of `length` for `name`'s next copy, reusing a spare. */
  private array(name: string, length: number): Float32Array {
    const spare = this.spare.get(name);
    while (spare !== undefined && spare.length > 0) {
      const a = spare.pop() as Float32Array;
      if (a.length === length) return a;
    }
    return new Float32Array(length);
  }

  /** Forgets the last fold and copies after a relist or a frame with no outputs. */
  forget(relist = false): void {
    this.last = null;
    if (!relist) this.discardSource();
    this.previous = null;
    this.wanted.clear();
    this.copied = new Set();
    this.generation++;
    this.spare.clear();
    for (const name of this.held.keys()) this.unhold(name);
    this.skipped.clear();
    this.skippedFrame = Number.NaN;
  }

  /** A failed attempt supersedes an earlier success in the same frame. */
  fail(): void {
    this.last = null;
    this.copied.clear();
    this.discardSource();
  }

  /** The output may no longer be copied, including after a failed submission. */
  discardSource(): void {
    this.source = null;
    for (const pending of this.queued.values()) pending.resolve(null);
    this.queued.clear();
  }

  /**
   * Resolves waiting reads with null and answers null from now on; destroys the staging buffers
   * where `destroy`. Only the first call does anything.
   */
  close(destroy: boolean): void {
    if (this.closed) return;
    this.closed = true;
    for (const resolve of this.waiting) resolve();
    this.waiting.clear();
    this.discardSource();
    if (destroy) for (const s of this.slots) s.buffer.destroy();
    this.slots.length = 0;
    for (const name of this.held.keys()) this.unhold(name);
    this.spare.clear();
    this.wanted.clear();
    this.last = null;
    this.previous = null;
  }

  /** A free slot that holds `bytes`, remaking a smaller one or adding one while there are fewer than `SLOTS`. */
  private slot(bytes: number): Slot | null {
    const free = this.slots.filter((s) => !s.busy);
    let s = free.find((f) => f.buffer.size >= bytes);
    if (s === undefined && free[0] !== undefined) {
      s = free[0];
      s.buffer.destroy();
      s.buffer = this.make(bytes);
    } else if (s === undefined && this.slots.length < SLOTS) {
      s = { buffer: this.make(bytes), busy: false };
      this.slots.push(s);
    }
    if (s === undefined) return null;
    s.busy = true;
    return s;
  }

  private make(bytes: number): GpuBuffer {
    return staging(this.device, bytes, 'blits gpu readback');
  }

  /** Copies `parts` of `f` into `slot` and maps it. */
  private copy(f: Fold<I>, parts: readonly Part[], slot: Slot): void {
    const buffer = slot.buffer;
    const { now, timestamp, list: subjects } = f;
    const shots = parts.map(
      (p): Shot<I> => ({
        name: p.name,
        generation: f === this.last ? this.generation : -1,
        meta: { axes: p.axes, now, timestamp, subjects },
        values: null,
        takers: 0,
        held: true,
        fresh: null,
      }),
    );
    let resolve: (mapped: boolean) => void = () => {};
    const done = new Promise<boolean>((r) => {
      resolve = r;
    });
    const close = () => resolve(false);
    this.waiting.add(close);
    const end = (mapped: boolean) => {
      this.waiting.delete(close);
      if (this.closed) return resolve(false);
      let ok = false;
      try {
        if (mapped) {
          const range = buffer.getMappedRange();
          parts.forEach((p, i) => {
            const shot = shots[i] as Shot<I>;
            if (!shot.held && shot.takers === 0) return;
            const from = new Float32Array(range, p.at, p.bytes / 4);
            const values =
              shot.generation === this.generation
                ? this.array(p.name, p.bytes / 4)
                : new Float32Array(p.bytes / 4);
            values.set(from);
            shot.values = values;
          });
          ok = true;
        }
      } catch (err) {
        errorOnce(this, `a gpu read could not copy its values out, so it resolves null: ${err}`);
      } finally {
        if (mapped) buffer.unmap();
        slot.busy = false;
        if (!ok) for (const shot of shots) this.unholdFailed(shot, f);
        resolve(ok);
        if (this.queued.size > 0) this.drain();
      }
    };
    try {
      mapCopy(
        this.device,
        buffer,
        parts.map((p) => ({ from: f.out, offset: p.offset, at: p.at, bytes: p.bytes })),
        end,
      );
    } catch (error) {
      this.waiting.delete(close);
      slot.busy = false;
      throw error;
    }
    parts.forEach((p, i) => {
      this.copied.add(p.name);
      this.unhold(p.name);
      this.held.set(p.name, { fold: f, shot: shots[i] as Shot<I>, done });
    });
  }
}

/** Packs `names` back to back, each `list.length × axes` floats. */
function layout<I>(f: Fold<I>, names: readonly string[]): Part[] {
  let at = 0;
  return names.map((name) => {
    const c = f.outputs.get(name) as GpuChannel;
    if (c.stride !== c.axes * 4)
      throw new Error(`blits: gpu channel ${name} has stride ${c.stride}, not ${c.axes * 4}`);
    const bytes = f.list.length * c.axes * 4;
    const part = { name, offset: c.offset, axes: c.axes, at, bytes };
    at += bytes;
    return part;
  });
}

function size(parts: readonly Part[]): number {
  const p = parts[parts.length - 1] as Part;
  return p.at + p.bytes;
}
