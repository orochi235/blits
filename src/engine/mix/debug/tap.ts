import type { Handle, Sent, Watched, WatchedFrame } from '../../../types.js';
import { projectAll } from '../../history/tape/project.js';
import type { PullRead } from '../../lanes/pull/pull.js';
import type { Debugging, Transport } from '../../time/transport/transport.js';
import { subjectWeight } from '../hosts.js';
import type { Mixer } from '../mixer.js';
import { type Begun, copyPose, copySent, FrameDelivery } from './frame.js';

type Any = Mixer<unknown, unknown>;
type Frame = WatchedFrame<unknown, unknown>;
type Selection = NonNullable<Parameters<Watched['watch']>[1]>;

export interface Held {
  readonly active: boolean;
  sync(ts: number): void;
  lineAt(timestamp: number): number;
  deadline(at: number, line: number, timestamp: number): number;
  free(): void;
}

/**
 * What watches and holds one transport, which hands it the host's syncs meanwhile. A read is filed
 * under the frame the transport says began last, its `visit`: `seq` alone cannot tell two apart, as
 * a paused hold's syncs share one.
 */
class Ctl implements Debugging {
  tapped = 0;
  /** The visit the move under way began, NaN before it has; null with none under way. */
  private began: number | null = null;
  readonly pending = new Set<WeakRef<Any>>();
  held: Held | null = null;
  delivering = false;

  deliver(fn: () => void): void {
    this.delivering = true;
    try {
      fn();
    } finally {
      this.delivering = false;
    }
  }

  constructor(private readonly transport: Transport) {}

  get visit(): number {
    return this.transport.visit;
  }

  /** A replayed drop may stop its clock before the enclosing move counts its visit. */
  get stoppingVisit(): number {
    return this.began !== null && this.began !== this.visit ? this.visit + 1 : this.visit;
  }

  sync(ts: number): void {
    this.frame(() => {
      const { held } = this;
      if (held?.active) held.sync(ts);
      else this.transport.syncChecked(ts);
    });
  }

  frame(move: () => void): void {
    flushEach(this.transport, this.visit + 1);
    const was = this.began;
    this.began = Number.NaN;
    try {
      move();
    } finally {
      this.began = was;
      // What a watcher or callback read in a frame of its own meanwhile. Once, as a watcher that
      // syncs and reads each time would never let it end.
      flushEach(this.transport, this.visit);
    }
  }

  /** The move under way goes on: in a frame of its own where a callback has begun another since. */
  moves(): void {
    if (this.began !== null && this.began !== this.visit) this.began = Number.NaN;
  }

  begins(back?: number): void {
    if (back !== undefined) cutReads(this.transport, back);
    if (this.began === this.visit) return;
    const visit = ++this.transport.visit;
    if (this.began !== null) this.began = visit;
    if (this.tapped > 0) for (const m of this.transport.members) age(m, visit);
  }
}

const ctls = new WeakMap<Transport, Ctl>();

export function ctlOf(t: Transport): Ctl {
  let c = ctls.get(t);
  if (c === undefined) {
    c = new Ctl(t);
    ctls.set(t, c);
  }
  return c;
}

/** Has the transport hand its syncs over while anything watches or holds it, and not after. */
export function fit(t: Transport): void {
  const c = ctlOf(t);
  t.debug = c.tapped > 0 || c.held !== null ? c : null;
}

/** Closes eligible frames and takes a snapshot of every queue before calling any watcher. */
function flushEach(t: Transport, before: number): void {
  const ctl = ctls.get(t);
  if (ctl === undefined || ctl.delivering || ctl.pending.size === 0) return;
  const members = new Set(t.members);
  for (const ref of ctl.pending) {
    const m = ref.deref();
    if (m !== undefined) members.add(m);
  }
  const ready: (() => void)[] = [];
  ctl.deliver(() => {
    for (const m of members) {
      const own = taps.get(m);
      if (own === undefined) continue;
      const { delivery, frame } = own;
      if (frame !== null && own.visit < before) {
        own.frame = null;
        delivery.handed = own.visit;
        delivery.queue(frame, own.begun, own.fns);
        if (own.visit === ctl.visit) complete(m, own, frame);
        if (own.frame === null) own.whole.clear();
      }
      if (delivery.waiting) {
        const frames = delivery.take();
        ready.push(() => delivery.deliver(frames));
      }
      if (own.frame === null) ctl.pending.delete(own.ref);
      if (m.dropped) retireTap(m);
    }
    for (const send of ready) send();
  });
}

/** Hears what the engine's own `probe`, `pull` and `drain` give the host, from outside any other read. */
export interface Watching<I> {
  probed(subject: I, pose: unknown, role: string | undefined): void;
  readonly pulled: PullRead<I>;
  drained(events: readonly unknown[]): void;
}

interface Tap {
  /** Each subscription's watcher, so a stop removes its own though another shares the callback. */
  fns: Map<object, (frame: WatchedFrame<unknown, unknown>) => void>;
  selections: Map<object, Selection>;
  /** Complete host reads of requested subjects, by sampled time. */
  whole: Map<unknown, number>;
  frame: WatchedFrame<unknown, unknown> | null;
  /** The visit `frame` was read in. */
  visit: number;
  /** Who began `frame`; the host for one it has read in at all. */
  begun: Begun;
  delivery: FrameDelivery;
  ref: WeakRef<Any>;
  /** The subjects the host read this frame and the one before, so a subject read once is not kept. */
  seen: Set<unknown>;
  was: Set<unknown>;
  /** The visits `seen` and `was` were read in. */
  seenAt: number;
  wasAt: number;
  seenSeq: number;
  wasSeq: number;
}

export const taps = new WeakMap<object, Tap>();

/** What delivers each mix's frames, kept past `untap` so a delivery under way is known to the next tap. */
const deliveries = new WeakMap<object, FrameDelivery>();

function deliveryOf(mix: Any): FrameDelivery {
  let d = deliveries.get(mix);
  if (d === undefined) {
    d = new FrameDelivery();
    deliveries.set(mix, d);
  }
  return d;
}

/**
 * A tapped mix collected unstopped lets go of its transport's sync, as `untap` would. The
 * transport is held weakly: a mix alone is a member of its own, which would keep it alive.
 */
const collected = new FinalizationRegistry<{ transport: WeakRef<Transport>; mix: WeakRef<Any> }>(
  (held) => {
    const transport = held.transport.deref();
    if (transport === undefined) return;
    const ctl = ctlOf(transport);
    ctl.pending.delete(held.mix);
    ctl.tapped--;
    fit(transport);
  },
);

function watchingOf(mix: Any): Watching<unknown> {
  return {
    probed: (subject, pose, role) =>
      recordFrame(
        mix,
        (frame, sampled) => {
          frame.probed.push({
            subject,
            pose: copyPose(pose),
            order: readsIn(frame),
            sampled,
            ...(role === undefined ? {} : { role }),
          });
        },
        [subject],
        role === undefined ? 'whole' : undefined,
      ),
    pulled: (read, resolved, staged) => {
      const columns = Object.fromEntries(
        resolved.map(({ key, out, axes }, c) => [
          key,
          written(staged?.[c] ?? out, read.length * axes),
        ]),
      );
      const axes = Object.fromEntries(resolved.map(({ key, axes }) => [key, axes]));
      const arrays = Object.fromEntries(resolved.map(({ key, array }) => [key, array]));
      recordFrame(
        mix,
        (frame, sampled) =>
          frame.pulled.push({
            subjects: [...read],
            columns,
            axes,
            arrays,
            order: readsIn(frame),
            sampled,
          }),
        read,
        resolved.length === mix.names.length ? 'whole' : 'partial',
      );
    },
    drained: (events) =>
      recordFrame(mix, (frame) => {
        for (const e of events) frame.sent.push(copySent(e as Sent<unknown, unknown>));
      }),
  };
}

export function tap(
  mix: Any,
  fn: (frame: WatchedFrame<unknown, unknown>) => void,
  selection?: Selection,
): () => void {
  let t = taps.get(mix);
  if (t === undefined) {
    t = {
      fns: new Map(),
      selections: new Map(),
      whole: new Map(),
      frame: null,
      visit: Number.NaN,
      begun: 'host',
      delivery: deliveryOf(mix),
      ref: new WeakRef(mix),
      seen: new Set(),
      was: new Set(),
      seenAt: Number.NaN,
      wasAt: Number.NaN,
      seenSeq: Number.NaN,
      wasSeq: Number.NaN,
    };
    taps.set(mix, t);
    mix.watching = watchingOf(mix);
    collected.register(mix, { transport: new WeakRef(mix.transport), mix: t.ref }, t);
    ctlOf(mix.transport).tapped++;
    fit(mix.transport);
  }
  const sub = {};
  t.fns.set(sub, fn);
  if (selection !== undefined) t.selections.set(sub, selection);
  return stopper(new WeakRef(mix), sub);
}

/**
 * What stops one watcher, holding the mix weakly so a debugger that keeps it does not keep the
 * mix alive. Made out here: a closure made inside `tap` would share the scope that holds the mix.
 */
function stopper(ref: WeakRef<Any>, sub: object): () => void {
  return () => {
    const m = ref.deref();
    const own = m === undefined ? undefined : taps.get(m);
    if (m === undefined || own === undefined || !own.fns.has(sub)) return;
    own.fns.delete(sub);
    own.selections.delete(sub);
    if (own.fns.size === 0) untap(m);
  };
}

/** Whether subjects read in visit `at` are recent in `visit`: that frame or the one before. */
const recent = (visit: number, at: number) => visit - at <= 1;

/** The subjects the host read in the frame the mix stands at and the one before. */
export function recentReads(mix: Any): unknown[] {
  const t = taps.get(mix);
  const out: unknown[] = [];
  if (t === undefined) return out;
  const { visit } = ctlOf(mix.transport);
  if (recent(visit, t.wasAt)) for (const s of t.was) out.push(s);
  if (recent(visit, t.seenAt)) for (const s of t.seen) out.push(s);
  return out;
}

/** Forgets watched reads from the future a seek discarded. */
function cutReads(transport: Transport, seq: number): void {
  for (const m of transport.members) {
    const tap = taps.get(m);
    if (tap === undefined) continue;
    if (tap.seenSeq > seq) tap.seen.clear();
    if (tap.wasSeq > seq) tap.was.clear();
  }
}

/** A dropped mix's pending delivery is its last frame on this transport. */
export function retireTap(mix: Any): void {
  const tap = taps.get(mix);
  if (tap?.frame !== null) return;
  tap.seen.clear();
  tap.was.clear();
}

/** Lets go of the subjects no longer recent, which the frame just begun made so. */
function age(mix: Any, visit: number): void {
  const t = taps.get(mix);
  if (t === undefined) return;
  if (t.was.size > 0 && !recent(visit, t.wasAt)) t.was.clear();
  if (t.seen.size > 0 && !recent(visit, t.seenAt)) t.seen.clear();
}

/** Stops the engine handing `mix`'s reads over, whoever is still watching. */
export function untap(mix: Any): void {
  const own = taps.get(mix);
  if (own === undefined) return;
  own.fns.clear();
  own.delivery.forget();
  mix.watching = null;
  taps.delete(mix);
  collected.unregister(own);
  const ctl = ctlOf(mix.transport);
  ctl.pending.delete(own.ref);
  ctl.tapped--;
  fit(mix.transport);
}

/** How many reads a frame holds, which numbers the next. */
const readsIn = (frame: Frame): number => frame.probed.length + frame.pulled.length;

/** Records the read before publishing an older frame that can reenter the mix. */
function recordFrame(
  mix: Any,
  write: (frame: Frame, sampled: number) => void,
  subjects: readonly unknown[] = [],
  coverage?: 'whole' | 'partial',
): void {
  const t = taps.get(mix);
  if (t === undefined) return;
  const ctl = ctlOf(mix.transport);
  const { visit } = mix.clock;
  if (t.delivery.handed === visit) return;
  const sampled = mix.sampled;
  const previous = t.visit === visit ? null : t.frame;
  const { begins } = t.delivery;
  if (t.frame === null || previous !== null) {
    const seq = mix.seq;
    if (t.seenAt !== visit) {
      const old = t.was;
      old.clear();
      t.was = t.seen;
      t.wasAt = t.seenAt;
      t.wasSeq = t.seenSeq;
      t.seen = old;
      t.seenAt = visit;
    }
    t.seenSeq = seq;
    if (previous !== null) {
      t.delivery.handed = t.visit;
      t.delivery.queue(previous, t.begun, t.fns);
    }
    t.whole.clear();
    t.visit = visit;
    t.begun = begins;
    t.frame = {
      seq,
      now: sampled,
      timestamp: mix.clock.hostLast,
      probed: [],
      pulled: [],
      sent: [],
      voices: mix.voices() as Handle<unknown>[],
    };
    ctl.pending.add(t.ref);
  } else if (begins === 'host') t.begun = 'host';
  write(t.frame as Frame, sampled);
  for (const subject of subjects) t.seen.add(subject);
  if (coverage !== undefined && t.selections.size > 0 && Number.isFinite(sampled)) {
    const frame = t.frame as Frame;
    for (const { picked } of t.selections.values()) {
      if (picked === null || !subjects.includes(picked.subject)) continue;
      const { subject } = picked;
      frame.observed ??= new Map();
      frame.observed.set(subject, {
        sampled,
        weights: weightsOf(mix, subject),
      });
      if (coverage === 'whole') t.whole.set(subject, sampled);
    }
  }
  if (previous !== null && !ctl.delivering)
    ctl.deliver(() => t.delivery.deliver(t.delivery.take()));
}

/** A copy of the first `n` numbers of `out`, the part a pull wrote, without consulting its species. */
function written(out: Float64Array, n: number): Float64Array {
  const copy = new Float64Array(Math.min(n, out.length));
  copy.set(new Float64Array(out.buffer, out.byteOffset, copy.length));
  return copy;
}

/** Reads the weights from the mix that folded a pose, whether live or a projected copy. */
function weightsOf(mix: Any, subject: unknown): Record<number, number> {
  const weights: Record<number, number> = {};
  for (const voice of mix.cued)
    if (voice.state !== 'done') weights[voice.id] = subjectWeight(mix, voice, subject);
  return weights;
}

/** Fills missing channels before any watcher can move the mix or replace its live weights. */
function complete(mix: Any, tap: Tap, frame: Frame): void {
  if (
    tap.selections.size === 0 ||
    !Object.is(mix.sampled, frame.now) ||
    !Number.isFinite(frame.now)
  )
    return;
  const visit = mix.clock.visit;
  for (const selection of tap.selections.values()) {
    if (mix.clock.visit !== visit) break;
    const { picked } = selection;
    if (picked === null) continue;
    const { subject } = picked;
    const host = frame.observed?.get(subject);
    if (host?.pose !== undefined || (host !== undefined && host.sampled !== frame.now)) continue;
    if (tap.whole.get(subject) === frame.now) continue;
    const capture = () => {
      let copy: Any | undefined;
      const transport = mix.dropped ? mix.clock : mix.transport;
      const projection = projectAll(
        transport,
        mix.now,
        mix.dropped ? mix : undefined,
        undefined,
        undefined,
        'engine',
        (copies) => {
          copy = copies.get(mix);
        },
      );
      const pose = copyPose(projection.of(mix).probe(subject));
      if (copy !== undefined) {
        frame.observed ??= new Map();
        frame.observed.set(subject, {
          sampled: frame.now,
          pose,
          weights: host?.weights ?? weightsOf(copy, subject),
        });
      }
    };
    try {
      if (selection.capture === undefined) capture();
      else selection.capture(capture);
    } catch {
      // An unavailable projected read does not change what the host already read.
    }
  }
}
