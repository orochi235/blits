import type { Handle, Sent, WatchedFrame } from '../../../types.js';
import type { PullRead } from '../../lanes/pull/pull.js';
import type { Debugging, Transport } from '../../time/transport/transport.js';
import type { Mixer } from '../mixer.js';
import { reading } from '../signals/reading.js';
import { copyPose, copySent, FrameDelivery } from './frame.js';

type Any = Mixer<unknown, unknown>;
type Frame = WatchedFrame<unknown, unknown>;

export interface Held {
  readonly active: boolean;
  sync(ts: number): void;
  free(): void;
}

/**
 * What watches and holds one transport, which hands it the host's syncs meanwhile. A read is filed
 * under the frame the transport says began last, its `visit`: `seq` alone cannot tell two apart, as
 * a paused hold's syncs share one.
 */
class Ctl implements Debugging {
  tapped = 0;
  /** Counts the frames begun: one a sync, seek or held step, however many the engine plays in it. */
  visit = 0;
  /** The visit the move under way began, NaN before it has; null with none under way. */
  private began: number | null = null;
  readonly pending = new Set<WeakRef<Any>>();
  held: Held | null = null;

  constructor(private readonly transport: Transport) {}

  sync(ts: number): void {
    this.frame(() => {
      const { held } = this;
      if (held?.active) held.sync(ts);
      else this.transport.syncChecked(ts);
    });
  }

  frame(move: () => void): void {
    flushEach(this.transport);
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
    if (this.began !== null && !Number.isNaN(this.began)) return;
    const visit = ++this.visit;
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

/** Hands each watcher the frame its mix read, where it was read before the frame `before` began. */
function flushEach(t: Transport, before = Number.POSITIVE_INFINITY): void {
  const pending = ctls.get(t)?.pending;
  if (!pending?.size) return;
  // A copy, as a watcher may drop its mix from the transport.
  const members = new Set(t.members);
  for (const ref of pending) {
    const m = ref.deref();
    if (m !== undefined) members.add(m);
  }
  for (const m of members) flush(m, before);
}

/**
 * Sets `key` on `on` itself, and returns what puts back the function it had. That stays an own
 * property: deleting one added before another drops the mix into dictionary mode for good, which
 * slows every later call on it.
 */
function swap(on: object, key: string, fn: unknown): () => void {
  const o = on as Record<string, unknown>;
  const was = o[key];
  o[key] = fn;
  return () => {
    o[key] = was;
  };
}

function proto(o: object): Record<string, unknown> {
  return Object.getPrototypeOf(o) as Record<string, unknown>;
}

interface Tap {
  /** Each subscription's watcher, so a stop removes its own though another shares the callback. */
  fns: Map<object, (frame: WatchedFrame<unknown, unknown>) => void>;
  frame: WatchedFrame<unknown, unknown> | null;
  /** The visit `frame` was read in. */
  visit: number;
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
  untap: () => void;
}

export const taps = new WeakMap<object, Tap>();

/** What delivers each mix's frames, kept past `untap` so a delivery under way is known to the next tap. */
const deliveries = new WeakMap<object, FrameDelivery>();

function deliveryOf(mix: Any): FrameDelivery {
  let d = deliveries.get(mix);
  if (d === undefined) {
    d = new FrameDelivery();
    deliveries.set(mix, d);
  } else d.watchedAgain();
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

export function tap(mix: Any, fn: (frame: WatchedFrame<unknown, unknown>) => void): () => void {
  let t = taps.get(mix);
  if (t === undefined) {
    const p = proto(mix);
    const probe = p.probe as Any['probe'];
    const pull = p.pull as (
      subjects: Iterable<unknown>,
      into: Record<string, Float64Array>,
      read?: PullRead<unknown>,
    ) => void;
    const drain = p.drain as Any['drain'];
    const puts = [
      swap(mix, 'probe', (subject: unknown, out?: unknown, opts?: Parameters<Any['probe']>[2]) => {
        if (mix.readDepth > 0 || reading.mix !== null) return probe.call(mix, subject, out, opts);
        const pose = probe.call(mix, subject, out, opts);
        const role = opts?.role;
        recordFrame(
          mix,
          (frame) =>
            frame.probed.push({
              subject,
              pose: copyPose(pose),
              order: readsIn(frame),
              ...(role === undefined ? {} : { role }),
            }),
          [subject],
        );
        return pose;
      }),
      swap(mix, 'pull', (subjects: Iterable<unknown>, into: Record<string, Float64Array>) => {
        if (mix.readDepth > 0 || reading.mix !== null) return pull.call(mix, subjects, into);
        pull.call(mix, subjects, into, (read, resolved, staged) => {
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
            (frame) =>
              frame.pulled.push({
                subjects: [...read],
                columns,
                axes,
                arrays,
                order: readsIn(frame),
              }),
            read,
          );
        });
      }),
      swap(mix, 'drain', (tag?: string) => {
        const out = drain.call(mix, tag);
        if (out.length > 0)
          recordFrame(mix, (frame) => {
            for (const e of out) frame.sent.push(copySent(e as Sent<unknown, unknown>));
          });
        return out;
      }),
    ];
    t = {
      fns: new Map(),
      frame: null,
      visit: Number.NaN,
      delivery: deliveryOf(mix),
      ref: new WeakRef(mix),
      seen: new Set(),
      was: new Set(),
      seenAt: Number.NaN,
      wasAt: Number.NaN,
      seenSeq: Number.NaN,
      wasSeq: Number.NaN,
      untap: () => {
        for (const put of puts) put();
      },
    };
    taps.set(mix, t);
    collected.register(mix, { transport: new WeakRef(mix.transport), mix: t.ref }, t);
    ctlOf(mix.transport).tapped++;
    fit(mix.transport);
  }
  const sub = {};
  t.fns.set(sub, fn);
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

/** Puts back what watching `mix` swapped, whoever is still watching. */
export function untap(mix: Any): void {
  const own = taps.get(mix);
  if (own === undefined) return;
  own.fns.clear();
  own.untap();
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
  write: (frame: Frame) => void,
  subjects: readonly unknown[] = [],
): void {
  const t = taps.get(mix);
  if (t === undefined) return;
  const ctl = ctlOf(mix.transport);
  const { visit } = ctl;
  if (t.delivery.handed === visit) return;
  const previous = t.visit === visit ? null : t.frame;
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
    if (previous !== null) t.delivery.handed = t.visit;
    t.visit = visit;
    t.frame = {
      seq,
      now: mix.sampled,
      timestamp: mix.clock.hostLast,
      probed: [],
      pulled: [],
      sent: [],
      voices: mix.voices() as Handle<unknown>[],
    };
    ctl.pending.add(t.ref);
  }
  write(t.frame as Frame);
  for (const subject of subjects) t.seen.add(subject);
  if (previous !== null) t.delivery.send(previous, t.fns);
}

function flush(mix: Any, before: number): void {
  const t = taps.get(mix);
  const frame = t?.frame;
  if (t === undefined || frame == null || !(t.visit < before)) return;
  t.frame = null;
  t.delivery.handed = t.visit;
  ctlOf(mix.transport).pending.delete(t.ref);
  t.delivery.send(frame, t.fns);
  if (mix.dropped) retireTap(mix);
}

/** A copy of the first `n` numbers of `out`, the part a pull wrote, without consulting its species. */
function written(out: Float64Array, n: number): Float64Array {
  const copy = new Float64Array(Math.min(n, out.length));
  copy.set(new Float64Array(out.buffer, out.byteOffset, copy.length));
  return copy;
}
