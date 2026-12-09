/** The value `axes` numbers from `at` hold, or undefined where one is NaN, standing for none. */
export function valueAt(
  data: Float64Array,
  at: number,
  axes: number,
  array = false,
): number | number[] | undefined {
  if (axes === 0) return array ? [] : undefined;
  if (axes === 1) {
    const v = data[at] as number;
    return Number.isNaN(v) ? undefined : array ? [v] : v;
  }
  const v = Array.from(data.subarray(at, at + axes));
  return v.some(Number.isNaN) ? undefined : v;
}
