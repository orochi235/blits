import { refuse } from '../refuse.js';
import type { Ease } from '../types.js';
import { curve, fillRuns } from './motion/easing/easing.js';

/**
 * A value at a place on a ramp's line.
 *
 * @category patch
 */
export interface RampStop<T> {
  /** Where it sits, in the ramp's own units. Left out, {@link placeStops} gives it one. */
  readonly at?: number;
  readonly value: T;
  /** Shapes the way into this stop from the one before, as {@link Keyframe.ease} does. */
  readonly ease?: Ease;
}

/**
 * Values placed along a line, as plain data. {@link sampler} reads one.
 *
 * @category patch
 */
export interface Ramp<T> {
  readonly stops: readonly RampStop<T>[];
}

/**
 * The value `u` of the way from `a` to `b`. An easing may take `u` below 0 or above 1.
 *
 * @category patch
 */
export type RampLerp<T> = (a: T, b: T, u: number) => T;

/**
 * Copies of the stops, each with a place, in order of place. A stop with none is placed as CSS
 * places a color stop: the first at 0, the last at 1, and a run spread evenly between the stops
 * either side of it. They are then sorted, stably. Unlike CSS, no place is moved up to the one
 * listed before it, so a stop placed outside 0..1 can sort past an end stop that was given none.
 *
 * Throws on no stops, a place that is `NaN` or not a number, or a stop with no place between
 * `-Infinity` and `Infinity`.
 *
 * @category patch
 */
export function placeStops<T>(
  stops: readonly RampStop<T>[],
): (RampStop<T> & { readonly at: number })[] {
  const n = stops.length;
  if (n === 0) refuse('ramp', 'stops', 'one or more', 'no stops');
  const captured = stops.map(({ at, value, ease, ...fields }) => ({ at, value, ease, fields }));
  const ats = captured.map(({ at }, i) => {
    if (at === undefined) return Number.NaN;
    if (typeof at !== 'number' || Number.isNaN(at))
      refuse('ramp', `stops[${i}].at`, 'a number', at);
    return at;
  });
  if (Number.isNaN(ats[0])) ats[0] = 0;
  if (Number.isNaN(ats[n - 1])) ats[n - 1] = 1;
  fillRuns(ats, (a, b, k, of, from) => {
    if (Number.isNaN(a + b))
      refuse('ramp', `stops[${from}].at`, 'given between -Infinity and Infinity', undefined);
    if (a === b) return a;
    if (!Number.isFinite(a) || !Number.isFinite(b)) return Number.isFinite(a) ? b : a;
    return spreadPlace(a, b, k, of);
  });
  return captured
    .map(({ fields, value, ease }, i) => ({
      ...fields,
      at: ats[i] as number,
      value,
      ...(ease === undefined ? {} : { ease }),
    }))
    .sort((x, y) => x.at - y.at);
}

/** A finite double as an integer count of the smallest subnormal. */
function units(bits: DataView, value: number): bigint {
  bits.setFloat64(0, value);
  const raw = bits.getBigUint64(0);
  const exponent = Number((raw >> 52n) & 0x7ffn);
  const fraction = raw & ((1n << 52n) - 1n);
  const magnitude = exponent === 0 ? fraction : ((1n << 52n) | fraction) << BigInt(exponent - 1);
  return value < 0 ? -magnitude : magnitude;
}

/** Round the exact weighted place once, to the nearest double with ties to even. */
function spreadPlace(a: number, b: number, k: number, of: number): number {
  const bits = new DataView(new ArrayBuffer(8));
  const signed = units(bits, a) * BigInt(of - k) + units(bits, b) * BigInt(k);
  const numerator = signed < 0n ? -signed : signed;
  const count = BigInt(of);
  const whole = numerator / count;
  const shift = Math.max(0, whole.toString(2).length - 53);
  const divisor = count << BigInt(shift);
  let significand = numerator / divisor;
  const twiceRemainder = 2n * (numerator % divisor);
  if (twiceRemainder > divisor || (twiceRemainder === divisor && significand % 2n !== 0n))
    significand++;
  const magnitude = Number(significand) * 2 ** (shift - 1074);
  return signed < 0n ? -magnitude : magnitude;
}

/**
 * A reader of a ramp: the value at a place, blended by `lerp` between the stops either side of it,
 * and held at the first and last values past the ends. The stops are placed, as by
 * {@link placeStops}, and their easings resolved here, once.
 *
 * Where stops share a place, the last of them wins at exactly that place, as in CSS gradients;
 * {@link keys} answers the first. Across a span with an infinite end, the lower stop's value holds.
 * A `NaN` place reads as the first stop. At a stop's place, whatever eases the way on from it, and
 * past the ends, the answer is that stop's own value, not a copy.
 *
 * @category patch
 */
export function sampler<T>(ramp: Ramp<T>, lerp: RampLerp<T>): (at: number) => T {
  const stops = placeStops(ramp.stops);
  const curves = stops.map((stop) => (stop.ease === undefined ? undefined : curve(stop.ease)));
  const first = stops[0] as (typeof stops)[number];
  return (at) => {
    // How many stops are at or below `at`; none for NaN.
    let lo = 0;
    let hi = stops.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((stops[mid] as typeof first).at <= at) lo = mid + 1;
      else hi = mid;
    }
    if (lo === 0) return first.value;
    const a = stops[lo - 1] as typeof first;
    const b = stops[lo];
    // An easing need not start at 0, so a stop's own place is not left to it.
    if (b === undefined || at === a.at) return a.value;
    if (a.at === -Infinity || b.at === Infinity) return a.value;
    const width = b.at - a.at;
    // Two finite places can be farther apart than a number holds; their halves are not.
    const u = Number.isFinite(width)
      ? (at - a.at) / width
      : (at / 2 - a.at / 2) / (b.at / 2 - a.at / 2);
    const ease = curves[lo];
    return lerp(a.value, b.value, ease ? ease(u) : u);
  };
}
