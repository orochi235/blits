import type { Handle, Sent, WatchedFrame } from '../../../types.js';
import type { PullRead } from '../../lanes/pull/pull.js';
import type { Transport } from '../../time/transport/transport.js';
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

/** What one transport has swapped while watched or held. */
interface Ctl {
  tapped: number;
  frame: number;
  pending: Set<WeakRef<Any>>;
  held: Held | null;
  hostTimestamp?: number;
  /** Puts `sync` back; null while it is the prototype's. */
  unsync: (() => void) | null;
}

const ctls = new WeakMap<Transport, Ctl>();

export function ctlOf(t: Transport): Ctl {
  let c = ctls.get(t);
  if (c === undefined) {
    c = { tapped: 0, frame: 0, pending: new Set(), held: null, unsync: null };
    ctls.set(t, c);
  }
  return c;
}

/** Puts `sync` on the transport while anything needs it, and takes it off when nothing does. */
export function fit(t: Transport): void {
  const c = ctlOf(t);
  const wants = c.tapped > 0 || c.held !== null;
  if (wants && c.unsync === null) {
    c.unsync = swap(t, 'sync', (ts: number) => {
      // Refused before the frame is handed over, which a sync that throws does not end.
      t.validateSync(ts);
      flushEach(t);
      const previous = c.hostTimestamp;
      c.hostTimestamp = ts;
      const held = c.held;
      const seq = t.seq;
      try {
        if (!held?.active) t.syncChecked(ts);
        else held.sync(ts);
      } catch (error) {
        if (t.seq === seq) {
          if (previous === undefined) delete c.hostTimestamp;
          else c.hostTimestamp = previous;
        } else ageEach(t, c);
        throw error;
      }
      ageEach(t, c);
    });
  } else if (!wants && c.unsync !== null) {
    c.unsync();
    c.unsync = null;
    delete c.hostTimestamp;
  }
}

/** Hands each watcher the frame its mix read, as one begins: a sync, or a hold's seek or step. */
export function flushEach(t: Transport): void {
  const pending = ctls.get(t)?.pending;
  if (!pending?.size) return;
  // A copy, as a watcher may drop its mix from the transport.
  const members = new Set(t.members);
  for (const ref of pending) {
    const m = ref.deref();
    if (m !== undefined) members.add(m);
  }
  for (const m of members) flush(m);
}

/** Lets go of the subjects each mix read that the frame just begun leaves behind. */
export function ageEach(t: Transport, ctl = ctls.get(t)): void {
  if (ctl === undefined || ctl.tapped === 0) return;
  const frame = ++ctl.frame;
  for (const m of t.members) age(m, frame);
}

/**
 * Sets `key` on `on` itself, and returns what puts back the function it had. That stays an own
 * property: deleting one added before another drops the mix or transport into dictionary mode
 * for good, which slows every later call on it.
 */
export function swap(on: object, key: string, fn: unknown): () => void {
  const o = on as Record<string, unknown>;
  const was = o[key];
  o[key] = fn;
  return () => {
    o[key] = was;
  };
}

export function proto(o: object): Record<string, unknown> {
  return Object.getPrototypeOf(o) as Record<string, unknown>;
}

interface Tap {
  /** Each subscription's watcher, so a stop removes its own though another shares the callback. */
  fns: Map<object, (frame: WatchedFrame<unknown, unknown>) => void>;
  frame: WatchedFrame<unknown, unknown> | null;
  delivery: FrameDelivery;
  ref: WeakRef<Any>;
  /** The subjects the host read this frame and the one before, so a subject read once is not kept. */
  seen: Set<unknown>;
  was: Set<unknown>;
  /** The frames `seen` and `was` were read in. */
  seenAt: number;
  wasAt: number;
  seenSeq: number;
  wasSeq: number;
  untap: () => void;
}

export const taps = new WeakMap<object, Tap>();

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
          recordFrame(
            mix,
            (frame) =>
              frame.pulled.push({ subjects: [...read], columns, axes, order: readsIn(frame) }),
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
      delivery: new FrameDelivery(),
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

/** Whether subjects read in frame `at` are recent where the mix stands: that frame or the one before. */
const recent = (frame: number, at: number) => frame - at <= 1;

/** The subjects the host read in the frame the mix stands at and the one before. */
export function recentReads(mix: Any): unknown[] {
  const t = taps.get(mix);
  const out: unknown[] = [];
  if (t === undefined) return out;
  const frame = ctlOf(mix.transport).frame;
  if (recent(frame, t.wasAt)) for (const s of t.was) out.push(s);
  if (recent(frame, t.seenAt)) for (const s of t.seen) out.push(s);
  return out;
}

/** Forgets watched reads from the future a seek discarded. */
export function cutReads(transport: Transport, seq: number): void {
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

/** Lets go of the subjects no longer recent, which the sync just made so with no read since. */
function age(mix: Any, frame: number): void {
  const t = taps.get(mix);
  if (t === undefined) return;
  if (t.was.size > 0 && !recent(frame, t.wasAt)) t.was.clear();
  if (t.seen.size > 0 && !recent(frame, t.seenAt)) t.seen.clear();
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
  const seq = mix.seq;
  if (t.delivery.delivering(seq)) return;
  const previous = t.frame;
  if (previous === null || previous.seq !== seq) {
    const ctl = ctlOf(mix.transport);
    if (t.seenAt !== ctl.frame) {
      const old = t.was;
      old.clear();
      t.was = t.seen;
      t.wasAt = t.seenAt;
      t.wasSeq = t.seenSeq;
      t.seen = old;
      t.seenAt = ctl.frame;
    }
    t.seenSeq = seq;
    t.frame = {
      seq,
      now: mix.sampled,
      timestamp: mix.dropped ? mix.timestamp : (ctl.hostTimestamp ?? mix.timestamp),
      probed: [],
      pulled: [],
      sent: [],
      voices: mix.voices() as Handle<unknown>[],
    };
    ctl.pending.add(t.ref);
  }
  write(t.frame as Frame);
  for (const subject of subjects) t.seen.add(subject);
  if (previous !== null && previous !== t.frame) t.delivery.send(previous, t.fns);
}

function flush(mix: Any): void {
  const t = taps.get(mix);
  const frame = t?.frame;
  if (t === undefined || frame == null) return;
  t.frame = null;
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
