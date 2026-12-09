/** A small number of representable steps at these mix times, independent of the clock's origin. */
export function timeRounding(a: number, b: number): number {
  return 4 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b));
}
