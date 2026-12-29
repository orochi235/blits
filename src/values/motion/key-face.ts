import { type LerpInto, lerpIsDiscrete, numericOf } from '../../engine/fold/channels.js';
import { Loans } from '../../nest.js';
import { refuse } from '../../refuse.js';
import type { Channel } from '../../types.js';
import { type KeyLeaving, type Lerp, pathOn } from './key-bend.js';
import {
  type KeyHandles,
  type KeyPath,
  pathOf,
  SAMPLES,
  spot,
  spotAt,
  still,
  tangentAt,
} from './key-path.js';
import { lerpSample } from './key-sample.js';
import { AT, authored, authoredPathSpan, NOTHING, place, seg } from './key-segment.js';
import { channelLerpCall, type Point, type Track } from './patch.js';

/**
 * Turns a subject to face the way it travels, as SVG's `<animateMotion rotate="auto">` and Lottie's
 * auto-orient do: `keys` writes `channel` as the angle of the direction the 2D vector track `along`
 * moves in at each phase, its tangent, plus `offset`. The angle is in the unit of a full `turn`
 * the kit's `channel` vouches for, as `angle()` makes it, else degrees; `offset` is in the same
 * unit, so `rotate="auto-reverse"` is half a turn. It follows the path's shape, curved by
 * {@link Keyframe.handles | handles} and paced by {@link KeysOptions.pace | pace}, not its speed:
 * an easing does not turn it. A track its lerp interpolates, by `lerpBy` or its channel's own, is
 * followed the way that lerp takes it. Where the path stands still, it keeps the last direction it had,
 * or the first it will have before it moves. A `from: 'current'` start does not turn it: until the
 * subject reaches the first stop, it faces as the stops alone would have it.
 *
 * @category patch
 */
export interface KeyFace<O> {
  /** The angle channel it writes, which no stop may key. It waits by `delayBy` as `along` does, and
   *  can hold any number. */
  readonly channel: {
    [K in keyof O]-?: unknown extends O[K]
      ? `${Exclude<K, symbol>}`
      : NonNullable<O[K]> extends number
        ? number extends O[K]
          ? `${Exclude<K, symbol>}`
          : never
        : never;
  }[keyof O];
  /** The track it follows: every stop that keys it holds two numbers, x then y. */
  readonly along: {
    [K in keyof O]-?: unknown extends O[K]
      ? `${Exclude<K, symbol>}`
      : NonNullable<O[K]> extends readonly number[]
        ? `${Exclude<K, symbol>}`
        : never;
  }[keyof O];
  /** Added to the angle, in its unit. Default 0. */
  readonly offset?: number;
}

/** What a face track reads: the track it follows, and the angle's unit and offset. */
export interface Face {
  along: Track;
  /** The followed track's index among the patch's. */
  at: number;
  path: KeyPath;
  /** How far along each segment its own easing starts and ends it. */
  starts: readonly number[];
  ends: readonly number[];
  authoredSpan: number | undefined;
  pathStart: number;
  pathEnd: number;
  /** A full turn in the angle's unit. */
  turn: number;
  offset: number;
  movesX: boolean;
  movesY: boolean;
}

/**
 * Throws where `face` cannot follow the stops given, or names a channel missing from `writes`, which
 * a mix takes a patch's channels from: see `KeyFace`.
 */
export function checkFace<O>(
  face: KeyFace<O>,
  stops: readonly { readonly delta: object }[],
  writes: readonly PropertyKey[],
): void {
  const { channel, along, offset } = face;
  if (offset !== undefined && !Number.isFinite(offset))
    refuse('keys', 'face.offset', 'a finite number', offset);
  if (channel === along) refuse('keys', 'face.channel', 'a channel other than face.along', channel);
  let keyed = false;
  for (let i = 0; i < stops.length; i++) {
    const { delta } = stops[i] as { delta: Record<string, unknown> };
    if (Object.hasOwn(delta, channel) && delta[channel] !== undefined)
      throw new Error(`blits: keys() stops[${i}] keys ${channel}, which face writes`);
    if (!Object.hasOwn(delta, along) || delta[along] === undefined) continue;
    keyed = true;
    const v = delta[along];
    if (!(Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'number')))
      throw new Error(`blits: keys() face follows ${along}, but stops[${i}] holds no [x, y] there`);
  }
  if (!keyed) throw new Error(`blits: keys() face follows ${along}, which no stop keys`);
  for (const name of [channel, along])
    if (!writes.some((w) => String(w) === name))
      throw new Error(
        `blits: keys() face needs ${name} in the patch's writes; add it there, or call keys again`,
      );
}

/** The track that writes `face.channel`, following `along`, whose stops carried `handles`. */
export function faceTrack<O>(
  face: KeyFace<O>,
  along: Track,
  at: number,
  handles: readonly (KeyHandles | undefined)[],
  channel: Channel<unknown> | undefined,
): Track {
  const path = pathOf(
    along.all.map((pt) => pt.value),
    handles,
    along.path?.pace,
    along.path?.ease,
    true,
  ) as KeyPath;
  const by = along.lerp ?? along.standaloneLerp;
  const eased = (u: number) => along.all.map((pt) => pt.ease?.(u) ?? u);
  return {
    channel: face.channel,
    all: along.all,
    tail: along.tail,
    ats: along.ats,
    tailAts: null,
    delay: along.delay,
    lerp: undefined,
    lerpCall: undefined,
    standaloneLerp: channel?.lerp as Track['standaloneLerp'],
    standaloneCall: channel === undefined ? undefined : channelLerpCall(channel),
    // A path keeps it off lanes and the GPU, which read stops: only `faceAt` knows its value.
    path,
    numbers: null,
    face: {
      along,
      at,
      path,
      starts: eased(0),
      ends: eased(1),
      authoredSpan: authoredPathSpan(along),
      pathStart: path.ease?.(0) ?? 0,
      pathEnd: path.ease?.(1) ?? 1,
      turn: (channel === undefined ? undefined : numericOf(channel)?.turn) ?? 360,
      offset: face.offset ?? 0,
      movesX: by === undefined || !lerpIsDiscrete(by, 0),
      movesY: by === undefined || !lerpIsDiscrete(by, 1),
    },
  };
}

const way = [0, 0];

/**
 * The angle a face track writes at `phase`, its own delay already applied: `base` is where the track
 * it follows leaves from, and `lerp` and `into` the mix's lerp for that track, as a read takes them.
 */
export function faceAt(
  face: Face,
  phase: number,
  base: unknown,
  leaving: KeyLeaving | undefined,
  lerp: Lerp | undefined,
  into: LerpInto | undefined,
): number {
  const { along } = face;
  const by = along.path === null ? (along.lerp ?? lerp ?? along.standaloneCall) : undefined;
  const path = pathOn(along, base, leaving, face.at);
  const d = directionAt(face, phase, base, path, by, by === undefined ? undefined : into);
  const angle = still(d)
    ? 0
    : (Math.atan2(d[1] as number, d[0] as number) * face.turn) / (2 * Math.PI);
  return angle + face.offset;
}

/**
 * Which way the track a face follows heads at `phase`, on the segment its value is on there: see
 * `KeyFace` where it stands still. Leaving a base, it heads as the stops alone would have it.
 */
function directionAt(
  face: Face,
  phase: number,
  base: unknown,
  path: KeyPath | null,
  by: Lerp | undefined,
  into: LerpInto | undefined,
): number[] {
  const { along, starts, ends } = face;
  const found = place(along, path, phase, base);
  if (found === NOTHING || seg.k === 0) return firstWay(face, by, into);
  let k = seg.k;
  let eased = seg.eased;
  const span = path?.pace === 'path' ? seg.len : undefined;
  // Held at a stop, it keeps the way it came in, from as far along as its easing had brought it.
  if (found === AT && span !== undefined && path !== null) {
    spotAt(path, face.pathEnd);
    k = spot.k;
    eased = spot.f;
  }
  k += authored(along, base);
  if (k < 1) return firstWay(face, by, into);
  if (found === AT && span === undefined) eased = ends[k] as number;
  if (travels(face, k, span) && !still(heading(face, k, eased, true, by, into))) return way;
  for (let j = k - 1; j >= 1; j--)
    if (
      travels(face, j, span) &&
      !still(heading(face, j, span === undefined ? (ends[j] as number) : 1, true, by, into))
    )
      return way;
  if (travels(face, k, span) && !still(heading(face, k, eased, false, by, into))) return way;
  return nextWay(face, k + 1, span === undefined ? (starts[k + 1] as number) : 0, by, into, span);
}

/** The first way the track heads, before it has moved. */
function firstWay(face: Face, by: Lerp | undefined, into: LerpInto | undefined): number[] {
  const { path, starts, authoredSpan: span } = face;
  if (span === undefined) return nextWay(face, 1, starts[1] as number, by, into, span);
  spotAt(path, face.pathStart);
  const { k, f } = spot;
  // Starting on a stop, it leaves along the segment after.
  return f >= 1 && k < face.along.all.length - 1
    ? nextWay(face, k + 1, 0, by, into, span)
    : nextWay(face, k, f, by, into, span);
}

/** The first way the track heads from `eased` of the way along segment `k` on: all zero where it never moves. */
function nextWay(
  face: Face,
  k: number,
  eased: number,
  by: Lerp | undefined,
  into: LerpInto | undefined,
  span: number | undefined,
): number[] {
  const last = face.along.all.length - 1;
  for (let j = k; j <= last; j++) {
    const from = j === k ? eased : span === undefined ? (face.starts[j] as number) : 0;
    if (travels(face, j, span) && !still(heading(face, j, from, false, by, into))) return way;
  }
  way[0] = 0;
  way[1] = 0;
  return way;
}

/** Whether the subject travels segment `k`, and does not jump it, as it does two stops at one phase. */
function travels(face: Face, k: number, span: number | undefined): boolean {
  const all = face.along.all;
  return span === undefined ? (all[k] as Point).at > (all[k - 1] as Point).at : span > 0;
}

/** Segment `k`'s heading `eased` of the way along, into `way`: arriving there with `back`, else leaving. */
function heading(
  face: Face,
  k: number,
  eased: number,
  back: boolean,
  by: Lerp | undefined,
  into: LerpInto | undefined,
): number[] {
  const all = face.along.all;
  eased = Math.max(0, Math.min(1, eased));
  const a = (all[k - 1] as Point).value as number[];
  const b = (all[k] as Point).value as number[];
  return by === undefined
    ? tangentAt(face.path, k, a, b, eased, back, way)
    : lerpWay(face, a, b, eased, back, by, into);
}

// Three samples this far apart, on the side asked about and inside the lerp's 0..1.
const STEP = 1e-4;
/** What a difference of samples may come to by rounding alone, as a share of what they hold. */
const ROUNDING = 1e-13;
const samples = new Loans<[number[], number[], number[]]>(() => [
  [0, 0],
  [0, 0],
  [0, 0],
]);

/** The heading of a segment its lerp interpolates from `a` to `b`, `u` of the way along, into `way`. */
function lerpWay(
  face: Face,
  a: number[],
  b: number[],
  u: number,
  back: boolean,
  by: Lerp,
  into: LerpInto | undefined,
): number[] {
  const side = back ? (u > 0 ? -1 : 1) : u < 1 ? 1 : -1;
  const edge = side < 0 ? 0 : 1;
  const held = samples.take();
  try {
    if (sampleWay(face, a, b, u, edge, by, into, held)) return way;
    const origin = lerpSample(by, into, a, b, u, held[0]);
    const ox = Array.isArray(origin) ? (origin[0] as number) : undefined;
    const oy = Array.isArray(origin) ? (origin[1] as number) : undefined;
    let stillAt = u;
    for (let i = 1; i <= SAMPLES; i++) {
      let moving = u + ((edge - u) * i) / SAMPLES;
      // At the edge use the last stencil that fits on this side.
      if (i === SAMPLES) moving = edge - side * Math.min(STEP, Math.abs(edge - u) / SAMPLES);
      const here = lerpSample(by, into, a, b, moving, held[0]);
      const across = moved(face, here, ox, oy);
      if (!across && !sampleWay(face, a, b, moving, edge, by, into, held)) {
        stillAt = moving;
        continue;
      }
      const dx = across && face.movesX ? (here[0] as number) - (ox as number) : 0;
      const dy = across && face.movesY ? (here[1] as number) - (oy as number) : 0;
      while (Math.abs(moving - stillAt) > STEP) {
        const mid = stillAt + (moving - stillAt) / 2;
        const found = across
          ? moved(face, lerpSample(by, into, a, b, mid, held[0]), ox, oy)
          : sampleWay(face, a, b, mid, edge, by, into, held);
        if (found) moving = mid;
        else stillAt = mid;
      }
      if (
        !sampleWay(face, a, b, stillAt, edge, by, into, held) &&
        !sampleWay(face, a, b, moving, edge, by, into, held)
      ) {
        way[0] = dx * side;
        way[1] = dy * side;
      }
      break;
    }
    return way;
  } finally {
    samples.give();
  }
}

/** A sampled displacement can cross a ramp shorter than a subdivision. */
function moved(
  face: Face,
  p: unknown,
  x: number | undefined,
  y: number | undefined,
): p is number[] {
  return (
    Array.isArray(p) &&
    x !== undefined &&
    y !== undefined &&
    ((face.movesX && separated(p[0] as number, x)) || (face.movesY && separated(p[1] as number, y)))
  );
}

function separated(a: number, b: number): boolean {
  return Math.abs(a - b) > ROUNDING * Math.max(Math.abs(a), Math.abs(b));
}

function sampleWay(
  face: Face,
  a: number[],
  b: number[],
  u: number,
  edge: number,
  by: Lerp,
  into: LerpInto | undefined,
  [x, y, z]: [number[], number[], number[]],
): boolean {
  const step = Math.sign(edge - u) * Math.min(STEP, Math.abs(edge - u) / 2);
  const p = lerpSample(by, into, a, b, u, x);
  const q = lerpSample(by, into, a, b, u + step, y);
  const r = lerpSample(by, into, a, b, u + 2 * step, z);
  if (!Array.isArray(p) || !Array.isArray(q) || !Array.isArray(r)) {
    way[0] = 0;
    way[1] = 0;
    return false;
  }
  const dx = face.movesX ? change(p, q, r, 0, 0) : 0;
  const dy = face.movesY ? change(p, q, r, 1, 0) : 0;
  const vx = face.movesX ? change(p, q, r, 0, 4) : 0;
  const vy = face.movesY ? change(p, q, r, 1, 4) : 0;
  if (vx * dx < 0 || vy * dy < 0 || (vx === 0 && vy === 0)) {
    way[0] = dx / step;
    way[1] = dy / step;
  } else {
    way[0] = vx / step;
    way[1] = vy / step;
  }
  return !still(way);
}

/** Axis `i`'s change over three samples, the middle one's share taken `weight` times, or 0 where it is only rounding. */
function change(
  p: readonly number[],
  q: readonly number[],
  r: readonly number[],
  i: number,
  weight: number,
): number {
  const x = p[i] as number;
  const y = q[i] as number;
  const z = r[i] as number;
  const d = weight === 0 ? z - x : weight * (y - x) - (z - x);
  return Math.abs(d) <= ROUNDING * Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) ? 0 : d;
}
