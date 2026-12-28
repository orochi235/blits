import { Ambient } from '../../../nest.js';
import { type Curve, slopeAt } from './easing.js';

/**
 * Whether an evaluation wants a tween's velocity, which costs a few more reads of its easing. Only
 * `read` asks for it; a mix and a retarget never use it.
 */
export const slope = new Ambient(false);
/** Whether the clock a velocity is read for runs back, which picks the side of a corner or a jump. */
export const backward = new Ambient(false);
/** The last tween sample's progress and curve, and the share of the way it had left to go. */
const memo = { u: Number.NaN, ease: undefined as Curve | undefined, left: 0 };

/** How far through a stretch released at `at` and lasting `ms` voice time `t` is, from 0; below 0 before it. */
export function progress(t: number, at: number, ms: number): number {
  return t < at ? -1 : (t - at) / ms;
}

/** Whether a tween is at its goal and stays there as its clock advances. */
export function arrived(
  u: number,
  end: number,
  n: number,
  x0: ArrayLike<number>,
  x: number,
  to: ArrayLike<number>,
  g: number,
): boolean {
  if (u < 0) return false;
  if (u >= end) return true;
  for (let i = 0; i < n; i++) if (x0[x + i] !== to[g + i]) return false;
  return true;
}

/** The share of a tween's way left to go at `u`: 0 once it has arrived, all of it before it starts. */
export function left(ease: Curve, u: number): number {
  // Subjects released together share `u`, so a frame reads a bezier once, not once each.
  if (u !== memo.u || ease !== memo.ease) {
    const sample = u >= 1 ? 0 : u < 0 ? 1 : 1 - ease(u);
    memo.u = u;
    memo.ease = ease;
    memo.left = sample;
  }
  return memo.left;
}

/** An axis of a tween from `x0` to `goal` with `share` of the way left. */
export function between(x0: number, goal: number, share: number): number {
  return share === 0 ? goal : goal + (x0 - goal) * share;
}

/** A tween's stretch at `u` into `xo` and `vo`: true once it has arrived. */
export function eased(
  ease: Curve,
  n: number,
  u: number,
  ms: number,
  x0: ArrayLike<number>,
  x: number,
  to: ArrayLike<number>,
  g: number,
  xo: Float64Array,
  vo: Float64Array,
): boolean {
  const share = left(ease, u);
  // Running back from its very end, it is on its way already.
  const moves = slope.now && (u < 1 || (u === 1 && backward.now));
  const rate = moves ? slopeAt(ease, Math.max(0, u), backward.now) * (1000 / ms) : 0;
  for (let i = 0; i < n; i++) {
    const a = x0[x + i] as number;
    const goal = to[g + i] as number;
    xo[i] = between(a, goal, share);
    vo[i] = -(a - goal) * rate;
  }
  return u >= 1;
}
