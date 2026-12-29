/**
 * A track's paths, in a box 1 wide and 1 tall that stands for the whole run. Each sample goes where
 * it was taken, `at[k]` ms of a run `length` ms long, never at its index: samples snapped to the
 * frames a mix played land unevenly, and spaced evenly a ramp draws as a wobbling staircase. The
 * playground's score and the site's explainer timeline both draw from here.
 */

const xOf = (at: readonly number[], length: number, k: number) =>
  length > 0 ? (at[k] ?? 0) / length : 0;

/** Gradient stops for `colors`, retaining both sides of every captured change. */
export function stops(
  colors: readonly string[],
  at: readonly number[],
  length: number,
): { at: number; color: string; opacity: number }[] {
  const n = colors.length;
  const out = [];
  for (let k = 0; k < n; k++) {
    const color = colors[k] as string;
    if (k > 0 && k + 1 < n && colors[k - 1] === color && colors[k + 1] === color)
      continue;
    const offset = xOf(at, length, k);
    if (color !== 'transparent') {
      out.push({ at: offset, color, opacity: 1 });
      continue;
    }
    const before = colors[k - 1];
    const after = colors[k + 1];
    // A clear sample borrows its written neighbor's hue so only opacity changes.
    if (before && before !== 'transparent') out.push({ at: offset, color: before, opacity: 0 });
    if (after && after !== 'transparent' && after !== before)
      out.push({ at: offset, color: after, opacity: 0 });
  }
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
  // Halve the endpoints before subtracting when subtracting them would overflow.
  const factor = Number.isFinite(hi - lo) ? 1 : 0.5;
  const bottom = lo * factor;
  const span = hi * factor - bottom;
  return values.map((v) =>
    !Number.isFinite(v) ? Number.NaN : hi > lo ? (v * factor - bottom) / span : 0.5,
  );
}

/** A curve through 0..1 values, kept `inset` from the box's top and bottom, broken where one is NaN. */
export function curve(
  values: readonly number[],
  at: readonly number[],
  length: number,
  inset = 0.1,
): string {
  return path(values, at, length, inset, false);
}

/** The area under a weight curve, `inset` as `curve` takes it, filled to the box's foot. */
export function area(
  weights: readonly number[],
  at: readonly number[],
  length: number,
  inset = 0,
): string {
  return path(weights, at, length, inset, true);
}

/** Draw finite runs independently, closing each fill to its own baseline. */
function path(
  values: readonly number[],
  at: readonly number[],
  length: number,
  inset: number,
  filled: boolean,
): string {
  const y = (v: number) => 1 - Math.min(1, Math.max(0, v)) * (1 - 2 * inset) - inset;
  const out: string[] = [];
  let first: string | undefined;
  let last = '';
  let count = 0;
  let point = '';
  const close = () => {
    if (first === undefined) return;
    if (filled) out.push(`L${last},1 L${first},1 Z`);
    // A round-capped, zero-length line marks an isolated measurement.
    else if (count === 1) out.push(`L${point}`);
    first = undefined;
    count = 0;
  };
  for (const [index, value] of values.entries()) {
    if (!Number.isFinite(value)) {
      close();
      continue;
    }
    last = xOf(at, length, index).toFixed(5);
    point = `${last},${y(value).toFixed(3)}`;
    out.push(`${first === undefined ? 'M' : 'L'}${point}`);
    first ??= last;
    count++;
  }
  close();
  return out.join(' ');
}
