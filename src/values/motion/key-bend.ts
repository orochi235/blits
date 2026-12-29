import { type LerpInto, lerpIsDiscrete, lerpNumber } from '../../engine/fold/channels.js';
import { type KeyPath, pathFrom, pathStart } from './key-path.js';
import { lerpSample } from './key-sample.js';
import { stopAt } from './key-segment.js';
import type { Track } from './patch.js';

export type Lerp = (a: never, b: never, u: number) => unknown;
type Derivative = number | number[] | null;

/** A departure that had yet to happen when the retarget captured its base. */
export interface DelayedSlope {
  readonly at: number;
  readonly elapsed: number;
  readonly speed: number | (number | undefined)[];
}

/** What each track leaving a `from: 'current'` base works out once, by its index, kept while that base holds. */
export interface KeyLeaving {
  /** How it leaves the base, per unit of its easing. */
  starts: (Derivative | undefined)[];
  /** The path it travels from the base, or null where the base is no point of it. */
  paths: (KeyPath | null | undefined)[];
  delayed?: (slope: DelayedSlope, index: number) => DelayedSlope['speed'] | undefined;
}

// Three one-sided samples remove first-order error from the departure slope.
const STEP = 1e-4;
const derivative = (start: number, first: number, second: number) =>
  (4 * (first - start) - (second - start)) / (2 * STEP);

function startDerivative(
  by: Lerp | undefined,
  into: LerpInto | undefined,
  a: unknown,
  b: unknown,
  easeSlope: number,
): Derivative {
  if (by === (lerpNumber as Lerp)) return (b as number) - (a as number);
  if (by === undefined && into === undefined) {
    if (typeof a === 'number' && typeof b === 'number') return b - a;
    if (Array.isArray(a) && Array.isArray(b))
      return a.map((x, i) => (typeof x === 'number' && typeof b[i] === 'number' ? b[i] - x : 0));
    return null;
  }
  const at = (u: number) => lerpSample(by, into, a, b, u);
  const start = at(0);
  const near = at(STEP / 1000);
  const first = at(STEP);
  const second = at(2 * STEP);
  const diving = easeSlope < 0;
  const belowNear = diving ? at(-STEP / 1000) : undefined;
  const belowFirst = diving ? at(-STEP) : undefined;
  const belowSecond = diving ? at(-2 * STEP) : undefined;
  const phases = [0, STEP / 1000, STEP, 2 * STEP, 0.25, 0.5, 0.75, 1];
  const values = [start, near, first, second, at(0.25), at(0.5), at(0.75), at(1)];
  const axis = (v: unknown, i: number): unknown => (Array.isArray(v) ? v[i] : v);
  function steps(axisIndex: number, from: unknown, to: unknown, lo: number, hi: number): boolean {
    for (;;) {
      const mid = lo + (hi - lo) / 2;
      if (mid === lo || mid === hi) return true;
      const value = axis(at(mid), axisIndex);
      if (value === from) lo = mid;
      else if (value === to) hi = mid;
      else return false;
    }
  }
  const slope = (i: number) => {
    if (by !== undefined && lerpIsDiscrete(by, i)) return Number.NaN;
    const x = axis(start, i);
    const n = axis(near, i);
    const y = axis(first, i);
    const z = axis(second, i);
    if (
      typeof x !== 'number' ||
      typeof n !== 'number' ||
      typeof y !== 'number' ||
      typeof z !== 'number'
    )
      return Number.NaN;
    // A displacement at the nearer sample should shrink with the sampling distance.
    const noise = Number.EPSILON * 8 * Math.max(Math.abs(x), Math.abs(n), Math.abs(y));
    if (Math.abs(n - x) > 0.0012 * Math.abs(y - x) + noise) return Number.NaN;
    const from = axis(a, i);
    const to = axis(b, i);
    if (
      from !== to &&
      values.every((v) => {
        const part = axis(v, i);
        return part === from || part === to;
      })
    ) {
      const hit = values.findIndex((v) => axis(v, i) === to);
      if (
        hit === 0 ||
        (hit > 0 && steps(i, from, to, phases[hit - 1] as number, phases[hit] as number))
      )
        return Number.NaN;
    }
    if (!diving) return derivative(x, y, z);
    const bn = axis(belowNear, i);
    const bf = axis(belowFirst, i);
    const bz = axis(belowSecond, i);
    if (typeof bn !== 'number' || typeof bf !== 'number' || typeof bz !== 'number')
      return Number.NaN;
    const belowNoise = Number.EPSILON * 8 * Math.max(Math.abs(x), Math.abs(bn), Math.abs(bf));
    if (Math.abs(bn - x) > 0.0012 * Math.abs(bf - x) + belowNoise) return Number.NaN;
    return -derivative(x, bf, bz);
  };
  if (typeof start === 'number') return slope(0);
  if (Array.isArray(start)) return start.map((_, i) => slope(i));
  return null;
}

/** The path a track with one travels: its own, or from `base` where there is one. */
export function pathOn(
  track: Track,
  base: unknown,
  leaving: KeyLeaving | undefined,
  index: number,
): KeyPath | null {
  const path = track.path;
  if (path === null || base === undefined) return path;
  const had = leaving?.paths[index];
  if (had !== undefined) return had;
  const values = track.all.map((pt) => pt.value);
  const made = pathFrom(path, base, values, values.length - track.tail.length);
  if (leaving !== undefined) leaving.paths[index] = made;
  return made;
}

/** How a track leaves its base: along `path` where it has one, else as its lerp does from `a` to `b`. */
export function derivativeAt(
  leaving: KeyLeaving | undefined,
  index: number,
  track: Track,
  base: unknown,
  path: KeyPath | null,
  by: Lerp | undefined,
  into: LerpInto | undefined,
  a: unknown,
  b: unknown,
  easeSlope: number,
): Derivative {
  const had = leaving?.starts[index];
  if (had !== undefined) return had;
  const made =
    path === null
      ? startDerivative(by, into, a, b, easeSlope)
      : pathStart(path, (k) => stopAt(track, base, k) as readonly number[]);
  if (leaving !== undefined) leaving.starts[index] = made;
  return made;
}

/**
 * Corrects the segment's starting derivative while leaving its final value and derivative alone.
 * `turns` names the first axis of each rotation among them, which turns from `base` rather than
 * moving off the unit sphere.
 */
export function bendKey(
  value: unknown,
  slope: unknown,
  derivative: Derivative,
  easeSlope: number,
  ms: number,
  u: number,
  reuse: boolean,
  turns: readonly number[],
  base: unknown,
): unknown {
  const envelope = u * (1 - u) * (1 - u);
  const bend = (s: number, d: number) => (s * ms - d * easeSlope) * envelope;
  if (typeof value === 'number' && typeof slope === 'number' && typeof derivative === 'number')
    return Number.isFinite(derivative) ? value + bend(slope, derivative) : value;
  if (!Array.isArray(value) || !Array.isArray(slope) || !Array.isArray(derivative)) return value;
  const out = reuse ? value : new Array<unknown>(value.length);
  for (let i = 0; i < value.length; i++) {
    const v = value[i];
    const s = slope[i];
    const d = derivative[i];
    out[i] =
      typeof v === 'number' &&
      typeof s === 'number' &&
      d !== undefined &&
      Number.isFinite(d) &&
      !turned(turns, i)
        ? v + bend(s, d)
        : v;
  }
  for (const o of turns)
    turnBy(out, o, slope, derivative, easeSlope, ms, envelope, base as number[]);
  return out;
}

function turned(turns: readonly number[], axis: number): boolean {
  for (const o of turns) if (axis >= o && axis < o + 4) return true;
  return false;
}

/**
 * The bend on the rotation at `out[o]`: the rate it lacks, seen from `base`, is a turn about an axis,
 * which composes with the value as a unit quaternion and so leaves it as long as it was.
 */
function turnBy(
  out: unknown[],
  o: number,
  slope: readonly unknown[],
  derivative: readonly number[],
  easeSlope: number,
  ms: number,
  envelope: number,
  base: readonly number[],
): void {
  let known = false;
  for (let i = o; i < o + 4; i++) {
    if (typeof slope[i] === 'number') known = true;
    if (!Number.isFinite(derivative[i]) || typeof out[i] !== 'number') return;
  }
  if (!known) return;
  // An axis that stayed put has no slope of its own, and 0 as part of a turn.
  const rate = (i: number) =>
    ((typeof slope[o + i] === 'number' ? (slope[o + i] as number) : 0) * ms -
      (derivative[o + i] as number) * easeSlope) *
    envelope;
  const vx = rate(0);
  const vy = rate(1);
  const vz = rate(2);
  const vw = rate(3);
  const bx = base[o] as number;
  const by = base[o + 1] as number;
  const bz = base[o + 2] as number;
  const bw = base[o + 3] as number;
  // conj(base) ⊗ rate, whose scalar part is what would leave the sphere.
  const hx = bw * vx - bx * vw - by * vz + bz * vy;
  const hy = bw * vy + bx * vz - by * vw - bz * vx;
  const hz = bw * vz - bx * vy + by * vx - bz * vw;
  const half = Math.sqrt(hx * hx + hy * hy + hz * hz);
  if (half === 0) return;
  const f = Math.sin(half) / half;
  const rx = hx * f;
  const ry = hy * f;
  const rz = hz * f;
  const rw = Math.cos(half);
  const x = out[o] as number;
  const y = out[o + 1] as number;
  const z = out[o + 2] as number;
  const w = out[o + 3] as number;
  out[o] = w * rx + x * rw + y * rz - z * ry;
  out[o + 1] = w * ry - x * rz + y * rw + z * rx;
  out[o + 2] = w * rz + x * ry - y * rx + z * rw;
  out[o + 3] = w * rw - x * rx - y * ry - z * rz;
}
