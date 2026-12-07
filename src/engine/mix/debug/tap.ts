import type { Handle, Sent, WatchedFrame } from '../../../types.js';
import { checkHostTime } from '../../time/clock.js';
import { throwLater } from '../../time/transport/ticker.js';
import type { Transport } from '../../time/transport/transport.js';
import type { Mixer } from '../mixer.js';
import { clone } from './clone.js';

type Any = Mixer<unknown, unknown>;
type Frame = WatchedFrame<unknown, unknown>;

export interface Held {
  sync(ts: number): void;
  free(): void;
}

/** What one transport has swapped while watched or held. */
interface Ctl {
  tapped: number;
  pending: Set<WeakRef<Any>>;
  held: Held | null;
  /** Puts `sync` back; null while it is the prototype's. */
  unsync: (() => void) | null;
}

const ctls = new WeakMap<Transport, Ctl>();

export function ctlOf(t: Transport): Ctl {
  let c = ctls.get(t);
  if (c === undefined) {
    c = { tapped: 0, pending: new Set(), held: null, unsync: null };
    ctls.set(t, c);
  }
  return c;
}

/** Puts `sync` on the transport while anything needs it, and takes it off when nothing does. */
export function fit(t: Transport): void {
  const c = ctlOf(t);
  const wants = c.tapped > 0 || c.held !== null;
  if (wants && c.unsync === null) {
    const sync = proto(t).sync as (ts: number) => void;
    c.unsync = swap(t, 'sync', (ts: number) => {
      // Refused before the frame is handed over, which a sync that throws does not end.
      checkHostTime(ts);
      flushEach(t);
      const held = c.held;
      if (held === null) sync.call(t, ts);
      else held.sync(ts);
      ageEach(t);
    });
  } else if (!wants && c.unsync !== null) {
    c.unsync();
    c.unsync = null;
  }
}

/** Hands each watcher the frame its mix read, as one begins: a sync, or a hold's seek or step. */
export function flushEach(t: Transport): void {
  // A copy, as a watcher may drop its mix from the transport.
  const members = new Set(t.members);
  for (const ref of ctlOf(t).pending) {
    const m = ref.deref();
    if (m !== undefined) members.add(m);
  }
  for (const m of members) flush(m);
}

/** Lets go of the subjects each mix read that the frame just begun leaves behind. */
export function ageEach(t: Transport): void {
  for (const m of t.members) age(m);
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
  ref: WeakRef<Any>;
  /** The subjects the host read this frame and the one before, so a subject read once is not kept. */
  seen: Set<unknown>;
  was: Set<unknown>;
  /** The frames `seen` and `was` were read in. */
  seenAt: number;
  wasAt: number;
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
    const pull = p.pull as Any['pull'];
    const drain = p.drain as Any['drain'];
    const puts = [
      swap(mix, 'probe', (subject: unknown, out?: unknown) => {
        const pose = probe.call(mix, subject, out);
        const t = readyFrame(mix);
        if (t === undefined) return pose;
        (t.frame as Frame).probed.push({ subject, pose: copy(pose) });
        t.seen.add(subject);
        return pose;
      }),
      swap(mix, 'pull', (subjects: Iterable<unknown>, into: Record<string, Float64Array>) => {
        // Read only as far as pull reads it, which stops one past the room there is.
        const list: unknown[] = Array.isArray(subjects) ? subjects : [];
        pull.call(mix, list === subjects ? list : recorded(subjects, list), into);
        // Made by fromEntries, so a channel named `__proto__` is a column, not the prototype.
        const columns: Record<string, Float64Array> = Object.fromEntries(
          Object.entries(into).flatMap(([k, v]) => (v === undefined ? [] : [[k, v.slice()]])),
        );
        const t = readyFrame(mix);
        if (t === undefined) return;
        // By index, as pull reads an array, not through an iterator of its own.
        const read: unknown[] = [];
        for (let i = 0; i < list.length; i++) read.push(list[i]);
        (t.frame as Frame).pulled.push({ subjects: read, columns });
        for (const s of read) t.seen.add(s);
      }),
      swap(mix, 'drain', (tag?: string) => {
        const out = drain.call(mix, tag);
        const t = out.length > 0 ? readyFrame(mix) : undefined;
        // One at a time: spread, a batch past the argument limit would throw once drained. Each a
        // copy, so what the host does to the record it was given leaves the watcher's as drained.
        if (t !== undefined)
          for (const e of out) (t.frame as Frame).sent.push({ ...(e as Sent<unknown, unknown>) });
        return out;
      }),
    ];
    t = {
      fns: new Map(),
      frame: null,
      ref: new WeakRef(mix),
      seen: new Set(),
      was: new Set(),
      seenAt: Number.NaN,
      wasAt: Number.NaN,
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

function* recorded<T>(from: Iterable<T>, into: T[]): Generator<T> {
  for (const v of from) {
    into.push(v);
    yield v;
  }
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
const recent = (mix: Any, at: number) => Math.abs(mix.transport.seq - at) <= 1;

/** The subjects the host read in the frame the mix stands at and the one before. */
export function recentReads(mix: Any): unknown[] {
  const t = taps.get(mix);
  const out: unknown[] = [];
  if (t === undefined) return out;
  if (recent(mix, t.wasAt)) for (const s of t.was) out.push(s);
  if (recent(mix, t.seenAt)) for (const s of t.seen) out.push(s);
  return out;
}

/** Lets go of the subjects no longer recent, which the sync just made so with no read since. */
function age(mix: Any): void {
  const t = taps.get(mix);
  if (t === undefined) return;
  if (t.was.size > 0 && !recent(mix, t.wasAt)) t.was = new Set();
  if (t.seen.size > 0 && !recent(mix, t.seenAt)) t.seen = new Set();
}

/** Puts back what watching `mix` swapped, whoever is still watching. */
export function untap(mix: Any): void {
  const own = taps.get(mix);
  if (own === undefined) return;
  own.untap();
  taps.delete(mix);
  collected.unregister(own);
  const ctl = ctlOf(mix.transport);
  ctl.pending.delete(own.ref);
  ctl.tapped--;
  fit(mix.transport);
}

/**
 * The tap whose frame a read lands in, handing the last one over where the mix has moved on since;
 * none where a watcher it was handed to stopped the last watch.
 */
function readyFrame(mix: Any): Tap | undefined {
  let t = taps.get(mix);
  if (t === undefined) return undefined;
  if (t.frame !== null && t.frame.seq === mix.transport.seq) return t;
  flush(mix);
  t = taps.get(mix);
  if (t === undefined) return undefined;
  // A read the watcher made while handed the last frame began this one already.
  if (t.frame !== null && t.frame.seq === mix.transport.seq) return t;
  // Moved on only where the frame number has: a sync may hand over a frame and keep its number.
  if (t.seenAt !== mix.transport.seq) {
    t.was = t.seen;
    t.wasAt = t.seenAt;
    t.seen = new Set();
    t.seenAt = mix.transport.seq;
  }
  t.frame = {
    seq: mix.transport.seq,
    now: mix.now,
    timestamp: mix.timestamp,
    probed: [],
    pulled: [],
    sent: [],
    voices: mix.voices() as Handle<unknown>[],
  };
  ctlOf(mix.transport).pending.add(t.ref);
  return t;
}

function flush(mix: Any): void {
  const t = taps.get(mix);
  const frame = t?.frame;
  if (t === undefined || frame == null) return;
  t.frame = null;
  ctlOf(mix.transport).pending.delete(t.ref);
  // A debugger's watcher that throws stops neither the host's call nor the other watchers.
  for (const fn of [...t.fns.values()])
    try {
      fn(frame);
    } catch (err) {
      throwLater(err);
    }
}

function copy<T>(pose: T): T {
  try {
    return clone(pose);
  } catch {
    // Channel by channel, so one that cannot be copied is kept as is and the rest still copied,
    // and one that throws when read, which the host never read, is left out.
    const out: Record<string, unknown> = {};
    let keys: string[];
    try {
      keys = Object.keys(pose as object);
    } catch {
      return out as T;
    }
    for (const k of keys) {
      let v: unknown;
      try {
        v = (pose as Record<string, unknown>)[k];
      } catch {
        continue;
      }
      Object.defineProperty(out, k, {
        value: copyOr(v),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    return out as T;
  }
}

function copyOr(v: unknown): unknown {
  try {
    return clone(v);
  } catch {
    return v;
  }
}
