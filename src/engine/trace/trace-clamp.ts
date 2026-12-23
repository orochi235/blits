import { CURVES, type Curve, curveData } from '../../values/motion/easing/easing.js';
import type { Ends } from './trace-fit.js';

/** One part of a voice's fade that moves: where it does, and the time its easing is at `u`. */
export interface Mover {
  lo: number;
  hi: number;
  at: (u: number) => number;
  /** False where it stands still partway or moves by more than its easing, so `at` is not the whole of it. */
  plain: boolean;
}

/**
 * The progress an easing that leaves 0..1 turns at, for one the engine knows: a `linear` turns only
 * at its own points, so none are given. Undefined for one that stays inside, and for a host's.
 */
function leaving(ease: Curve): readonly number[] | undefined {
  const outside = (y: number): boolean => y < 0 || y > 1;
  const data = curveData(ease);
  if (data?.[0] === CURVES.points) {
    const ys = [ease(0), ease(1)];
    for (let i = data[1] as number; i + 1 < data.length; i += 2) {
      const x = data[i] as number;
      if (x >= 0 && x <= 1) ys.push(data[i + 1] as number);
    }
    return ys.some(outside) ? [] : undefined;
  }
  if (data?.[0] !== CURVES.bezier) return undefined;
  const [, x1, y1, x2, y2] = data as [number, number, number, number, number];
  const cubic = (p: number, q: number, s: number): number =>
    3 * (1 - s) * (1 - s) * s * p + 3 * (1 - s) * s * s * q + s * s * s;
  // Where dy/ds is 0: `a s² + 2 b s + c`, over 3.
  const a = 1 + 3 * y1 - 3 * y2;
  const b = y2 - 2 * y1;
  const c = y1;
  const root = Math.sqrt(b * b - a * c);
  // The root of the two that loses no digits, and the other by their product.
  const q = -(b + (b < 0 ? -root : root));
  const turns = [q / a, c / q].filter((s) => s > 0 && s < 1);
  return turns.some((s) => outside(cubic(y1, y2, s)))
    ? turns.map((s) => cubic(x1, x2, s))
    : undefined;
}

/**
 * The times from `from` to `to` that `weight`, a voice's weight before it is held to 0..1, crosses 0
 * or 1 as `movers` move it, and the stretches those cannot be found in. `cuts` are the points of a
 * `linear` easing, and `ends` gives `weight` as a stretch between them starts and ends.
 */
export function clampedAt(
  ease: Curve | undefined,
  movers: readonly Mover[],
  cuts: readonly number[],
  weight: (t: number) => number,
  ends: Ends,
  from: number,
  to: number,
): { at: number[]; unnamed: (readonly [lo: number, hi: number])[] } {
  const at: number[] = [];
  const unnamed: (readonly [number, number])[] = [];
  const turns = ease === undefined ? undefined : leaving(ease);
  if (turns === undefined) return { at, unnamed };
  for (let i = 0; i < movers.length; i++) {
    const { lo, hi, at: timeOf, plain } = movers[i] as Mover;
    if (!plain) unnamed.push([lo, hi]);
    // Where two move at once the weight is their product, which can turn anywhere.
    for (const other of movers.slice(i + 1)) {
      const both = [Math.max(lo, other.lo), Math.min(hi, other.hi)] as const;
      if (both[0] < both[1]) unnamed.push(both);
    }
    if (!plain) continue;
    const edges = [lo, hi];
    for (const u of [...cuts, ...turns]) {
      const t = timeOf(u);
      if (t > lo && t < hi) edges.push(t);
    }
    edges.sort((a, b) => a - b);
    // It runs one way from each of these to the next, so meets each limit once at most.
    for (let k = 0; k + 1 < edges.length; k++) {
      const a = edges[k] as number;
      const b = edges[k + 1] as number;
      if (!(b > a && b > from && a < to)) continue;
      const wa = ends(a, 1, (b - a) * 1e-9);
      const wb = ends(b, -1, (b - a) * 1e-9);
      for (const limit of [0, 1]) {
        const da = wa - limit;
        const db = wb - limit;
        if (!(da * db < 0) || Math.min(Math.abs(da), Math.abs(db)) < 1e-12) continue;
        at.push(
          turns.length === 0
            ? a + (da / (da - db)) * (b - a)
            : crossing((t) => (weight(t) - limit) * da < 0, a, b),
        );
      }
    }
  }
  return { at, unnamed };
}

/** Where `past` turns from false to true between `a` and `b`, to the nearest double. */
function crossing(past: (t: number) => boolean, a: number, b: number): number {
  let lo = a;
  let hi = b;
  for (;;) {
    const mid = (lo + hi) / 2;
    if (!(mid > lo && mid < hi)) return hi;
    if (past(mid)) hi = mid;
    else lo = mid;
  }
}
