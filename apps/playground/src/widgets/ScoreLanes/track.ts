/**
 * A track's paths, in a box 1 wide and 1 tall that stands for the whole run. Each sample goes where
 * it was taken, `at[k]` ms of a run `length` ms long, never at its index: samples snapped to the
 * frames a mix played land unevenly, and spaced evenly a ramp draws as a wobbling staircase. The
 * playground's score and the site's explainer timeline both draw from here.
 */

const xOf = (at: readonly number[], length: number, k: number) =>
  length > 0 ? (at[k] ?? 0) / length : 0;

/** Gradient stops for `colors`, every few samples, each where its sample was taken. */
export function stops(
  colors: readonly string[],
  at: readonly number[],
  length: number,
): { at: number; color: string }[] {
  const n = colors.length;
  const every = Math.max(1, Math.floor(n / 60));
  const out = [];
  for (let k = 0; k < n; k += every)
    out.push({ at: xOf(at, length, k), color: colors[k] as string });
  if (n > 0 && (n - 1) % every !== 0)
    out.push({ at: xOf(at, length, n - 1), color: colors[n - 1] as string });
  return out;
}

/** The finite range, or an empty range where every value is missing. */
export function extrema(values: readonly number[]): [number, number] {
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    if (!Number.isFinite(value)) continue;
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  return [low, high];
}

/** `values` stretched to fill 0..1 from their lowest to their highest; a gap (NaN) stays one. */
export function spread(values: readonly number[]): number[] {
  const [lo, hi] = extrema(values);
  return values.map((v) =>
    !Number.isFinite(v) ? Number.NaN : hi > lo ? (v - lo) / (hi - lo) : 0.5,
  );
}

/** A curve through 0..1 values, kept `inset` from the box's top and bottom, broken where one is NaN. */
export function curve(
  values: readonly number[],
  at: readonly number[],
  length: number,
  inset = 0.1,
): string {
  const y = (v: number) => 1 - Math.min(1, Math.max(0, v)) * (1 - 2 * inset) - inset;
  const out: string[] = [];
  let gap = true;
  for (const [k, v] of values.entries()) {
    if (!Number.isFinite(v)) {
      gap = true;
      continue;
    }
    out.push(`${gap ? 'M' : 'L'}${xOf(at, length, k).toFixed(5)},${y(v).toFixed(3)}`);
    gap = false;
  }
  return out.join(' ');
}

/** The area under a weight curve, `inset` as `curve` takes it, filled to the box's foot. */
export function area(
  weights: readonly number[],
  at: readonly number[],
  length: number,
  inset = 0,
): string {
  const n = weights.length;
  if (n === 0) return '';
  const first = xOf(at, length, 0).toFixed(5);
  const last = xOf(at, length, n - 1).toFixed(5);
  return `${curve(weights, at, length, inset)} L${last},1 L${first},1 Z`;
}
