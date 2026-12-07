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

export function rangeOf(series: readonly Series[]): [number, number] {
  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  for (const s of series)
    for (const v of s.values)
      if (Number.isFinite(v)) {
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
  if (!Number.isFinite(lo)) return [-0.5, 0.5];
  // Bounded so the span and its padding stay finite; padded by at least a part in a million of the
  // values, so it stays wider than a value's rounding.
  lo = Math.min(Math.max(lo, -VALUE_LIMIT), VALUE_LIMIT);
  hi = Math.min(Math.max(hi, -VALUE_LIMIT), VALUE_LIMIT);
  const pad = Math.max(
    (hi - lo) * 0.05,
    Math.max(Math.abs(lo), Math.abs(hi)) * 1e-6,
    hi - lo < 1e-9 ? 0.5 : 0,
  );
  return [lo - pad, hi + pad];
}

const VALUE_LIMIT = 1e300;

/**
 * The time span a plot shows, in ms: `span` where it is given and not empty, else the samples', at
 * least a second wide.
 */
export function timeSpan(
  times: readonly number[],
  span?: readonly [number, number],
): [number, number] {
  if (span !== undefined && span[1] > span[0]) return [span[0], span[1]];
  const lo = span?.[0] ?? times[0] ?? 0;
  const hi = span === undefined ? (times[times.length - 1] ?? lo) : lo;
  return [lo, Math.max(hi, lo + 1000)];
}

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
    if (v === undefined || !Number.isFinite(v)) {
      lift();
      return;
    }
    d += `${run > 0 ? 'L' : 'M'}${Math.round(x(t) * 100) / 100} ${Math.round(y(v) * 100) / 100}`;
    run++;
  });
  lift();
  return d;
}
