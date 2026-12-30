import { peakOf } from './coast.js';
import { CRITICAL, UNDER } from './forms.js';

/**
 * What a damped spring's axes are made of, as `p + q·r` times a factor that never changes sign: `r`
 * is the tangent of its phase underdamped, the time critically damped, and e^((r₁−r₂)t) overdamped.
 */
type Pair = [p: number, q: number];

/**
 * The sorted turning times of distance and speed: each axis's own, or the two lengths.
 * For an underdamped spring these are offsets within one half-period.
 */
export function turnsOf(
  law: ArrayLike<number>,
  n: number,
  y: ArrayLike<number>,
  v: ArrayLike<number>,
): number[] {
  const form = law[0] as number;
  const distance: Pair[] = [];
  const speed: Pair[] = [];
  const change: Pair[] = [];
  for (let i = 0; i < n; i++) {
    const at = pairOf(law, y[i] as number, v[i] as number);
    const moves = slopeOf(law, at);
    distance.push(at);
    speed.push(moves);
    change.push(slopeOf(law, moves));
  }
  const roots: number[] = [];
  if ((law[1] as number) < 0) {
    // A squared length turns where the sum over the axes of value times slope is 0.
    productRoots(distance, speed, roots);
    productRoots(speed, change, roots);
  } else for (const [p, q] of [...speed, ...change]) roots.push(-p / q);

  const swings = form === UNDER;
  const turns: number[] = [];
  for (const r of roots) {
    let ms: number;
    if (swings) {
      const phase = Math.atan(r);
      ms = ((phase < 0 ? phase + Math.PI : phase) / (law[4] as number)) * 1000;
    } else if (form === CRITICAL) ms = r * 1000;
    else ms = (Math.log(r) / ((law[2] as number) - (law[3] as number))) * 1000;
    if (ms >= 0 && ms < Number.POSITIVE_INFINITY) turns.push(ms);
  }
  turns.sort((a, b) => a - b);
  return turns;
}

function pairOf(law: ArrayLike<number>, y: number, v: number): Pair {
  const a = law[2] as number;
  const b = law[3] as number;
  if (law[0] === UNDER) return [y, (v + a * b * y) / (law[4] as number)];
  if (law[0] === CRITICAL) return [y, v + b * y];
  return [(a * y - v) / (a - b), (v - b * y) / (a - b)];
}

/** The slope of what `[p, q]` stands for, on the same terms. */
function slopeOf(law: ArrayLike<number>, [p, q]: Pair): Pair {
  const a = law[2] as number;
  const b = law[3] as number;
  if (law[0] === UNDER) {
    const w = law[4] as number;
    return [w * q - a * b * p, -a * b * q - w * p];
  }
  if (law[0] === CRITICAL) return [q - b * p, -b * q];
  return [b * p, a * q];
}

/** Where the sum of `one[i] * other[i]` is 0, each scaled by its largest so no product overflows. */
function productRoots(one: Pair[], other: Pair[], out: number[]): void {
  const flat = [one.flat(), other.flat()] as const;
  const scale = peakOf(flat[0], 0, flat[0].length) || 1;
  const scale2 = peakOf(flat[1], 0, flat[1].length) || 1;
  let c0 = 0;
  let c1 = 0;
  let c2 = 0;
  for (let i = 0; i < one.length; i++) {
    const [p, q] = one[i] as Pair;
    const [s, u] = other[i] as Pair;
    c0 += (p / scale) * (s / scale2);
    c1 += (p / scale) * (u / scale2) + (q / scale) * (s / scale2);
    c2 += (q / scale) * (u / scale2);
  }
  const under = c1 * c1 - 4 * c0 * c2;
  if (!(under >= 0)) return;
  const root = -(c1 + (c1 < 0 ? -1 : 1) * Math.sqrt(under)) / 2;
  out.push(root / c2, c0 / root);
}
