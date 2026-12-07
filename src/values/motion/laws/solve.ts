import type { SpringOptions } from '../../../types/motion.js';
import { COAST, closed, coastRest, DRIFT, landsAfter, velocityFor } from './closed.js';
import { springLaw } from './laws.js';

/**
 * What `solveSpring` takes: a `spring`'s options for one subject, on plain axes.
 *
 * @category patch
 */
export interface SolveSpringOptions
  extends Omit<SpringOptions<never, number[]>, 'to' | 'from' | 'velocity'> {
  /** Where it heads. */
  to: readonly number[];
  /** Where it starts. Default: `to`. */
  from?: readonly number[];
  /** Units per second it starts moving at. Default 0. */
  velocity?: readonly number[];
}

/**
 * One spring's motion from its start, as a pure function of time: what a `spring` cued with the
 * same options moves a subject through, with no mix or voice. Times are ms from the start.
 *
 * @category patch
 */
export interface SpringRun {
  /** How many axes it moves. */
  readonly axes: number;
  /**
   * Its value and velocity `t` ms in, into `value` and `velocity` (units per second); true once it
   * has landed, when `value` is where it rests and `velocity` is 0.
   */
  at(t: number, value: Float64Array, velocity: Float64Array): boolean;
  /**
   * The fewest ms after `t` before it can have landed: never past the landing, 0 once landed, and
   * Infinity for a motion that never lands.
   */
  landsIn(t: number): number;
}

/**
 * A spring solved on plain axes, for one subject: where it is and how fast it moves at any time,
 * and a bound on when it lands, read without cueing a voice on a mix. For sampling a motion ahead
 * of time, as keyframes handed to another animation engine are. A spring that moves a channel with
 * a space of its own, such as a `quat`, is cued on a mix instead.
 *
 * @category patch
 */
export function solveSpring(opts: SolveSpringOptions): SpringRun {
  const k = opts.stiffness ?? 170;
  const c = opts.damping ?? 26;
  const m = opts.mass ?? 1;
  const { law } = springLaw(k, c, m, opts.settle ?? 1e-4, opts.settleBy, opts.settleOn);
  const n = opts.to.length;
  const x0 = (opts.from ?? opts.to).slice();
  const v0 = velocityFor(law, opts.velocity ? opts.velocity.slice() : new Array<number>(n).fill(0));
  if (x0.length !== n || v0.length !== n)
    throw new RangeError('blits: a solved spring takes from, to and velocity on as many axes');
  // As a voice aims one: with no stiffness, toward where damping stops it.
  const to =
    law[0] === COAST ? coastRest(law, x0, v0) : law[0] === DRIFT ? x0.slice() : opts.to.slice();
  const solved = Float64Array.from(law);
  const x = new Float64Array(n);
  const v = new Float64Array(n);
  const y = new Float64Array(n);
  const at = (t: number, xo: Float64Array, vo: Float64Array): boolean =>
    closed(solved, undefined, n, 0, 0, x0, 0, v0, 0, to, 0, t, xo, vo);
  return {
    axes: n,
    at,
    landsIn(t) {
      if (at(t, x, v)) return 0;
      for (let i = 0; i < n; i++) y[i] = (x[i] as number) - (to[i] as number);
      return landsAfter(solved, n, y, v);
    },
  };
}
