/** A small number of representable steps at these mix times, independent of the clock's origin. */
export function timeRounding(a: number, b: number): number {
  return 4 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b));
}

/** The error for a trace that would read more than `most` times off the mix's own steps. */
export function overLimit(most: number): RangeError {
  return new RangeError(
    `blits: a trace reads at most ${most} times; the mix's grid and recorded calls give more here`,
  );
}
