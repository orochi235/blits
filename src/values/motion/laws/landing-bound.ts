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
  if (!(rate > 0)) {
    const phase = length ? stillLengthPhase(w0, settle, n, y, v) : stillPhase(w0, settle, n, y, v);
    return Number.isFinite(phase) ? 0 : Number.POSITIVE_INFINITY;
  }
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

type Interval = readonly [number, number];

/**
 * Whether `low` is no higher than `high`, or higher by no more than rounding `terms` leaves. Two
 * limits worked out apart that meet at one phase can round past each other, and it is still there.
 */
const reaches = (low: number, high: number, terms: number): boolean =>
  low <= high + 8 * Number.EPSILON * terms;

/** First phase in a half-period where every independent axis is within both thresholds. */
export function stillPhase(
  w: number,
  settle: number,
  n: number,
  y: ArrayLike<number>,
  v: ArrayLike<number>,
): number {
  let common: Interval[] = [[0, Math.PI]];
  const speed = settle / w;
  for (let i = 0; i < n; i++) {
    const position = y[i] as number;
    const direction = (v[i] as number) / w;
    const a = Math.hypot(position, direction);
    if (a <= Math.min(settle, speed)) continue;
    // It is still somewhere only where both limits at once reach as far as it swings.
    if (!reaches(1, (settle / a) ** 2 + (speed / a) ** 2, 1)) return Infinity;
    let lo = Math.acos(Math.min(1, settle / a));
    let hi = Math.asin(Math.min(1, speed / a));
    if (lo > hi) lo = hi = Math.atan2(speed, settle);
    const phase = Math.atan2(direction, position);
    const allowed: Interval[] = [];
    for (const start of [lo, Math.PI - hi]) {
      const begin = (phase + start + Math.PI) % Math.PI;
      const end = begin + (hi - lo);
      allowed.push([begin, Math.min(end, Math.PI)]);
      // The half-period's ends are one phase, which rounding can put at either.
      if (reaches(Math.PI, end, Math.PI)) allowed.push([0, Math.max(0, end - Math.PI)]);
      if (reaches(begin, 0, Math.PI)) allowed.push([Math.PI, Math.PI]);
    }
    const next: Interval[] = [];
    for (const [a0, a1] of common)
      for (const [b0, b1] of allowed) {
        const first = Math.max(a0, b0);
        const last = Math.min(a1, b1);
        if (reaches(first, last, Math.PI)) next.push([first, Math.max(first, last)]);
      }
    if (next.length === 0) return Infinity;
    common = merged(next);
  }
  return (common[0] as Interval)[0];
}

/**
 * The same phases as disjoint intervals, in order. An axis's two windows can meet at one phase, which
 * would otherwise be counted in both, and doubled again by every later axis.
 */
function merged(intervals: Interval[]): Interval[] {
  intervals.sort((a, b) => a[0] - b[0]);
  const out: Interval[] = [];
  let [start, end] = intervals[0] as Interval;
  for (const [a, b] of intervals) {
    if (reaches(a, end, Math.PI)) {
      end = Math.max(end, b);
      continue;
    }
    out.push([start, end]);
    start = a;
    end = b;
  }
  out.push([start, end]);
  return out;
}

/** First phase where the two vector lengths of an undamped spring are both within settle. */
export function stillLengthPhase(
  w: number,
  settle: number,
  n: number,
  y: ArrayLike<number>,
  v: ArrayLike<number>,
): number {
  const speed = settle / w;
  const unit = Math.max(Math.min(settle, speed), peakOf(y, 0, n), peakOf(v, 0, n) / w);
  if (unit === 0) return 0;
  if (!Number.isFinite(unit)) return Infinity;
  let center = 0;
  let cosine = 0;
  let sine = 0;
  for (let i = 0; i < n; i++) {
    const a = (y[i] as number) / unit;
    const b = (v[i] as number) / w / unit;
    center += (a * a + b * b) / 2;
    cosine += (a * a - b * b) / 2;
    sine += a * b;
  }
  // The position and scaled-speed squares swing in opposite directions around the same center.
  const within = (settle / unit) ** 2;
  const slow = (speed / unit) ** 2;
  const low = center - slow;
  const high = within - center;
  const radius = Math.hypot(cosine, sine);
  // Each limit rounds against its own terms, so a huge one never excuses the other.
  if (
    !reaches(2 * center, within + slow, 2 * center) ||
    !reaches(low, radius, center) ||
    !reaches(-radius, high, center)
  )
    return Infinity;
  if (low <= cosine && cosine <= high) return 0;
  const angle = Math.atan2(sine, cosine);
  const wrap = (phase: number) => (phase < 0 ? phase + 2 * Math.PI : phase);
  return (
    Math.min(
      wrap(angle + Math.acos(Math.max(-1, Math.min(1, high / radius)))),
      wrap(angle - Math.acos(Math.max(-1, Math.min(1, low / radius)))),
    ) / 2
  );
}
