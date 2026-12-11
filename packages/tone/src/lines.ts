/** The longest piece, audio ms, a curve is written as before its fit is checked at all. */
const MOST = 40;
/** How far, as a share of the curve's own size, a line may stand off it. */
const CLOSE = 1e-4;

// Include non-dyadic probes so repeating waves cannot hide at the quarter points.
const PROBES = [0.173, 0.25, 0.5, 0.691, 0.75] as const;
const MIN_STEP = 0.005;

/**
 * Writes `f` from audio ms `a0` to `a1` as straight lines, through `put(value, at)` for each point
 * strictly between, splitting in half wherever a line stands further off `f` at its interior probes than
 * `CLOSE` of its sampled range. `f(a0)` is `v0` and `f(a1)` is `v1`; neither end is put.
 */
export function lines(
  f: (a: number) => number,
  a0: number,
  v0: number,
  a1: number,
  v1: number,
  put: (value: number, at: number) => void,
): void {
  let low = Math.min(v0, v1);
  let high = Math.max(v0, v1);
  for (const u of PROBES) {
    const v = f(a0 + (a1 - a0) * u);
    low = Math.min(low, v);
    high = Math.max(high, v);
  }
  const tol = Math.max(CLOSE * (high - low), 16 * Number.EPSILON * Math.max(-low, high));
  if (!Number.isFinite(tol)) return;
  const split = (a: number, va: number, b: number, vb: number): void => {
    const h = b - a;
    const mid = a + h / 2;
    if (h <= MIN_STEP || !(a < mid && mid < b)) return;
    const q = PROBES.map((k) => f(a + h * k));
    if (q.some((v) => !Number.isFinite(v))) return;
    if (
      h <= MOST &&
      q.every((v, i) => Math.abs(v - (va + (vb - va) * (PROBES[i] as number))) <= tol)
    )
      return;
    const vm = q[2] as number;
    split(a, va, mid, vm);
    put(vm, mid);
    split(mid, vm, b, vb);
  };
  split(a0, v0, a1, v1);
}
