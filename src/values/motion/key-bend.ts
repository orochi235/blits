import { type LerpInto, lerpNumber } from '../../engine/fold/channels.js';
import { type KeyPath, pathFrom, pathStart } from './key-path.js';
import { stopAt } from './key-segment.js';
import type { Track } from './patch.js';

export type Lerp = (a: never, b: never, u: number) => unknown;
type Derivative = number | number[] | null;

/** What each track leaving a `from: 'current'` base works out once, by its index, kept while that base holds. */
export interface KeyLeaving {
  /** How it leaves the base, per unit of its easing. */
  starts: (Derivative | undefined)[];
  /** The path it travels from the base, or null where the base is no point of it. */
  paths: (KeyPath | null | undefined)[];
}

// Three forward samples remove the first-order error without reading outside the lerp's domain.
const STEP = 1e-4;
const derivative = (start: number, first: number, second: number) =>
  (4 * (first - start) - (second - start)) / (2 * STEP);

function startDerivative(
  by: Lerp | undefined,
  into: LerpInto | undefined,
  a: unknown,
  b: unknown,
): Derivative {
  if (by === (lerpNumber as Lerp)) return (b as number) - (a as number);
  if (by === undefined && into === undefined) {
    if (typeof a === 'number' && typeof b === 'number') return b - a;
    if (Array.isArray(a) && Array.isArray(b))
      return a.map((x, i) => (typeof x === 'number' && typeof b[i] === 'number' ? b[i] - x : 0));
    return null;
  }
  const at =
    into !== undefined
      ? (u: number) => into(undefined, a, b, u)
      : (u: number) => (by as Lerp)(a as never, b as never, u);
  const start = at(0);
  const first = at(STEP);
  const second = at(2 * STEP);
  if (typeof start === 'number' && typeof first === 'number' && typeof second === 'number')
    return derivative(start, first, second);
  if (Array.isArray(start) && Array.isArray(first) && Array.isArray(second))
    return start.map((x, i) =>
      typeof x === 'number' && typeof first[i] === 'number' && typeof second[i] === 'number'
        ? derivative(x, first[i], second[i])
        : Number.NaN,
    );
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
): Derivative {
  const had = leaving?.starts[index];
  if (had !== undefined) return had;
  const made =
    path === null
      ? startDerivative(by, into, a, b)
      : pathStart(path, (k) => stopAt(track, base, k) as readonly number[]);
  if (leaving !== undefined) leaving.starts[index] = made;
  return made;
}

/** Corrects the segment's starting derivative while leaving its final value and derivative alone. */
export function bendKey(
  value: unknown,
  slope: unknown,
  derivative: Derivative,
  easeSlope: number,
  ms: number,
  u: number,
  reuse: boolean,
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
      typeof v === 'number' && typeof s === 'number' && d !== undefined && Number.isFinite(d)
        ? v + bend(s, d)
        : v;
  }
  return out;
}
