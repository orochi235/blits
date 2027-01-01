import type { Tape, TapeOp } from '../../../types.js';
import type { Filed } from '../../history/tape/stagger-branches.js';
import type { Place } from '../../voice/stagger/staggers.js';

/** The least host ms a rebase or a jump holds the mix clock for under a tape. */
export const HELD = 2 ** -10;

/**
 * The host ms a rebase or a jump at host time `u` holds the mix clock for under a tape: a power of
 * two of at least `HELD` and an ulp of `u`, so the frame after it has a host time of its own and
 * representing the step takes at least one distinct floating-point timestamp.
 */
export function held(u: number): number {
  const a = Math.abs(u);
  if (!Number.isFinite(a) || a < 2 ** 43) return HELD;
  return 2 ** (Math.floor(Math.log2(a)) - 52);
}

const bits = new DataView(new ArrayBuffer(8));

/** The next number above `x`. */
export function above(x: number): number {
  if (x === Number.NEGATIVE_INFINITY) return -Number.MAX_VALUE;
  if (Number.isNaN(x) || x === Number.POSITIVE_INFINITY) return x;
  if (x === 0) return Number.MIN_VALUE;
  bits.setFloat64(0, x);
  const n = bits.getBigInt64(0);
  // Doubles of one sign order as their bit patterns do, so a step of one is the next number up.
  bits.setBigInt64(0, x > 0 ? n + 1n : n - 1n);
  return bits.getFloat64(0);
}

/** Where a recorded call was made: its mix time, its host time and the frame it was made in. */
export interface Stamp {
  at: number;
  u: number;
  seq: number;
  /** A jump the host made at the end of the tape, which a replay makes where it was made. */
  jump: boolean;
  /** Exact host reading before the jump held the clock. */
  beforeJump?: number;
  /** Made in a frame a rebase held the clock a step for, which a replay holds it for again. */
  held?: number;
  /** Host time a grouped rebase took out at this frame. */
  rebaseGap?: number;
  /** The slots of the mixes it was made on that had yet to be read that frame; absent for none. */
  earlySlots?: readonly number[];
  /** The slots of those that had been. */
  lateSlots?: readonly number[];
  /** The mixes read by the end of this frame, on its last recorded call. */
  readSlots?: readonly number[];
  /** Saved stagger answers for a branch this call starts. */
  stagger?: Filed;
  evicted?: true;
}

/** The host time before a recorded jump made its held step. */
export function jumpFrom(s: Stamp): number {
  return s.jump ? (s.beforeJump ?? s.u - (s.held ?? held(s.u))) : s.u;
}

/** Before the first sync there is no host time; calls made then play again before any other. */
const unsynced: Stamp = {
  at: Number.NEGATIVE_INFINITY,
  u: Number.NEGATIVE_INFINITY,
  seq: Number.NEGATIVE_INFINITY,
  jump: false,
};

/** A call's stamp `k`, the stamp `prev` of the call before it, and where it was made. */
export interface Made extends WakeStretch {
  prev: number;
  s: Stamp;
  key?: string | number;
  /** Shared grid intervals installed by this call, including its nested writes. */
  sharedGrids?: ReadonlySet<number> | undefined;
  /** The preceding applied entry, while the tape still holds it. */
  previous?: WeakRef<Made>;
}

export interface WakeStretch {
  readonly k: number;
  wakes?: Set<WakeRecord>;
  evicted?: true;
}

export interface WakeRecord {
  after: WakeStretch;
  readonly place: Place;
  expired?: true;
}

interface EntryEvictions {
  readonly outer: EntryEvictions | undefined;
  wakes?: Map<WakeStretch, Set<WakeRecord>>;
}

/**
 * Where each call on a transport's tape was made. The tape stamps a call with its host time, which
 * a seek back takes back, so a call on a new branch can share its stamp with one on the old; each
 * is told apart by the stamp of the call before it too, stepped up where a call on another branch has
 * both. A frame at the host time the one before it
 * made calls at stamps its own just past theirs, so stamps rise from frame to frame. A replay goes
 * by these, since a jump or a drive can part host time from mix time.
 */
export class Stamps {
  /** Keyed by the tape's id for the call where it gives one, otherwise by adjacent timestamps. */
  private made = new Map<string | number, Made | WeakRef<Made>>();
  private disposed = new FinalizationRegistry<{ key: string | number; ref: WeakRef<Made> }>(
    ({ key, ref }) => {
      if (this.made.get(key) === ref) this.made.delete(key);
    },
  );
  /** The stamp of the last call let go of from the front, which the first the tape holds came after. */
  floor = Number.NEGATIVE_INFINITY;
  /** Wakes between the history boundary and the first retained call. */
  root: WakeStretch = { k: Number.NEGATIVE_INFINITY };
  private recording: EntryEvictions | undefined;
  /** Whether any call has been kept by its timestamps. */
  private paired = false;
  private byOperation = new WeakMap<object, Made>();
  /** The last call minted by the live frame, until that frame ends. */
  frameCall: Stamp | undefined;
  /** Counts eviction notices so a caller can distinguish tapes that report what they discarded. */
  evictions = 0;

  /** The stamp of the call being recorded, which the tape's clock reads. */
  get current(): number {
    return this.k;
  }
  private k = Number.NEGATIVE_INFINITY;
  /** The frame a rebase held the clock a step for. */
  private heldSeq = Number.NaN;
  private step = 0;
  private rebaseGap: number | undefined;
  private beforeJump: number | undefined;

  checkpoint(): () => void {
    const { heldSeq, step, rebaseGap, beforeJump, frameCall } = this;
    return () => {
      this.hold(heldSeq, step, rebaseGap, beforeJump);
      this.frameCall = frameCall;
    };
  }

  /** Records which mixes completed a read after the last call of this frame. */
  finishFrame(seq: number, mixes: readonly { slot: number; looked: boolean }[]): void {
    const call = this.frameCall;
    if (call?.seq !== seq) return;
    const read: number[] = [];
    for (const mix of mixes) if (mix.looked) read.push(mix.slot);
    if (read.length > 0) call.readSlots = read;
  }

  /** Notes that a rebase held the clock a step for frame `seq`. */
  hold(seq: number, step: number, rebaseGap?: number, beforeJump?: number): void {
    this.heldSeq = seq;
    this.step = step;
    this.rebaseGap = rebaseGap;
    this.beforeJump = beforeJump;
  }

  /** Notes a call made at `s`, after the call stamped `prev`; `current` is its stamp until the next. */
  mint(prev: number, s: Stamp): Made | undefined {
    if (Number.isNaN(s.u)) {
      this.k = Number.NEGATIVE_INFINITY;
      return undefined;
    }
    let k = s.u > prev ? s.u : above(prev);
    // Whichever branch took this pair, at this entry or further along two of them.
    if (this.paired) while (this.made.has(`${prev} ${k}`)) k = above(k);
    this.k = k;
    return {
      k,
      prev,
      s:
        s.seq === this.heldSeq
          ? { ...s, held: this.step, rebaseGap: this.rebaseGap, beforeJump: this.beforeJump }
          : s,
    };
  }

  put(m: Made, id?: number): void {
    if (m.evicted) return;
    m.key = id ?? `${m.prev} ${m.k}`;
    if (id === undefined) this.paired = true;
    if (this.evictions > 0) {
      this.made.set(m.key, m);
    } else {
      const ref = new WeakRef(m);
      this.made.set(m.key, ref);
      this.disposed.register(m, { key: m.key, ref });
    }
  }

  /** As `of`; a call the tape gave no id for is kept by its timestamps, whatever `id` its branch has. */
  entry(prev: number, k: number, id?: number): Made | undefined {
    const m = id === undefined ? undefined : this.get(id);
    return m ?? this.get(`${prev} ${k}`);
  }

  private get(key: string | number): Made | undefined {
    const found = this.made.get(key);
    return found instanceof WeakRef ? found.deref() : found;
  }

  /** Where the call stamped `k`, after one stamped `prev`, was made. */
  of(prev: number, k: number, id?: number): Stamp {
    return this.entry(prev, k, id)?.s ?? unsynced;
  }

  /** Associates a recorded operation with its stamp before recording can evict it. */
  register(op: object, m: Made): void {
    this.byOperation.set(op, m);
  }

  /** Keeps wake sets through entry-limit eviction until the caller identifies the new floor. */
  recordEntry(tape: Tape, op: TapeOp, label: string): EntryEvictions['wakes'] {
    const recording: EntryEvictions = { outer: this.recording };
    this.recording = recording;
    try {
      tape.recordEntry([op], label);
      return recording.wakes;
    } finally {
      this.recording = recording.outer;
    }
  }

  moveWakes(k: number, wakes: Set<WakeRecord> | undefined): void {
    this.root.evicted = true;
    delete this.root.wakes;
    const root: WakeStretch = { k };
    this.root = root;
    if (wakes === undefined) return;
    root.wakes = wakes;
    for (const wake of wakes) wake.after = root;
  }

  expireRootWakes(reach: number): void {
    const wakes = this.root.wakes;
    if (wakes === undefined) return;
    for (const wake of wakes)
      if (wake.place.t < reach) {
        wake.expired = true;
        wakes.delete(wake);
      }
  }

  private release(m: Made): void {
    if (m.wakes !== undefined)
      for (let recording = this.recording; recording !== undefined; recording = recording.outer) {
        recording.wakes ??= new Map();
        recording.wakes.set(m, m.wakes);
      }
    release(m);
  }

  /** Lets go of a tape entry's metadata when the tape evicts it permanently. */
  evict(id: number, ops: readonly unknown[]): void {
    this.evictions++;
    for (const op of ops) {
      if (typeof op !== 'object' || op === null) continue;
      const m = this.byOperation.get(op);
      if (m === undefined) continue;
      this.release(m);
      if (m.key !== undefined && this.get(m.key) === m) this.made.delete(m.key);
    }
    this.discard(id);
  }

  /** Lets go of the call kept under `key`, which the tape no longer holds. */
  private discard(key: string | number): void {
    const m = this.get(key);
    if (m !== undefined) this.release(m);
    this.made.delete(key);
  }

  /** Re-keys every surviving head from the old predecessor to the tape's new floor. */
  prune(from: number, first: Made | undefined, reported: boolean): void {
    const predecessor = first?.prev;
    if (predecessor !== undefined && predecessor > this.floor) this.floor = predecessor;
    for (const [key, stored] of this.made) {
      const m = stored instanceof WeakRef ? stored.deref() : stored;
      if (m === undefined) {
        this.made.delete(key);
        continue;
      }
      if (m.prev === predecessor && m.prev !== Number.NEGATIVE_INFINITY) {
        this.made.delete(key);
        m.prev = Number.NEGATIVE_INFINITY;
        delete m.previous;
        this.put(m, typeof key === 'number' ? key : undefined);
      } else if (
        !reported &&
        (m.k < from || (m.prev < from && m.prev !== Number.NEGATIVE_INFINITY))
      )
        this.discard(key);
    }
  }
}

/** Releases a call's branch data even when a handle still holds its stamp. */
function release(m: Made): void {
  m.evicted = true;
  m.s.evicted = true;
  delete m.s.stagger;
  delete m.wakes;
}
