import type { Ball, Easing, Signal } from '../../../types.js';
import { curve } from '../../../values/motion/easing/easing.js';
import type { Lanes } from '../../lanes/lanes.js';
import type { Mixer } from '../mixer.js';
import { reading } from './reading.js';
import { partsOf } from './signals.js';

/** Each `around` signal's ball, which a voice it weighs is bounded to as if cued `within` it. */
const balls = new WeakMap<object, Ball>();

/** The ball a weight carries: an `around` signal's own, or none. */
export const carried = (weight: unknown): Ball | undefined =>
  typeof weight === 'function' ? balls.get(weight) : undefined;

/** Calls `fn` with each ball a weight reads: its own, or one a signal it is built on reads. */
export function eachBall(weight: unknown, fn: (ball: Ball) => void): void {
  if (typeof weight !== 'function') return;
  const own = balls.get(weight);
  if (own !== undefined) fn(own);
  const of = partsOf(weight);
  if (of !== undefined) for (const s of of) eachBall(s, fn);
}

/** Keeps where each ball weighing a laned voice stands at a fill, for `ballsStand`. */
export function snapBalls<I, O>(lanes: Lanes<I, O>): void {
  const list = lanes.balls;
  if (lanes.ballsAt.length < 4 * list.length) lanes.ballsAt = new Float64Array(4 * list.length);
  const at = lanes.ballsAt;
  for (let i = 0; i < list.length; i++) {
    const b = list[i] as Ball;
    at[4 * i] = b.x;
    at[4 * i + 1] = b.y ?? 0;
    at[4 * i + 2] = b.z ?? 0;
    at[4 * i + 3] = b.r;
  }
}

/**
 * Whether every ball weighing a laned voice stands where the last fill found it: a probe on the
 * general path reads a moved one at once, so lanes fill again.
 */
export function ballsStand<I, O>(lanes: Lanes<I, O>): boolean {
  const list = lanes.balls;
  const at = lanes.ballsAt;
  for (let i = 0; i < list.length; i++) {
    const b = list[i] as Ball;
    if (
      at[4 * i] !== b.x ||
      at[4 * i + 1] !== (b.y ?? 0) ||
      at[4 * i + 2] !== (b.z ?? 0) ||
      at[4 * i + 3] !== b.r
    )
      return false;
  }
  return true;
}

/**
 * `Mix.around`: 1 at the ball's center, falling with distance over the positions `plot` gave to 0
 * at `r` and beyond, along `ease` read from the edge (0) to the center (1).
 */
export function around<I, O>(
  this: Mixer<I, O>,
  ball: Ball,
  opts: { ease?: Easing } = {},
): Signal<I> {
  if (typeof ball !== 'object' || ball === null)
    throw new TypeError('blits: around takes a ball, { x, y?, z?, r }');
  const shape = curve(opts.ease ?? 'linear');
  const read = (subject: I): number => {
    const live = this.places;
    if (live === null) return 0;
    const places = reading.back === null ? live : live.backTo(reading.back);
    const i =
      places.cur >= 0 && subject === places.curSubject
        ? places.cur
        : (places.at.get(subject) ?? -1);
    if (i < 0 || !places.positioned(i)) return 0;
    const r = ball.r;
    if (!(r > 0)) return 0;
    const y = ball.y ?? 0;
    const z = ball.z ?? 0;
    if (r === Number.POSITIVE_INFINITY) return places.finite(i) ? shape(1) : 0;
    let d2: number;
    if (places.axes === 2) {
      const dx = (places.xy[2 * i] as number) - ball.x;
      const dy = (places.xy[2 * i + 1] as number) - y;
      d2 = dx * dx + dy * dy;
    } else d2 = places.d2(i, ball.x, y, z);
    const r2 = r * r;
    if (!(d2 <= r2)) return 0;
    if (d2 < Number.POSITIVE_INFINITY) return shape(1 - Math.sqrt(d2) / r);
    const distance = places.distance(i, ball.x, y, z);
    return distance <= r ? shape(1 - distance / r) : 0;
  };
  balls.set(read, ball);
  return read as Signal<I>;
}
