export interface Series {
  /** Unique among the series one plot draws. */
  id: string;
  /** What the line is called, shown on hover; the `id` where it is left out. */
  label?: string;
  hue: number;
  /** Overrides the color a hue gives. */
  color?: string;
  values: readonly number[];
  thick?: boolean;
}

/**
 * A y-axis for the series: its ends in units of `unit`, which each value is divided by before it is
 * placed. `unit` is 1 unless a value is so large that the span or its padding could overflow.
 */
export function rangeOf(
  series: readonly Series[],
  window?: { times: readonly number[]; span: readonly [number, number] },
): { range: [number, number]; unit: number } {
  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  const include = (v: number) => {
    if (Number.isFinite(v)) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  };
  for (const { values } of series) {
    if (window === undefined) {
      for (const v of values) include(v);
    } else {
      visibleValues(window.times, values, window.span, include);
    }
  }
  if (!Number.isFinite(lo)) return { range: [-0.5, 0.5], unit: 1 };
  const unit = Math.max(-lo, hi) > VALUE_LIMIT ? HUGE_UNIT : 1;
  lo /= unit;
  hi /= unit;
  // Padded by at least a part in a million of the values, so it stays wider than a value's rounding.
  const pad = Math.max(
    (hi - lo) * 0.05,
    Math.max(Math.abs(lo), Math.abs(hi)) * 1e-6,
    hi - lo < 1e-9 ? 0.5 : 0,
  );
  return { range: [lo - pad, hi + pad], unit };
}

/** Values drawn in the window, including the intersections where a segment crosses an edge. */
function visibleValues(
  times: readonly number[],
  values: readonly number[],
  span: readonly [number, number],
  include: (value: number) => void,
): void {
  const [lo, hi] = span;
  let previousTime = Number.NaN;
  let previousValue = Number.NaN;
  for (const [i, t] of times.entries()) {
    const v = values[i] ?? Number.NaN;
    if (Number.isFinite(t) && Number.isFinite(v)) {
      if (t >= lo && t <= hi) include(v);
      if (Number.isFinite(previousTime) && Number.isFinite(previousValue)) {
        for (const edge of span) {
          if (edge <= Math.min(previousTime, t) || edge >= Math.max(previousTime, t)) continue;
          const progress = (edge - previousTime) / (t - previousTime);
          include((1 - progress) * previousValue + progress * v);
        }
      }
    }
    previousTime = t;
    previousValue = v;
  }
}

const VALUE_LIMIT = 1e300;
const HUGE_EXPONENT = 10;
const HUGE_UNIT = 10 ** HUGE_EXPONENT;

/** The label of a tick at `value` on an axis in units of `HUGE_UNIT`; the value itself can overflow. */
export function hugeTick(value: number): string {
  const [digits, exponent] = value.toExponential(9).split('e');
  return value === 0 ? '0' : `${Number(digits)}e${Number(exponent) + HUGE_EXPONENT}`;
}

/**
 * The time span a plot shows, in ms: `span` where it is given and not empty, else the samples', at
 * least a second wide.
 */
export function timeSpan(
  times: readonly number[],
  span?: readonly [number, number],
): [number, number] {
  if (span?.every(Number.isFinite) && span[1] > span[0]) return [span[0], span[1]];
  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  for (const t of times) {
    if (!Number.isFinite(t)) continue;
    lo = Math.min(lo, t);
    hi = Math.max(hi, t);
  }
  return Number.isFinite(lo) ? [lo, Math.max(hi, lo + 1000)] : [0, 1000];
}

/**
 * Whether a plot of `span` shows time `t`, its ends included. A marker outside it is left out: pinned
 * to an edge, it reads as a time it is not at.
 */
export const inSpan = (t: number, [lo, hi]: readonly [number, number]): boolean =>
  t >= lo && t <= hi;

/** Widens [lo, hi] so `px` pixels of a `size`-pixel axis lie beyond each end. */
export function insetRange([lo, hi]: [number, number], px: number, size: number): [number, number] {
  const pad = ((hi - lo) * px) / Math.max(1, size - 2 * px);
  return [lo - pad, hi + pad];
}

export function pathOf(
  times: readonly number[],
  values: readonly number[],
  x: (t: number) => number,
  y: (v: number) => number,
): string {
  let d = '';
  // Points in the current stroke; one alone gets a zero-length segment, which a round cap draws as a dot.
  let run = 0;
  const lift = () => {
    if (run === 1) d += 'h0';
    run = 0;
  };
  times.forEach((t, i) => {
    const v = values[i];
    if (!Number.isFinite(t) || v === undefined || !Number.isFinite(v)) {
      lift();
      return;
    }
    d += `${run > 0 ? 'L' : 'M'}${Math.round(x(t) * 100) / 100} ${Math.round(y(v) * 100) / 100}`;
    run++;
  });
  lift();
  return d;
}
