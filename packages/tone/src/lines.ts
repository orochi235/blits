/** The longest piece, audio ms, a curve is written as before its fit is checked at all. */
const MOST = 40;
/** How far, as a share of the curve's own size, a line may stand off it. */
const CLOSE = 1e-4;

/**
 * Below this, ms, a piece is split only while splitting brings its line closer: at a jump, or on a
 * function that never fits, it does not.
 */
const FINE = 0.005;
/** The most of the misfit two splits before that a smooth curve's piece keeps. */
const SHRINKS = 0.75;

/** The widest gap the probes below leave, as a share of a piece. */
const GAP = 0.25;
// Include non-dyadic probes so repeating waves cannot hide at the quarter points.
const PROBES = [0.173, 0.25, 0.5, 0.691, 0.75] as const;

/**
 * Writes `f` from audio ms `a0` to `a1` as straight lines, through `put(value, at)` for each point
 * strictly between, splitting in half wherever a line stands further off `f` at its interior probes than
 * `CLOSE` of its sampled range. No line is kept over a stretch of `f` read further apart than `grid`,
 * so an excursion at least that wide is not passed over. `f(a0)` is `v0` and `f(a1)` is `v1`; neither end is put.
 */
export function lines(
  f: (a: number) => number,
  a0: number,
  v0: number,
  a1: number,
  v1: number,
  grid: number,
  put: (value: number, at: number) => void,
): void {
  let low = Math.min(v0, v1);
  let high = Math.max(v0, v1);
  const range = (a: number): void => {
    const v = f(a);
    low = Math.min(low, v);
    high = Math.max(high, v);
  };
  for (const u of PROBES) range(a0 + (a1 - a0) * u);
  // How many steps of `grid` a stretch is read in, or 1 where the probes already read it as closely.
  const stepsIn = (h: number): number => (h * GAP > grid ? Math.ceil(h / grid) : 1);
  const steps = stepsIn(a1 - a0);
  for (let k = 1; k < steps; k++) range(a0 + ((a1 - a0) * k) / steps);
  const tol = Math.max(CLOSE * (high - low), 16 * Number.EPSILON * Math.max(-low, high));
  if (!Number.isFinite(tol)) return;
  /** Whether the line over a piece holds at reads `grid` apart, where the probes are wider. */
  const holds = (a: number, va: number, h: number, vb: number): boolean => {
    const n = stepsIn(h);
    for (let k = 1; k < n; k++)
      if (Math.abs(f(a + (h * k) / n) - (va + ((vb - va) * k) / n)) > tol) return false;
    return true;
  };
  // `above` and `above2` are how far off the pieces this one was split from stood, one and two up:
  // about an inflection a half can stand as far off as the whole did, but not a quarter.
  const split = (
    a: number,
    va: number,
    b: number,
    vb: number,
    above: number,
    above2: number,
  ): void => {
    const h = b - a;
    const mid = a + h / 2;
    if (!(a < mid && mid < b)) return;
    let off = 0;
    let vm = va;
    for (const u of PROBES) {
      const v = f(a + h * u);
      if (!Number.isFinite(v)) return;
      if (u === 0.5) vm = v;
      off = Math.max(off, Math.abs(v - (va + (vb - va) * u)));
    }
    if (h <= MOST && off <= tol && holds(a, va, h, vb)) return;
    if (h <= FINE && off > SHRINKS * above2) return;
    split(a, va, mid, vm, off, above);
    put(vm, mid);
    split(mid, vm, b, vb, off, above);
  };
  split(a0, v0, a1, v1, Infinity, Infinity);
}
