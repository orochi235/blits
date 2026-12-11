import { type LerpInto, lerpInto, lerpNumber } from '../../engine/fold/channels.js';
import { arrayCopy, copySample } from '../../engine/mix/debug/clone.js';
import { refuse } from '../../refuse.js';
import type {
  Channel,
  Easing,
  Keyframe,
  Kit,
  Patch,
  PatchState,
  Setting,
  Velocities,
} from '../../types.js';
import { type Curve, curve, startSlope } from './easing/easing.js';
import { bendKey, derivativeAt, type KeyDerivatives, type Lerp } from './key-bend.js';
import {
  alongPath,
  alongSpan,
  type KeyHandles,
  type KeyPace,
  type KeyPath,
  pathOf,
} from './key-path.js';

/**
 * What `patch` takes besides its duration and its function.
 *
 * @category patch
 */
export interface PatchOptions<I, O, S, H = unknown> {
  /** The channels this patch contributes to. Every key {@link Patch.at | `at`} sets, and no others. Default: `kit`'s. */
  writes?: readonly (keyof O)[];
  /** The channels this patch was written against, which `cue` checks a mix's kit against. */
  kit?: Partial<Kit<O>>;
  /** The fields of `setting.host` this patch reads, which `cue` checks the mix's host for. */
  reads?: readonly string[];
  /** Per-subject state. Required where `S` excludes undefined, as {@link PatchState} says. */
  state?(subject: I): S;
  step?(state: S, dt: number, subject: I, setting: Setting<S, H>): void;
  /**
   * How fast each channel `at` sets is changing at `phase`, in units per second of the patch's own
   * time: `at`'s derivative, so a velocity read off the voice (`replaces`, `mix.velocity`, a
   * handle's `read`) sees it. See `Patch.velocity`. blits takes no difference of `at` itself.
   */
  velocity?(phase: number, subject: I, setting: Setting<S, H>): Velocities<O>;
  /** A copy of `state` that shares nothing with it. See `Patch.clone`. */
  clone?(state: S): S;
  /** `state` as plain data and back, for a history store. See `Patch.pack`. */
  pack?(state: S): unknown;
  unpack?(data: unknown): S;
}

/**
 * A patch from a function of your own, called each frame for each subject with the phase, the
 * subject, and the setting (the frame's time, the voice's state, and the rest). For effects
 * keyframes cannot describe: flicker, noise, anything computed.
 *
 * @category patch
 */
export function patch<I, O, S = void, H = unknown>(
  duration: number,
  at: (phase: number, subject: I, setting: Setting<S, H>) => Partial<O>,
  opts: PatchOptions<I, O, S, H> & PatchState<I, S>,
): Patch<I, O, S, H> {
  checkDuration('patch', duration);
  const writes =
    opts.writes ?? (opts.kit ? (Object.getOwnPropertyNames(opts.kit) as (keyof O)[]) : undefined);
  if (writes === undefined)
    throw new Error('blits: a patch needs writes, or a kit to take them from');
  return {
    form: 'fn',
    duration,
    writes,
    kit: opts.kit,
    reads: opts.reads,
    at,
    state: opts.state,
    step: opts.step,
    velocity: opts.velocity,
    clone: opts.clone,
    pack: opts.pack,
    unpack: opts.unpack,
  };
}

/** Refuses a pass length that is NaN or below 0; 0 holds the phase at 0 and Infinity never ends. */
export function checkDuration(who: string, duration: number): void {
  if (!(duration >= 0)) refuse(who, 'duration', '0 or more', duration);
}

/**
 * What `keys` takes besides its duration and its stops.
 *
 * @category patch
 */
export interface KeysOptions<O> {
  /** The curve every segment takes unless a stop or `easeBy` overrides it. */
  ease?: Easing;
  /** A curve for one channel, where it differs from the rest. */
  easeBy?: (channel: `${Exclude<keyof O, symbol>}`) => Easing | undefined;
  /** Milliseconds one channel waits before it starts moving; it then travels in the time left. */
  delayBy?: (channel: `${Exclude<keyof O, symbol>}`) => number;
  /**
   * How one channel interpolates, where it should differ from the channel's own `lerp`. A mix hands
   * every keyed channel its kit's `lerp` unless this names one.
   */
  lerpBy?: (
    channel: `${Exclude<keyof O, symbol>}`,
  ) => ((a: never, b: never, u: number) => unknown) | undefined;
  /** The channels these stops were written against, which `cue` checks a mix's kit against. */
  kit?: Partial<Kit<O>>;
  /**
   * How a track of vectors keeps its speed along its stops, as {@link KeyPace} describes. Set, every
   * track whose stops are arrays of numbers of one length travels them as a path, curved where a
   * stop has {@link Keyframe.handles | `handles`} and straight elsewhere.
   */
  pace?: KeyPace;
}

function interpolate(a: unknown, b: unknown, u: number): unknown {
  if (typeof a === 'number' && typeof b === 'number') return lerpNumber(a, b, u);
  if (Array.isArray(a) && Array.isArray(b)) {
    const out = new Array<unknown>(a.length);
    for (let i = 0; i < a.length; i++) out[i] = interpolate(a[i], b[i], u);
    return out;
  }
  return u < 0.5 ? a : b;
}

interface Point {
  at: number;
  value: unknown;
  /** The curve into this point from the one before: the stop's own, else the channel's. */
  ease: Curve | undefined;
}

/** One channel of a stop list, sorted and resolved once, so a read is a binary search. */
export interface Track {
  channel: string;
  /** Every stop carrying this channel, by phase. */
  all: Point[];
  /** The same without stops at 0, which a `from: 'current'` base replaces. */
  tail: Point[];
  /** The phases of `all`, which the search reads, and of `tail`, made on its first search. */
  ats: number[];
  tailAts: number[] | null;
  delay: number;
  lerp: Lerp | undefined;
  /** The patch kit's lerp for standalone samples. */
  standaloneLerp: Lerp | undefined;
  /** Where the stops travel a path, curved by their handles or paced: see `KeysOptions.pace`. */
  path: KeyPath | null;
  /** Where every stop is a plain number lerped straight across: the stops flat, for `readNumber`. */
  numbers: { ats: Float64Array; values: Float64Array; eases: (Curve | undefined)[] } | null;
}

export interface Built {
  tracks: Track[];
  duration: number;
}

function build<O>(
  stops: readonly Keyframe<O>[],
  writes: readonly (keyof O)[],
  duration: number,
  opts: KeysOptions<O>,
): Built {
  const fallback = opts.ease === undefined ? undefined : curve(opts.ease);
  const tracks: Track[] = [];
  for (const channel of writes) {
    const name = String(channel) as `${Exclude<keyof O, symbol>}`;
    const own = opts.easeBy?.(name);
    const trackEase = own === undefined ? fallback : curve(own);
    const all: Point[] = [];
    const handles = new Map<Point, KeyHandles>();
    for (const stop of stops) {
      if (!Object.hasOwn(stop.delta as object, channel)) continue;
      const value = stop.delta[channel];
      if (value === undefined) continue;
      const pt: Point = {
        at: stop.at,
        // A copy, so every reader sees the stop as it was built: a lane may hold its numbers.
        value: keyCopy(value),
        ease: stop.ease === undefined ? trackEase : curve(stop.ease),
      };
      const own = stop.handles?.[channel];
      if (own !== undefined) handles.set(pt, own);
      all.push(pt);
    }
    all.sort((x, y) => x.at - y.at);
    const tail = all.filter((pt) => pt.at !== 0);
    const lerp = opts.lerpBy?.(name);
    const plain =
      all.length > 0 &&
      (lerp === undefined || lerp === (lerpNumber as Lerp)) &&
      all.every((pt) => typeof pt.value === 'number');
    tracks.push({
      channel: name,
      all,
      tail,
      ats: all.map((pt) => pt.at),
      tailAts: null,
      delay: opts.delayBy?.(name) ?? 0,
      lerp,
      standaloneLerp: opts.kit?.[channel]?.lerp as Lerp | undefined,
      path:
        lerp === undefined && all.length > 1
          ? pathOf(
              all.map((pt) => pt.value),
              all.map((pt) => handles.get(pt)),
              opts.pace,
              trackEase,
            )
          : null,
      numbers: plain
        ? {
            ats: Float64Array.from(all, (pt) => pt.at),
            values: Float64Array.from(all, (pt) => pt.value as number),
            eases: all.map((pt) => pt.ease),
          }
        : null,
    });
  }
  return { tracks, duration };
}

/** What `segment` found: nothing to read, one value, or a segment to interpolate along. */
export const NOTHING = 0;
export const AT = 1;
export const BETWEEN = 2;

/**
 * Where `segment` leaves a track's reading: the value, or the segment's two ends, how far along it
 * is before and after its easing, whether it leaves `base`, its length and its easing. Read it
 * before anything else reads a track.
 */
export const seg = {
  a: undefined as unknown,
  b: undefined as unknown,
  u: 0,
  eased: 0,
  first: false,
  len: 0,
  ease: undefined as Curve | undefined,
  /** The index in the track's `all` of the stop the segment ends at. */
  k: 0,
};

/** A track's phase once its channel's own delay applies. */
export function shifted(track: Track, phase: number, duration: number): number {
  return shift(track.delay, phase, duration);
}

/** A phase once a channel's delay of `delay` ms in a duration of `duration` applies. */
export function shift(delay: number, phase: number, duration: number): number {
  if (delay === 0 || duration === 0) return phase;
  // The channel travels in what is left after its wait, so it lands with the rest at phase 1.
  if (delay >= duration) return phase >= 1 ? 1 : 0;
  return Math.max(0, (phase * duration - delay) / (duration - delay));
}

/**
 * Where `phase` falls among `n` stop phases `ats[off + k * stride]`, in order: -2 for no stops, -1
 * at or before the first, `n` at or past the last, and otherwise the first stop past it, where the
 * segment from the one before ends. `segment` and `readNumber` make the same search.
 */
export function locate(
  ats: ArrayLike<number>,
  off: number,
  stride: number,
  n: number,
  phase: number,
): number {
  if (n === 0) return -2;
  if (phase <= (ats[off] as number)) return -1;
  if (phase >= (ats[off + (n - 1) * stride] as number)) return n;
  return firstPast(ats, off, stride, 1, n - 1, phase);
}

/** The first of stops `lo` to `hi` whose phase is at or past `phase`, the last known to be. */
function firstPast(
  ats: ArrayLike<number>,
  off: number,
  stride: number,
  lo: number,
  hi: number,
  phase: number,
): number {
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((ats[off + mid * stride] as number) >= phase) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

/** How far along a segment from phase `a` to `b` a phase is, before easing. */
export function fraction(phase: number, a: number, b: number): number {
  return (phase - a) / (b - a);
}

/**
 * Finds where one track is at a phase, into `seg`: the search `read` and a lane folding stops
 * straight into a subject's values both make. `base` stands in for the value at
 * phase 0, which is how `from: 'current'` starts a voice wherever the subject already is.
 */
export function segment(track: Track, phase: number, base: unknown): number {
  if (track.all.length === 0) return NOTHING;
  let lo: number;
  const o = base === undefined ? 0 : 1;
  const pts = o === 0 ? track.all : track.tail;
  if (o === 0) {
    const n = pts.length;
    lo = locate(track.ats, 0, 1, n, phase);
    if (lo === -2) return NOTHING;
    if (lo === -1 || lo === n) {
      seg.a = (pts[lo === -1 ? 0 : n - 1] as Point).value;
      return AT;
    }
  } else {
    // Stop 0 is `base`, at phase 0, and stop k is the tail's k - 1.
    const n = pts.length + 1;
    if (phase <= 0) {
      seg.a = base;
      return AT;
    }
    const last = pts[pts.length - 1] as Point | undefined;
    if (last === undefined || phase >= last.at) {
      seg.a = last === undefined ? base : last.value;
      return AT;
    }
    track.tailAts ??= pts.map((pt) => pt.at);
    lo = firstPast(track.tailAts, -1, 1, 1, n - 1, phase);
  }
  const b = pts[lo - o] as Point;
  if (phase === b.at) {
    seg.a = b.value;
    return AT;
  }
  const aAt = lo - 1 < o ? 0 : (pts[lo - 1 - o] as Point).at;
  const u = fraction(phase, aAt, b.at);
  // Before any of `seg` is written, so an easing that reads stops itself cannot overwrite it.
  const eased = b.ease ? b.ease(u) : u;
  seg.a = lo - 1 < o ? base : (pts[lo - 1 - o] as Point).value;
  seg.b = b.value;
  seg.u = u;
  seg.eased = eased;
  seg.first = lo - 1 < o;
  seg.len = b.at - aAt;
  seg.ease = b.ease;
  seg.k = lo - o + (o === 0 ? 0 : track.all.length - pts.length);
  return BETWEEN;
}

/**
 * A plain-number track at a phase, in exactly `segment`'s and `read`'s arithmetic: the stop at or
 * past the phase by binary search, the fraction before easing, then a straight lerp.
 */
function readNumber(t: NonNullable<Track['numbers']>, phase: number): number {
  const ats = t.ats;
  const values = t.values;
  const n = ats.length;
  if (phase <= (ats[0] as number)) return values[0] as number;
  if (phase >= (ats[n - 1] as number)) return values[n - 1] as number;
  let lo = 1;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((ats[mid] as number) >= phase) hi = mid;
    else lo = mid + 1;
  }
  if (phase === ats[lo]) return values[lo] as number;
  const a = ats[lo - 1] as number;
  const u = (phase - a) / ((ats[lo] as number) - a);
  const ease = t.eases[lo];
  const eased = ease ? ease(u) : u;
  return lerpNumber(values[lo - 1] as number, values[lo] as number, eased);
}

/** Reads one track at a phase; `base` as `segment` takes it. */
function read(
  track: Track,
  phase: number,
  base: unknown,
  lerp: Lerp | undefined,
  /** Units per ms of the voice's clock, for a retarget's first segment. */
  slope: unknown,
  /** The ms of the voice's clock the track's phase takes from 0 to 1, once its delay is out. */
  span: number,
  into: LerpInto | undefined,
  reuse: unknown[] | undefined,
  starts: KeyDerivatives | undefined,
  index: number,
): unknown {
  const numbers = track.numbers;
  const by = track.lerp ?? lerp ?? track.standaloneLerp;
  if (
    numbers !== null &&
    base === undefined &&
    slope === undefined &&
    (by === undefined || by === (lerpNumber as Lerp))
  )
    return readNumber(numbers, phase);
  const path = track.path;
  if (path !== null && path.pace === 'path' && base === undefined && slope === undefined) {
    const all = track.all;
    const first = (all[0] as Point).at;
    const last = (all[all.length - 1] as Point).at;
    return alongPath(
      path,
      all.map((pt) => pt.value),
      first,
      last,
      phase,
    );
  }
  const found = segment(track, phase, base);
  if (found === NOTHING) return undefined;
  if (found === AT) return seg.a;
  const aValue = seg.a;
  const bValue = seg.b;
  const u = seg.u;
  const eased = seg.eased;
  const first = seg.first;
  const len = seg.len;
  const ease = seg.ease;
  let value: unknown;
  if (path !== null && !first) {
    value = alongSpan(path, seg.k, aValue as number[], bValue as number[], eased);
  } else if (into !== undefined) {
    value = into(reuse, aValue, bValue, eased);
    lastRead.wrote = value;
  } else {
    value = by ? by(aValue as never, bValue as never, eased) : interpolate(aValue, bValue, eased);
  }
  // Leaving a retarget's base, bend the first segment so it starts at the slope the subject had:
  // add c·u(1−u)², which is 0 at both ends, flat at the end, and fixes the slope at the start.
  if (slope === undefined || !first) return value;
  const e0 = ease ? startSlope(ease) : 1;
  if (!Number.isFinite(e0)) return value;
  const derivative = derivativeAt(starts, index, by, into, aValue, bValue);
  return bendKey(value, slope, derivative, e0, span * len, u, value === lastRead.wrote);
}

/** The array the last `read` interpolated into, which only its caller's record holds. */
const lastRead: { wrote: unknown } = { wrote: undefined };

/**
 * Arrays a reader lets keyed reads interpolate into, by track. Each only ever holds what a read made,
 * never a stop's or a base's, and a delta read through it is good until the next read through it.
 */
export type Scratch = (unknown[] | undefined)[];

/**
 * Per track, the in-place form of the `lerp` a read takes, where it is the mix channel's own and the
 * channel has one. `channels` holds the mix's channel per track, in `writes` order.
 */
export function intosOf(
  built: Built,
  channels: readonly Channel<unknown>[],
): (LerpInto | undefined)[] {
  return built.tracks.map((track, i) => {
    const channel = channels[i] as Channel<unknown>;
    return track.lerp === undefined || track.lerp === channel.lerp ? lerpInto(channel) : undefined;
  });
}

/**
 * Evaluates built stops into `out`; a channel with nothing to read at this phase is left undefined.
 * `lerps` holds the mix's channel `lerp` per track, in `writes` order, for a track the patch did not
 * give one.
 */
export function readKeys(
  built: Built,
  phase: number,
  out: Record<string, unknown>,
  base?: Record<string, unknown>,
  lerps?: readonly (Lerp | undefined)[],
  /** Per channel, how fast a retargeted subject was moving, units per ms of the voice's clock. */
  slopes?: Record<string, unknown>,
  intos?: readonly (LerpInto | undefined)[],
  scratch?: Scratch,
  /** Where the bend keeps each track's starting derivative for as long as `base` holds. */
  starts?: KeyDerivatives,
): Record<string, unknown> {
  const duration = built.duration;
  for (let i = 0; i < built.tracks.length; i++) {
    const track = built.tracks[i] as Track;
    const perMs = slopes?.[track.channel];
    const into = scratch === undefined ? undefined : intos?.[i];
    lastRead.wrote = undefined;
    const value = read(
      track,
      shifted(track, phase, duration),
      base?.[track.channel],
      lerps?.[i],
      duration === 0 ? undefined : perMs,
      duration - track.delay,
      into,
      into === undefined ? undefined : (scratch as Scratch)[i],
      starts,
      i,
    );
    if (into !== undefined && value === lastRead.wrote)
      (scratch as Scratch)[i] = value as unknown[];
    const channel = track.channel;
    if (value !== undefined && channel === '__proto__' && !Object.hasOwn(out, channel)) {
      Object.defineProperty(out, channel, {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      });
    } else if (value !== undefined || Object.hasOwn(out, channel)) out[channel] = value;
  }
  return out;
}

const cache = new WeakMap<object, Built>();

/**
 * The built form of a patch's stops, made on first ask for a patch `keys()` did not build: a copy
 * of one, or one another copy of blits made, each read by the fields it carries.
 */
export function builtOf<I, O, S>(p: Patch<I, O, S>): Built {
  let held = cache.get(p);
  if (held === undefined) {
    held = build(p.keys as readonly Keyframe<O>[], p.writes, p.duration, p);
    cache.set(p, held);
  }
  return held;
}

function sampleKeys<O>(built: Built, phase: number, base?: Partial<O>): Partial<O> {
  const out = readKeys(built, phase, {}, base as Record<string, unknown> | undefined);
  for (const channel of Object.keys(out)) out[channel] = keyCopy(out[channel]);
  return out as Partial<O>;
}

/** Evaluates a stop list into a fresh delta. */
export function evalKeys<O>(
  stops: readonly Keyframe<O>[],
  writes: readonly (keyof O)[],
  phase: number,
  duration: number,
  opts: KeysOptions<O>,
  base?: Partial<O>,
): Partial<O> {
  return sampleKeys(build(stops, writes, duration, opts), phase, base);
}

/** Copies array geometry, including nested rows in an authored matrix. */
function keyCopy(value: unknown, seen?: WeakMap<object, unknown[]>): unknown {
  if (!Array.isArray(value)) return arrayCopy(value);
  // A flat array, as nearly every sample is, takes no map: one a sample cost `keys-` 31 B.
  if (seen === undefined && !nested(value)) return arrayCopy(value);
  const prior = seen?.get(value);
  if (prior !== undefined) return prior;
  const copy = new Array<unknown>(value.length);
  const copies = seen ?? new WeakMap<object, unknown[]>();
  copies.set(value, copy);
  for (let i = 0; i < value.length; i++) copy[i] = keyCopy(value[i], copies);
  return copy;
}

function nested(value: readonly unknown[]): boolean {
  for (let i = 0; i < value.length; i++) if (Array.isArray(value[i])) return true;
  return false;
}

/**
 * A patch made of keyframes: values at points through its duration, with the frames between
 * worked out from the stops either side, as in CSS `@keyframes`.
 *
 * @category patch
 */
export function keys<I, O>(
  duration: number,
  stops: readonly Keyframe<O>[],
  opts: KeysOptions<O> = {},
): Patch<I, O, void> {
  checkDuration('keys', duration);
  for (let i = 0; i < stops.length; i++) {
    const at = (stops[i] as Keyframe<O>).at;
    if (!(at >= 0 && at <= 1)) refuse('keys', `stops[${i}].at`, 'from 0 to 1', at);
  }
  const snapshot = stops.map(({ at, delta, ease, handles }) => ({
    at,
    ...(handles === undefined ? {} : { handles: copySample(handles) as Keyframe<O>['handles'] }),
    delta: Object.fromEntries(
      Object.entries(delta as Record<string, unknown>).map(([name, value]) => [
        name,
        keyCopy(value),
      ]),
    ) as Partial<O>,
    ease: copySample(ease) as Easing | undefined,
  }));
  const writes = [...new Set(snapshot.flatMap((s) => Object.keys(s.delta) as (keyof O)[]))];
  const made = build(snapshot, writes, duration, opts);
  const p: Patch<I, O, void> = {
    form: 'keys',
    duration,
    writes,
    kit: opts.kit,
    keys: snapshot,
    ...given(opts),
    // A copy of the patch carries this `at` with fields of its own, which it is read by.
    at(phase) {
      return sampleKeys(this === p || this?.form !== 'keys' ? made : builtOf(this), phase);
    },
  };
  cache.set(p, made);
  return p;
}

/** The `keys` options a patch carries as fields, those given only: an absent one adds no key. */
function given<O>(opts: KeysOptions<O>): Partial<Patch<never, O>> {
  const out: { -readonly [K in keyof Patch<never, O>]?: Patch<never, O>[K] } = {};
  if (opts.ease !== undefined) out.ease = opts.ease;
  if (opts.easeBy !== undefined) out.easeBy = opts.easeBy;
  if (opts.delayBy !== undefined) out.delayBy = opts.delayBy;
  if (opts.lerpBy !== undefined) out.lerpBy = opts.lerpBy;
  if (opts.pace !== undefined) out.pace = opts.pace;
  return out;
}
