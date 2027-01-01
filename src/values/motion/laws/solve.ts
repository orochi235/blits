import type { SpringOptions } from '../../../types/motion.js';
import {
  COAST,
  CRITICAL,
  closed,
  coastRest,
  DRIFT,
  landsAfter,
  lengthOf,
  OVER,
  SPEED,
  UNDER,
  velocityFor,
} from './closed.js';
import { coastCutoff, coastDistance } from './coast.js';
import { stillLengthPhase, stillPhase } from './landing-bound.js';
import { springLaw } from './laws.js';
import { turnsOf } from './turns.js';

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
 * One spring's motion as a pure function of time, in ms from the start. It follows the same
 * curve as a cued spring until it lands. The run holds its rest from the first time within
 * settle. A cued spring lands at the first frame that finds it within settle, which can be
 * one or more swings later if the settling window is shorter than a frame.
 *
 * @category patch
 */
export interface SpringRun {
  /** How many axes it moves. */
  readonly axes: number;
  /**
   * Its value and velocity `t` ms in, into `value` and `velocity` (units per second); true once it
   * has landed, when `value` is where it rests and `velocity` is 0, and from then on.
   * Each buffer needs at least `axes` places. A shorter buffer throws before either is written.
   */
  at(t: number, value: Float64Array, velocity: Float64Array): boolean;
  /**
   * The ms after `t` before it lands, which `at` agrees with: 0 once landed, and Infinity for a
   * motion that never lands.
   */
  landsIn(t: number): number;
}

/**
 * A spring solved on plain axes, for one subject: where it is and how fast it moves at any time,
 * and when it first lands, read without cueing a voice on a mix. For sampling a motion ahead
 * of time, as keyframes handed to another animation engine are. A spring that moves a channel with
 * a space of its own, such as a `quat`, is cued on a mix instead.
 *
 * @category patch
 */
export function solveSpring(opts: SolveSpringOptions): SpringRun {
  const k = opts.stiffness ?? 170;
  const c = opts.damping ?? 26;
  const m = opts.mass ?? 1;
  const { law } = springLaw(
    'solveSpring',
    k,
    c,
    m,
    opts.settle ?? 1e-4,
    opts.settleBy,
    opts.settleOn,
  );
  const n = opts.to.length;
  const x0 = (opts.from ?? opts.to).slice();
  const v0 = velocityFor(law, opts.velocity ? opts.velocity.slice() : new Array<number>(n).fill(0));
  if (x0.length !== n || v0.length !== n)
    throw new RangeError('blits: a solved spring takes from, to and velocity on as many axes');
  // As a voice aims one: with no stiffness, toward where damping stops it. Solved as distances
  // from there, so a rest that rounds in world numbers keeps the distance and speed left to it.
  const home = new Array<number>(n).fill(0);
  const off = law[0] === COAST ? coastRest(law, home, v0) : null;
  const to =
    off !== null
      ? x0.map((xi, i) => xi + (off[i] as number))
      : law[0] === DRIFT
        ? x0.slice()
        : opts.to.slice();
  const y0 = off !== null ? off.map((o) => -o) : x0.map((xi, i) => xi - (to[i] as number));
  const coast = law[0] === COAST;
  const speedOnly = coast && law[3] === SPEED;
  const by = law[1] as number;
  const sharedCutoff = speedOnly && by < 0 ? coastCutoff(-by, v0, 0, n) : undefined;
  const solved = Float64Array.from(law);
  const free = Float64Array.from(law);
  free[1] = 0;
  const y = new Float64Array(n);
  const v = new Float64Array(n);
  const still = (t: number): boolean =>
    closed(solved, undefined, n, 0, 0, y0, 0, v0, 0, home, 0, t, y, v);
  let lands = Number.NaN;
  const landsAt = (): number => {
    if (Number.isNaN(lands)) {
      if (law[0] === UNDER && law[2] === 0 && by !== 0) {
        const w = law[3] as number;
        const phase = by < 0 ? stillLengthPhase : stillPhase;
        lands = still(0) ? 0 : (phase(w, Math.abs(by), n, y0, v0) / w) * 1000;
      } else lands = landing(still, n, y, v, solved);
    }
    return lands;
  };
  return {
    axes: n,
    at(t, xo, vo) {
      if (xo.length < n)
        throw new RangeError(
          `blits: a solved spring writes ${n} axes, got a value array of ${xo.length}`,
        );
      if (vo.length < n)
        throw new RangeError(
          `blits: a solved spring writes ${n} axes, got a velocity array of ${vo.length}`,
        );
      const landedAt = landsAt();
      if (Number.isFinite(landedAt) && t >= landedAt) {
        for (let i = 0; i < n; i++) {
          xo[i] = to[i] as number;
          vo[i] = 0;
        }
        return true;
      }
      if (coast) {
        const tau = law[2] as number;
        const dt = Math.max(0, t) / 1000;
        const exponent = dt === 0 ? 0 : -dt / tau;
        const fraction = -Math.expm1(exponent);
        const decay = Math.exp(exponent);
        for (let i = 0; i < n; i++) {
          const vi = v0[i] as number;
          const stopped =
            speedOnly &&
            (sharedCutoff !== undefined
              ? decay <= sharedCutoff
              : by === 0
                ? vi === 0
                : Math.abs(vi) * decay <= by);
          xo[i] = stopped
            ? (to[i] as number)
            : (x0[i] as number) + coastDistance(tau, vi, fraction);
          vo[i] = stopped ? 0 : vi * decay;
        }
      } else {
        closed(free, undefined, n, 0, 0, y0, 0, v0, 0, home, 0, t, xo, vo);
        for (let i = 0; i < n; i++) xo[i] = (to[i] as number) + (xo[i] as number);
      }
      return false;
    },
    landsIn(t) {
      const at = landsAt();
      return Number.isFinite(at) ? Math.max(0, at - t) : at;
    },
  };
}

/** A ms step taken where `landsAfter` cannot rule out landing sooner, and the most taken. */
const STEP = 1;
const STEPS = 100_000;

/**
 * The first still ms, or Infinity where the run never lands. `still(t)` leaves the distance and
 * velocity at `t` in `y` and `v`. Springs search the intervals between turns. Monotone tails
 * step on by the energy bound and bisect the last step.
 */
export function landing(
  still: (t: number) => boolean,
  n: number,
  y: Float64Array,
  v: Float64Array,
  law: Float64Array,
): number {
  let before = Number.NaN;
  let t = 0;
  let step = STEP;
  let i = 0;
  const form = law[0];
  if (form === UNDER) {
    if (still(0)) return 0;
    if (law[1] === 0) return Number.POSITIVE_INFINITY;
    const turns = turnsOf(law, n, y, v);
    const interval = settlingInterval(still, n, y, v, law);
    const cycle = (Math.PI / (law[4] as number)) * 1000;
    const inCycle = (index: number): number => {
      const start = index * cycle;
      const end = (index + 1) * cycle;
      let from = start;
      for (const turn of turns) {
        const to = start + turn;
        if (to <= from || to >= end) continue;
        const lands = interval(from, to);
        if (Number.isFinite(lands)) return lands;
        from = to;
      }
      return interval(from, end);
    };
    const first = inCycle(0);
    if (Number.isFinite(first)) return first;
    // Each half-period scales every distance and speed by the same decaying factor.
    // A qualifying phase in one cycle therefore qualifies in every later cycle.
    let lo = 0;
    let hi = 1;
    let at = inCycle(hi);
    while (!Number.isFinite(at)) {
      lo = hi;
      hi *= 2;
      if (!Number.isFinite((hi + 1) * cycle) || hi + 1 === hi) return Number.POSITIVE_INFINITY;
      at = inCycle(hi);
    }
    while (hi - lo > 1) {
      const mid = lo + Math.floor((hi - lo) / 2);
      const found = inCycle(mid);
      if (Number.isFinite(found)) {
        hi = mid;
        at = found;
      } else lo = mid;
    }
    return at;
  }
  if (form === CRITICAL || form === OVER) {
    const found = landsBetweenTurns(still, n, y, v, law);
    if (found.landed) return found.at;
    t = found.at;
    i = STEPS;
  }
  for (; Number.isFinite(t); i++) {
    if (still(t)) {
      if (Number.isNaN(before)) return t;
      let lo = before;
      let hi = t;
      for (let mid = lo + (hi - lo) / 2; mid > lo && mid < hi; mid = lo + (hi - lo) / 2) {
        if (still(mid)) hi = mid;
        else lo = mid;
      }
      return hi;
    }
    const d = landsAfter(law, n, y, v);
    if (!(d < Number.POSITIVE_INFINITY)) return Number.POSITIVE_INFINITY;
    before = t;
    if (i >= STEPS) step *= 2;
    t += Math.max(d, step, t * Number.EPSILON);
  }
  return Number.POSITIVE_INFINITY;
}

/** Searches the finite turns of a critical or overdamped spring before its monotone tail. */
function landsBetweenTurns(
  still: (t: number) => boolean,
  n: number,
  y: Float64Array,
  v: Float64Array,
  law: Float64Array,
): { at: number; landed: boolean } {
  if (still(0)) return { at: 0, landed: true };
  const turns = turnsOf(law, n, y, v);
  const interval = settlingInterval(still, n, y, v, law);
  let from = 0;
  for (const to of turns) {
    if (to <= from) continue;
    const at = interval(from, to);
    if (Number.isFinite(at)) return { at, landed: true };
    from = to;
  }
  return { at: from, landed: false };
}

/** Between turns each component can enter settle at most once. */
function settlingInterval(
  still: (t: number) => boolean,
  n: number,
  y: Float64Array,
  v: Float64Array,
  law: Float64Array,
): (from: number, to: number) => number {
  const by = law[1] as number;
  const length = by < 0;
  const settle = Math.abs(by);
  const parts = length ? 1 : n;
  // Which side of its threshold each distance, then each speed, starts a stretch on; 0 within it.
  const sides = new Int8Array(2 * parts);
  const part = (a: Float64Array, i: number): number =>
    length ? lengthOf(a, 0, n) : (a[i] as number);
  const side = (x: number): number => (x > settle ? 1 : x < -settle ? -1 : 0);
  const entered = (): boolean => {
    for (let i = 0; i < parts; i++) {
      const s = sides[i] as number;
      const s2 = sides[parts + i] as number;
      if (s !== 0 && s * part(y, i) > settle) return false;
      if (s2 !== 0 && s2 * part(v, i) > settle) return false;
    }
    return true;
  };
  return (from, to) => {
    if (still(from)) return from;
    for (let i = 0; i < parts; i++) {
      sides[i] = side(part(y, i));
      sides[parts + i] = side(part(v, i));
    }
    still(to);
    if (!entered()) return Number.POSITIVE_INFINITY;
    let lo = from;
    let hi = to;
    for (let mid = lo + (hi - lo) / 2; mid > lo && mid < hi; mid = lo + (hi - lo) / 2) {
      still(mid);
      if (entered()) hi = mid;
      else lo = mid;
    }
    return still(hi) ? hi : Number.POSITIVE_INFINITY;
  };
}
