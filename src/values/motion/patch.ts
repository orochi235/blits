import {
  discreteLerp,
  inheritedKey,
  type LerpInto,
  lerpInto,
  lerpIsDiscrete,
  lerpNumber,
  numericOf,
  ownChannel,
  stableLerpResult,
} from '../../engine/fold/channels.js';
import { membersOf, memberTurns, rotationsOf } from '../../engine/fold/vec/members.js';
import { stockPointwise } from '../../engine/fold/vec/vec.js';
import { copy, copySample } from '../../engine/mix/debug/clone.js';
import { refuse } from '../../refuse.js';
import type {
  Channel,
  Easing,
  Keyframe,
  KeyLerps,
  Patch,
  PatchKit,
  PatchState,
  Setting,
  Velocities,
} from '../../types.js';
import { lerpsCoverage } from '../color/color.js';
import { type Curve, curve, startSlope } from './easing/easing.js';
import {
  bendKey,
  type DelayedSlope,
  derivativeAt,
  type KeyLeaving,
  type Lerp,
  pathOn,
} from './key-bend.js';
import { checkFace, type Face, faceAt, faceTrack, type KeyFace } from './key-face.js';
import { alongSpan, type KeyHandles, type KeyPace, type KeyPath, pathOf } from './key-path.js';
import { AT, authored, NOTHING, place, seg, shifted } from './key-segment.js';

/** A channel's name as an object's keys give it: a string, where `O` names it by a number too. */
type Name<O> = `${Exclude<keyof O, symbol>}`;

/**
 * What `patch` takes besides its duration and its function.
 *
 * @category patch
 */
export interface PatchOptions<I, O, S, H = unknown> {
  /** The channels this patch contributes to. Every key {@link Patch.at | `at`} sets, and no others. Default: `kit`'s. */
  writes?: readonly (keyof O | `${Exclude<keyof O, symbol>}`)[];
  /** The channels this patch was written against, which `cue` checks a mix's kit against. */
  kit?: PatchKit<O>;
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
  const kit = keptKit(opts.kit);
  const writes = opts.writes ?? (kit ? (Object.keys(kit) as Name<O>[]) : undefined);
  if (writes === undefined)
    throw new Error('blits: a patch needs writes, or a kit to take them from');
  return {
    form: 'fn',
    duration,
    writes: [...writes],
    kit,
    reads: opts.reads === undefined ? undefined : [...opts.reads],
    at,
    ...settings(opts, ['state', 'step', 'velocity', 'clone', 'pack', 'unpack']),
  };
}

/**
 * A patch's own copy of the kit it was written against, so a host changing its map later changes
 * nothing the patch says of itself. The channels stay the ones given: one with no kind is known by
 * its identity.
 */
export function keptKit<O>(kit: PatchKit<O> | undefined): PatchKit<O> | undefined {
  if (kit === undefined) return undefined;
  const inherited = inheritedKey(kit);
  if (inherited !== undefined)
    throw new TypeError(`blits: kit channel "${String(inherited)}" must be an own property`);
  return Object.freeze(ownNamed(kit, undefined, Object.create(null)));
}

/** Read documented fields by name, retaining the receiver of any method. */
function settings<T, K extends Extract<keyof T, string>>(
  source: T,
  names: readonly K[],
): Pick<T, K> {
  const out: Record<string, unknown> = {};
  for (const name of names) {
    const value = source[name];
    if (value !== undefined)
      put(out, name, typeof value === 'function' ? value.bind(source) : value);
  }
  return out as Pick<T, K>;
}

function easingSnapshot(ease: Easing | undefined): Easing | undefined {
  if (typeof ease !== 'object') return ease;
  const fields = settings(ease, ['bezier', 'steps', 'jump', 'linear']);
  return copySample(fields) as Easing;
}

function handleSnapshot(handle: unknown): unknown {
  return handle === undefined
    ? undefined
    : copySample(settings(handle as KeyHandles, ['in', 'out']));
}

/** A copy of a map keyed by channel, with every name it holds, one not enumerable too, and each value as `value` gives it. */
export function ownNamed<T extends object>(
  map: T,
  value?: (v: unknown) => unknown,
  out: Record<string, unknown> = {},
): T {
  for (const name of Object.getOwnPropertyNames(map)) {
    const v: unknown = map[name as keyof T];
    put(out, name, value === undefined ? v : value(v));
  }
  return out as T;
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
  /**
   * Milliseconds one channel waits before it starts moving; it then travels in the time left. The
   * channel `face` writes waits as the one it follows does, so one of its own is refused.
   */
  delayBy?: (channel: `${Exclude<keyof O, symbol>}`) => number;
  /**
   * How one channel interpolates, where it should differ from the channel's own `lerp`. A mix hands
   * every keyed channel its kit's `lerp` unless this names one. A channel it names travels no path:
   * `pace` leaves it alone, and a stop giving it {@link Keyframe.handles | `handles`} throws.
   * One lerp does for channels of one type. Where they differ, look it up in a table, since
   * TypeScript does not tell from a comparison which channel was asked about:
   *
   * ```ts
   * const lerps: KeyLerps<Pose> = { x: (a, b, u) => a + (b - a) * u * u, label: (a, b) => b };
   * keys<Part, Pose>(1000, stops, { lerpBy: (channel) => lerps[channel] });
   * ```
   */
  lerpBy?: <K extends `${Exclude<keyof O, symbol>}`>(channel: K) => KeyLerps<O>[K];
  /** The channels these stops were written against, which `cue` checks a mix's kit against. */
  kit?: PatchKit<O>;
  /**
   * How a track of vectors keeps its speed along its stops, as {@link KeyPace} describes. Set, every
   * track whose stops are arrays of numbers of one length and whose channel lerps along plain axes
   * travels them as a path, curved where a
   * stop has {@link Keyframe.handles | `handles`} and straight elsewhere.
   */
  pace?: KeyPace;
  /**
   * Writes an angle channel that turns a subject to face along a 2D vector track, as
   * {@link KeyFace} describes. The channel joins `writes`; a stop that keys it throws.
   */
  face?: KeyFace<O>;
}

function interpolate(a: unknown, b: unknown, u: number): unknown {
  if (typeof a === 'number' && typeof b === 'number') return lerpNumber(a, b, u);
  if (Array.isArray(a) && Array.isArray(b)) {
    if (u === 0) return a;
    if (u === 1) return b;
    const out = new Array<unknown>(a.length);
    for (let i = 0; i < a.length; i++) out[i] = interpolate(a[i], b[i], u);
    return out;
  }
  return u < 0.5 ? a : b;
}

export interface Point {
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
  lerpCall: Lerp | undefined;
  /** The patch kit's lerp for standalone samples. */
  standaloneLerp: Lerp | undefined;
  standaloneCall: Lerp | undefined;
  /** Where the stops travel a path, curved by their handles or paced: see `KeysOptions.pace`. */
  path: KeyPath | null;
  /** Where every stop is a plain number lerped straight across: the stops flat, for `readNumber`. */
  numbers: { ats: Float64Array; values: Float64Array; eases: (Curve | undefined)[] } | null;
  /** On the track `KeysOptions.face` writes, what it follows; its value is `faceAt`'s. */
  face?: Face;
}

export interface Built {
  tracks: Track[];
  facing: Track | undefined;
  duration: number;
  /** Whether any track travels a path. */
  paths: boolean;
}

function build<O>(
  stops: readonly Keyframe<O>[],
  writes: Patch<never, O>['writes'],
  duration: number,
  opts: KeysOptions<O>,
  channelAt?: (name: string) => Channel<unknown> | undefined,
): Built {
  for (let i = 0; i < stops.length; i++) {
    const { delta, handles } = stops[i] as Keyframe<O>;
    if (handles === undefined) continue;
    for (const name of Object.getOwnPropertyNames(handles) as (keyof O)[]) {
      if (handles[name] !== undefined && (!Object.hasOwn(delta, name) || delta[name] === undefined))
        throw new Error(
          `blits: keys() stops[${i}] gives handles for ${String(name)} without a value`,
        );
    }
  }
  const fallback = opts.ease === undefined ? undefined : curve(opts.ease);
  const tracks: Track[] = [];
  const face = opts.face;
  if (face !== undefined) checkFace(face, stops, writes);
  let faced = -1;
  let followed: { track: Track; at: number; handles: (KeyHandles | undefined)[] } | undefined;
  for (const channel of writes as readonly (keyof O)[]) {
    const name = String(channel) as Name<O>;
    if (face !== undefined && name === face.channel) {
      faced = tracks.length;
      tracks.push(undefined as unknown as Track);
      continue;
    }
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
      const { handles: held } = stop;
      const own = held !== undefined && Object.hasOwn(held, channel) ? held[channel] : undefined;
      if (own !== undefined) handles.set(pt, own);
      all.push(pt);
    }
    all.sort((x, y) => x.at - y.at);
    const tail = all.filter((pt) => pt.at !== 0);
    const lerp = opts.lerpBy?.(name) as Lerp | undefined;
    if (lerp !== undefined && handles.size > 0)
      throw new Error(
        `blits: keys stops give handles for ${JSON.stringify(name)}, which \`lerpBy\` interpolates; drop one of them`,
      );
    if (handles.size > 0) checkHandled(name, stops);
    const plain =
      all.length > 0 &&
      (lerp === undefined || lerp === (lerpNumber as Lerp)) &&
      all.every((pt) => typeof pt.value === 'number');
    const ch =
      channelAt === undefined
        ? (ownChannel(opts.kit, channel) as Channel<unknown> | undefined)
        : channelAt(name);
    let path =
      lerp === undefined
        ? pathOf(
            all.map((pt) => pt.value),
            all.map((pt) => handles.get(pt)),
            opts.pace,
            trackEase,
          )
        : null;
    if (path !== null && ch !== undefined && !plainPath(ch, all, handles.size > 0)) {
      if (handles.size > 0)
        throw new Error(
          `blits: keys stops give handles for ${JSON.stringify(name)}, whose channel lerp does not travel a plain path`,
        );
      path = null;
    }
    const track: Track = {
      channel: name,
      all,
      tail,
      ats: all.map((pt) => pt.at),
      tailAts: null,
      delay: opts.delayBy?.(name) ?? 0,
      lerp,
      lerpCall: lerp === undefined || lerp === (lerpNumber as Lerp) ? lerp : ownedLerp(lerp),
      standaloneLerp: ch?.lerp as Lerp | undefined,
      standaloneCall: ch === undefined ? undefined : channelLerpCall(ch),
      path,
      numbers: plain
        ? {
            ats: Float64Array.from(all, (pt) => pt.at),
            values: Float64Array.from(all, (pt) => pt.value as number),
            eases: all.map((pt) => pt.ease),
          }
        : null,
    };
    tracks.push(track);
    if (face !== undefined && name === face.along)
      followed = { track, at: tracks.length - 1, handles: all.map((pt) => handles.get(pt)) };
  }
  if (face !== undefined && faced >= 0 && followed !== undefined) {
    const wait = opts.delayBy?.(face.channel as Name<O>) ?? 0;
    const { delay } = followed.track;
    if (wait !== 0 && wait !== delay)
      throw new Error(
        `blits: keys delayBy gives ${face.channel} ${wait} ms, but face turns it with ${face.along}, which waits ${delay}`,
      );
    const authoredKit = opts.kit as Partial<Record<string, Channel<unknown>>> | undefined;
    const playing = channelAt?.(face.channel);
    const angleChannel =
      playing !== undefined && numericOf(playing)?.turn !== undefined
        ? playing
        : ownChannel(authoredKit, face.channel);
    tracks[faced] = faceTrack(face, followed.track, followed.at, followed.handles, angleChannel);
  }
  return { tracks, facing: tracks[faced], duration, paths: tracks.some((t) => t.path !== null) };
}

/** Paths use straight axes. Compare unregistered lerps on each authored span at construction. */
function plainPath(channel: Channel<unknown>, points: readonly Point[], handled: boolean): boolean {
  const numeric = numericOf(channel);
  if (
    lerpsCoverage(channel) ||
    rotationsOf(channel).length > 0 ||
    memberTurns(channel) !== undefined ||
    numeric?.turn !== undefined ||
    numeric?.turns?.some((turn) => turn > 0)
  )
    return false;
  const members = membersOf(channel);
  if (numeric?.op === 'last' || (numeric?.op === 'own' && members === undefined)) return false;
  if (stockPointwise(channel) && members?.every(({ of }) => of.lerp === lerpNumber)) return true;
  let moves = false;
  const probes = handled ? [-0.5, 0, 0.25, 0.5, 0.75, 1, 1.5] : [0, 0.25, 0.5, 0.75, 1];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]?.value as number[];
    const b = points[i]?.value as number[];
    moves ||= a.some((value, axis) => value !== b[axis]);
    if (!plainSpan(channel, a, b, probes)) return false;
  }
  if (!moves && handled) {
    const a = points[0]?.value as number[];
    const b = a.map((value, axis) => value + (axis + 1) * Math.max(1, Math.abs(value)));
    return plainSpan(channel, a, b, probes) && plainSpan(channel, b, a, probes);
  }
  return points.length > 1;
}

function plainSpan(channel: Channel<unknown>, a: number[], b: number[], probes: number[]): boolean {
  for (const u of probes) {
    const got = channel.lerp(a, b, u);
    if (!Array.isArray(got) || got.length !== a.length) return false;
    for (let axis = 0; axis < a.length; axis++) {
      const want = lerpNumber(a[axis] as number, b[axis] as number, u);
      if (
        typeof got[axis] !== 'number' ||
        !(Math.abs(got[axis] - want) <= Number.EPSILON * 8 * Math.max(1, Math.abs(want)))
      )
        return false;
    }
  }
  return true;
}

/** Throws where a channel given handles has a stop its path cannot pass through. */
function checkHandled(name: string, stops: readonly { readonly delta: object }[]): void {
  let axes: number | undefined;
  for (let i = 0; i < stops.length; i++) {
    const { delta } = stops[i] as { delta: Record<string, unknown> };
    const v = Object.hasOwn(delta, name) ? delta[name] : undefined;
    if (v === undefined) continue;
    if (Array.isArray(v) && v.every((x) => typeof x === 'number')) {
      axes ??= v.length;
      if (v.length === axes) continue;
    }
    throw new Error(
      `blits: keys stops give handles for ${JSON.stringify(name)}, but stops[${i}] holds no array of ${axes === undefined ? '' : `${axes} `}numbers there`,
    );
  }
}

/**
 * A plain-number track at a phase, in exactly `segment`'s and `read`'s arithmetic: the stop at or
 * past the phase by binary search, the fraction before easing, then a straight lerp.
 */
function readNumber(t: NonNullable<Track['numbers']>, phase: number): number {
  const ats = t.ats;
  const values = t.values;
  const n = ats.length;
  if (phase >= (ats[n - 1] as number)) return values[n - 1] as number;
  if (phase <= (ats[0] as number)) return values[0] as number;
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
  scratch: Scratch | undefined,
  leaving: KeyLeaving | undefined,
  index: number,
  turns: readonly number[],
): unknown {
  const numbers = track.numbers;
  if (numbers !== null && base === undefined && slope === undefined) {
    const raw = track.lerp ?? lerp ?? track.standaloneLerp;
    if (raw === undefined || raw === (lerpNumber as Lerp)) return readNumber(numbers, phase);
  }
  const by = track.lerpCall ?? lerp ?? track.standaloneCall;
  const own = track.path;
  const path = own === null ? null : pathOn(track, base, leaving, index);
  const found = place(track, path, phase, base);
  if (found === NOTHING) return undefined;
  if (found === AT) return seg.a;
  const aValue = seg.a;
  const bValue = seg.b;
  const u = seg.u;
  const eased = seg.eased;
  const first = seg.first;
  const len = seg.len;
  const ease = seg.ease;
  const k = seg.k;
  // Take the derivative before the value, since a lerp may reuse its returned array.
  const speed =
    slope === undefined || !first
      ? undefined
      : typeof slope === 'object' && !Array.isArray(slope)
        ? leaving?.delayed?.(slope as DelayedSlope, index)
        : slope;
  const e0 = speed !== undefined && ease ? startSlope(ease) : 1;
  const start =
    speed !== undefined && Number.isFinite(e0)
      ? derivativeAt(leaving, index, track, base, path, by, into, aValue, bValue, e0)
      : undefined;
  let value: unknown;
  let fresh = false;
  // Past a base that is no point of the path, the authored segments still follow it.
  const placed = path ?? (!first ? own : null);
  const spanAt = path !== null || placed === null ? k : k + authored(track, base);
  if (placed !== null && (by === undefined || placed.spans[spanAt]?.c1 !== null)) {
    value = alongSpan(placed, spanAt, aValue as number[], bValue as number[], eased);
    fresh = true;
  } else if (into !== undefined) {
    const owned = into(scratch?.[index], aValue, bValue, eased);
    if (scratch !== undefined) scratch[index] = owned;
    value = owned;
    fresh = true;
  } else {
    value = by ? by(aValue as never, bValue as never, eased) : interpolate(aValue, bValue, eased);
  }
  return speed === undefined || start === undefined
    ? value
    : bendKey(value, speed, start, e0, span * len, u, fresh, turns, base);
}

/** Prepare a channel method for invocation, keeping the raw lerp for identity checks. */
export function channelLerpCall(channel: Channel<unknown>): Channel<unknown>['lerp'] {
  const lerp = channel.lerp;
  if (lerp === lerpNumber || stableLerpResult(channel)) return lerp;
  return ownedLerp(lerp, channel);
}

/** Own a borrowed result before a different track can call the same lerp. */
function ownedLerp<T>(lerp: (a: T, b: T, u: number) => unknown, receiver?: Channel<unknown>) {
  const call = (a: T, b: T, u: number): unknown => {
    const value = lerp.call(receiver, a, b, u);
    return value === a || value === b ? value : copySample(value);
  };
  discreteLerp(call, (axis) => lerpIsDiscrete(lerp, axis));
  return call;
}

const NONE: readonly number[] = [];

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

/** Sets `channel` on a delta as its own property, `__proto__` too, which plain assignment loses. */
export function put(out: Record<string, unknown>, channel: string, value: unknown): void {
  if (channel === '__proto__' && !Object.hasOwn(out, channel))
    Object.defineProperty(out, channel, {
      value,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  else out[channel] = value;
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
  /** Where each track keeps what it works out of `base`, for as long as that holds. */
  leaving?: KeyLeaving,
  /** Per track, the first axis of each rotation its channel holds, which a bend turns. */
  turns?: readonly (readonly number[])[],
): Record<string, unknown> {
  const duration = built.duration;
  // Sample the heading before any track can return a borrowed interpolation result.
  const facing = built.facing;
  const face = facing?.face;
  const angle =
    facing !== undefined && face !== undefined
      ? faceAt(
          face,
          shifted(facing, phase, duration),
          base?.[face.along.channel],
          leaving,
          lerps?.[face.at],
          intos?.[face.at],
        )
      : undefined;
  for (let i = 0; i < built.tracks.length; i++) {
    const track = built.tracks[i] as Track;
    const perMs = slopes?.[track.channel];
    const into = scratch === undefined ? undefined : intos?.[i];
    const value =
      track === facing
        ? angle
        : read(
            track,
            shifted(track, phase, duration),
            base?.[track.channel],
            lerps?.[i],
            duration === 0 ? undefined : perMs,
            duration - track.delay,
            into,
            scratch,
            leaving,
            i,
            turns?.[i] ?? NONE,
          );
    const channel = track.channel;
    if (value !== undefined || Object.hasOwn(out, channel)) put(out, channel, value);
  }
  return out;
}

const cache = new WeakMap<object, Built>();
const authoredStops = new WeakMap<object, readonly Keyframe<never>[]>();

/**
 * The built form of a patch's stops, made on first ask for a patch `keys()` did not build: a copy
 * of one, or one another copy of blits made, each read by the fields it carries.
 */
export function builtOf<I, O, S>(p: Patch<I, O, S>): Built {
  let held = cache.get(p);
  if (held === undefined) {
    const stops = p.keys as readonly Keyframe<O>[];
    held = build(
      (authoredStops.get(stops) as readonly Keyframe<O>[] | undefined) ?? stops,
      p.writes,
      p.duration,
      p,
    );
    cache.set(p, held);
  }
  return held;
}

const voiced = new WeakMap<object, WeakMap<object, Built>>();

/** Prepare tracks against the mix's channels before any voice can read them. */
export function builtFor<I, O, S>(
  p: Patch<I, O, S>,
  slotOf: ReadonlyMap<string, number>,
  channels: readonly Channel<unknown>[],
): Built {
  const original = builtOf(p);
  if (!original.paths && p.pace === undefined) return original;
  let byKit = voiced.get(p);
  if (byKit === undefined) {
    byKit = new WeakMap();
    voiced.set(p, byKit);
  }
  let held = byKit.get(channels);
  if (held === undefined) {
    const stops = p.keys as readonly Keyframe<O>[];
    held = build(
      (authoredStops.get(stops) as readonly Keyframe<O>[] | undefined) ?? stops,
      p.writes,
      p.duration,
      p,
      (name) => channels[slotOf.get(name) as number],
    );
    byKit.set(channels, held);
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
  writes: Patch<never, O>['writes'],
  phase: number,
  duration: number,
  opts: KeysOptions<O>,
  base?: Partial<O>,
): Partial<O> {
  return sampleKeys(build(stops, writes, duration, opts), phase, base);
}

/**
 * A stop's value as the patch keeps it or a standalone sample hands it out, sharing nothing it could
 * be edited through: arrays, views and plain objects are copied at every depth, as `copy` does, and
 * a class instance or a function is kept.
 */
function keyCopy(value: unknown): unknown {
  if (typeof value !== 'object' || value === null) return value;
  // A flat array, as nearly every sample is, takes no map: one a sample cost `keys-` 31 B.
  if (Array.isArray(value) && !nested(value)) return [...value];
  return copy(value);
}

function nested(value: readonly unknown[]): boolean {
  for (let i = 0; i < value.length; i++)
    if (typeof value[i] === 'object' && value[i] !== null) return true;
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
  const snapshot = snapshotStops(stops);
  const writes = [
    ...new Set(
      snapshot.flatMap((s) =>
        (Object.keys(s.delta) as Name<O>[]).filter(
          (name) => s.delta[name as keyof O] !== undefined,
        ),
      ),
    ),
  ];
  const metadata = given(opts);
  const { face } = metadata;
  if (face !== undefined && !writes.includes(face.channel as Name<O>))
    writes.push(face.channel as Name<O>);
  const kit = keptKit(opts.kit);
  // From what the patch carries, so a copy of it cannot be built from another reading of the options.
  const made = build(snapshot, writes, duration, { ...metadata, kit });
  const p: Patch<I, O, void> = {
    form: 'keys',
    duration,
    writes,
    kit,
    keys: snapshotStops(snapshot),
    ...metadata,
    // A copy of the patch carries this `at` with fields of its own, which it is read by.
    at(phase) {
      return sampleKeys(this === p || this?.form !== 'keys' ? made : builtOf(this), phase);
    },
  };
  authoredStops.set(p.keys as object, snapshot as readonly Keyframe<never>[]);
  cache.set(p, made);
  return p;
}

function snapshotStops<O>(stops: readonly Keyframe<O>[]): readonly Keyframe<O>[] {
  return stops.map(({ at, delta, ease, handles }) => ({
    at,
    ...(handles === undefined ? {} : { handles: ownNamed(handles, handleSnapshot) }),
    delta: ownNamed(delta, keyCopy),
    ease: easingSnapshot(ease),
  }));
}

/** Retain each option's answer across copies, including when it answered undefined. */
function answers<K, V>(ask: (channel: K) => V): (channel: K) => V {
  const held = new Map<K, V>();
  return (channel) => {
    if (!held.has(channel)) held.set(channel, ask(channel));
    return held.get(channel) as V;
  };
}

/**
 * The `keys` options a patch carries as fields, those given only: an absent one adds no key. Each is
 * read by name, and a method stays bound to the options it came with, so a class can give them.
 */
function given<O>(opts: KeysOptions<O>): Partial<Patch<never, O>> {
  const { ease, face, easeBy, delayBy, lerpBy, ...out } = settings(opts, [
    'ease',
    'easeBy',
    'delayBy',
    'lerpBy',
    'pace',
    'face',
  ]);
  return {
    ...out,
    ...(easeBy === undefined
      ? {}
      : { easeBy: answers((channel: Name<O>) => easingSnapshot(easeBy(channel))) }),
    ...(delayBy === undefined ? {} : { delayBy: answers(delayBy) }),
    ...(lerpBy === undefined ? {} : { lerpBy: answers(lerpBy) as typeof lerpBy }),
    ...(ease === undefined ? {} : { ease: easingSnapshot(ease) }),
    ...(face === undefined ? {} : { face: settings(face, ['channel', 'along', 'offset']) }),
  };
}
