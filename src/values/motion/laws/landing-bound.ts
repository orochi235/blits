import { peakOf, scaledLength } from './coast.js';
import { BOUND, COAST, DRIFT, EASED, OVER, REFLECT, SPEED, UNDER } from './forms.js';

/** Shaves an exact landing time by a hair, so rounding never sets it after the frame that lands. */
const SOONER = 1 - 1e-9;

/**
 * The fewest ms after a stretch stands `y` from where it heads and moves at `v` (each `n` axes)
 * before `closed` can find it still: exact for a coast, from its energy for a spring, which damping
 * takes out no faster than e^(−4ζω₀t), twice the rate its amplitude falls at; 0 for a bounded
 * glide, Infinity where it never lands.
 */
export function landsAfter(
  law: ArrayLike<number>,
  n: number,
  y: ArrayLike<number>,
  v: ArrayLike<number>,
): number {
  const form = law[0] as number;
  const by = law[1] as number;
  const length = by < 0;
  const settle = length ? -by : by;
  if (form === BOUND || form === REFLECT || form === EASED) return 0;
  if (settle === 0) return Number.POSITIVE_INFINITY;
  if (form === COAST || form === DRIFT) {
    const fast = logSize(v, n, length);
    const top = law[3] === SPEED ? fast : Math.max(logSize(y, n, length), fast);
    const remaining = top - Math.log(settle);
    if (remaining <= 0) return 0;
    if (form === DRIFT) return Number.POSITIVE_INFINITY;
    return (law[2] as number) * (1000 * remaining) * SOONER;
  }
  const w0 = law[3] as number;
  const r1 = law[2] as number;
  const w2 = form === OVER ? r1 * w0 : w0 * w0;
  const rate = form === OVER ? -(r1 * 0.002 + w0 * 0.002) : 0.004 * (form === UNDER ? r1 : 1) * w0;
  if (!(rate > 0)) return everStill(w2, settle, length, n, y, v) ? 0 : Number.POSITIVE_INFINITY;
  const axes = length ? 1 : n;
  let energy = 0;
  for (let i = 0; i < n; i++) energy += w2 * (y[i] as number) ** 2 + (v[i] as number) ** 2;
  const still = (w2 + 1) * settle * settle * axes;
  if (Number.isFinite(energy) && still > 0 && Number.isFinite(still)) {
    if (energy <= still) return 0;
    const ratio = energy / still;
    if (Number.isFinite(ratio)) return (Math.log(ratio) / rate) * SOONER;
  }
  const logW = form === OVER ? (Math.log(-r1) + Math.log(-w0)) / 2 : Math.log(w0);
  const logDistance = logSize(y, n, true);
  const position = logDistance === Number.NEGATIVE_INFINITY ? logDistance : logW + logDistance;
  const current = logHypot(position, logSize(v, n, true));
  const threshold = logHypot(logW, 0) + Math.log(settle) + Math.log(axes) / 2;
  return ((2 * Math.max(0, current - threshold)) / rate) * SOONER;
}

function logSize(a: ArrayLike<number>, n: number, length: boolean): number {
  const peak = peakOf(a, 0, n);
  if (!length || peak === 0 || !Number.isFinite(peak)) return Math.log(peak);
  return Math.log(peak) + Math.log(scaledLength(a, 0, n, peak));
}

/** Logarithm of a two-component norm with each magnitude already expressed as a logarithm. */
function logHypot(a: number, b: number): number {
  const high = Math.max(a, b);
  return Number.isFinite(high) ? high + Math.log1p(Math.exp(-2 * Math.abs(a - b))) / 2 : high;
}

/**
 * Whether an undamped spring of ω₀² `w2`, `y` from its goal moving at `v`, is ever within `settle`:
 * each axis keeps its energy, and with `length` the squared distance swings between C − R and C + R.
 */
function everStill(
  w2: number,
  settle: number,
  length: boolean,
  n: number,
  y: ArrayLike<number>,
  v: ArrayLike<number>,
): boolean {
  const s2 = settle * settle;
  const slack = 1 + 1e-12;
  if (!length) {
    for (let i = 0; i < n; i++) {
      const yi = y[i] as number;
      const vi = v[i] as number;
      if (!(w2 * yi * yi + vi * vi <= (1 + w2) * s2 * slack)) return false;
    }
    return true;
  }
  let energy = 0;
  let c = 0;
  let cos = 0;
  let sin = 0;
  for (let i = 0; i < n; i++) {
    const yi = y[i] as number;
    const vi = v[i] as number;
    energy += w2 * yi * yi + vi * vi;
    c += yi * yi + (vi * vi) / w2;
    cos += yi * yi - (vi * vi) / w2;
    sin += (2 * yi * vi) / Math.sqrt(w2);
  }
  const r = Math.hypot(cos, sin) / 2;
  c /= 2;
  // Still where the squared distance is at most settle² and leaves the speed within it too.
  const lo = Math.max(c - r, (energy - s2) / w2);
  const hi = Math.min(c + r, s2);
  return lo <= hi * slack;
}
