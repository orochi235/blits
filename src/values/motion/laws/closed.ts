import { same } from '../../../engine/time/clock.js';
import type { Curve } from '../easing/easing.js';
import { eased, progress } from '../easing/tweened.js';
import { coastCutoff, coastDistance, coastShare, peakOf, scaledLength } from './coast.js';
import {
  BOUND,
  COAST,
  CRITICAL,
  DRIFT,
  EASED,
  OVER,
  REFLECT,
  SPEED,
  STOP,
  UNDER,
} from './forms.js';
import type { SettleMeasure } from './spaces.js';

export {
  BOUND,
  COAST,
  CRITICAL,
  DRIFT,
  EASED,
  OVER,
  REFLECT,
  SPEED,
  STOP,
  UNDER,
} from './forms.js';
export { landsAfter } from './landing-bound.js';

/**
 * The length of the `n` numbers of `a` from `at`, each scaled by the largest first, so no square
 * overflows or underflows where the length itself does not.
 */
export function lengthOf(a: ArrayLike<number>, at: number, n: number): number {
  const peak = peakOf(a, at, n);
  return peak > 0 && Number.isFinite(peak) ? peak * scaledLength(a, at, n, peak) : peak;
}

/**
 * Where a coast released at `x` moving at `v` comes to rest under `law`: `v·τ` on, or with
 * `settleOn: 'speed'` short of that by `τ·settle` along its speed, where it has slowed to settle.
 */
export function coastRest(
  law: readonly number[],
  x: readonly number[],
  v: readonly number[],
): number[] {
  const tau = law[2] as number;
  if (law[3] !== SPEED) return x.map((xi, i) => xi + (v[i] as number) * tau);
  const by = law[1] as number;
  const settle = by < 0 ? -by : by;
  const shared = by < 0 ? Math.max(0, 1 - coastCutoff(settle, v, 0, v.length)) : null;
  return x.map((xi, i) => {
    const vi = v[i] as number;
    return xi + coastDistance(tau, vi, shared ?? coastShare(Math.abs(vi), settle));
  });
}

/**
 * The velocity a stretch under `law` released at `v` starts with: a drift stops each axis within
 * settle, or with a length settle every axis where its speed as one length is within it.
 */
export function velocityFor(law: ArrayLike<number>, v: number[]): number[] {
  if (law[0] !== DRIFT) return v;
  const by = law[1] as number;
  if (by < 0) return lengthOf(v, 0, v.length) <= -by ? v.map(() => 0) : v;
  return v.map((vi) => (Math.abs(vi) <= by ? 0 : vi));
}

const solved = { y: 0, dy: 0 };

/**
 * The terms of a stretch that depend only on how long since its release, the same on every axis, so
 * a sample works them out once rather than once per axis.
 */
const timed = { e: 0, e2: 0, cos: 0, sin: 0 };

/** The law and time `timed` was last worked out for: subjects released together share them. */
const prepared = {
  form: Number.NaN,
  k1: Number.NaN,
  k2: Number.NaN,
  k3: Number.NaN,
  t: Number.NaN,
};

/** `t` seconds after release, the terms every axis shares, into `timed`. */
function prepare(law: ArrayLike<number>, t: number): void {
  const form = law[0] as number;
  const k1 = law[2] as number;
  const k2 = law[3] as number;
  const k3 = law[4] as number;
  const p = prepared;
  if (same(t, p.t) && form === p.form && k1 === p.k1 && k2 === p.k2 && k3 === p.k3) return;
  p.form = form;
  p.k1 = k1;
  p.k2 = k2;
  p.k3 = k3;
  p.t = t;
  switch (form) {
    case UNDER: {
      const zeta = law[2] as number;
      const w0 = law[3] as number;
      const wd = law[4] as number;
      timed.e = Math.exp(-zeta * w0 * t);
      timed.cos = Math.cos(wd * t);
      timed.sin = Math.sin(wd * t);
      return;
    }
    case CRITICAL: {
      const w0 = law[3] as number;
      timed.e = Math.exp(-w0 * t);
      return;
    }
    case OVER: {
      timed.e = Math.exp((law[2] as number) * t);
      timed.e2 = Math.exp((law[3] as number) * t);
      return;
    }
    case DRIFT:
      return;
    default:
      timed.e = t === 0 ? 1 : Math.exp(-t / (law[2] as number));
  }
}

/**
 * One axis, `t` seconds after release, `y0` from where it heads and moving at `v0`, into `solved`,
 * with `timed` prepared for `t`. Each form is a function of its own, small enough for V8 to inline
 * wherever `closed` is: as one switch over all four it was not, and spring fills ran at two speeds.
 */
function solve(law: ArrayLike<number>, y0: number, v0: number, t: number): void {
  const form = law[0];
  if (form === UNDER) solveUnder(law, y0, v0);
  else if (form === CRITICAL) solveCritical(law, y0, v0, t);
  else if (form === OVER) solveOver(law, y0, v0, t);
  else if (form === DRIFT) solveDrift(y0, v0, t);
  else solveGlide(y0, v0);
}

function solveUnder(law: ArrayLike<number>, y0: number, v0: number): void {
  const zeta = law[2] as number;
  const w0 = law[3] as number;
  const wd = law[4] as number;
  const e = timed.e;
  const b = (v0 + zeta * w0 * y0) / wd;
  const cos = timed.cos;
  const sin = timed.sin;
  const y = e * (y0 * cos + b * sin);
  solved.y = y;
  solved.dy = -zeta * w0 * y + e * wd * (b * cos - y0 * sin);
}

function solveCritical(law: ArrayLike<number>, y0: number, v0: number, t: number): void {
  const w0 = law[3] as number;
  const e = timed.e;
  const b = v0 + w0 * y0;
  const y = e * (y0 + b * t);
  solved.y = y;
  solved.dy = e * b - w0 * y;
}

function solveOver(law: ArrayLike<number>, y0: number, v0: number, t: number): void {
  if (t === 0) {
    solved.y = y0;
    solved.dy = v0;
    return;
  }
  const r1 = law[2] as number;
  const r2 = law[3] as number;
  const b = (r1 * y0 - v0) / (r1 - r2);
  const a = y0 - b;
  const e1 = timed.e;
  const e2 = timed.e2;
  solved.y = a * e1 + b * e2;
  solved.dy = a * r1 * e1 + b * r2 * e2;
}

/**
 * Released at x moving at v, a glide comes to rest at x + v·τ; y is the distance still to go,
 * which friction closes as e^(−t/τ). Its speed is read from `v0`, not `y0`, which a rest rounded
 * to `x` can leave at 0.
 */
function solveGlide(y0: number, v0: number): void {
  const e = timed.e;
  solved.y = y0 * e;
  solved.dy = v0 * e;
}

/**
 * Nothing pulls or slows it, so it moves on at `v0`. A speed within settle was stopped when the
 * stretch was released (`Motions.moving`), so it never creeps and then snaps.
 */
function solveDrift(y0: number, v0: number, t: number): void {
  solved.y = v0 === 0 ? y0 : y0 + v0 * t;
  solved.dy = v0;
}

/** A coast ending exactly on an edge cannot enter the bounds from outside. */
export function backsAtRest(x: number, rest: number, lo?: number, hi?: number): boolean {
  return (lo !== undefined && x < lo && rest === lo) || (hi !== undefined && x > hi && rest === hi);
}

/** The share of its speed a coast released `y0` from an edge at `v0` still has where it meets it. */
export const speedLeft = (y0: number, v0: number, tau: number): number => 1 + y0 / (v0 * tau);

/** How many seconds a coast takes to slow to `left` of its speed: forever, where that is not above 0. */
export const crossingAt = (left: number, tau: number): number =>
  left > 0 ? -tau * Math.log(left) : Number.POSITIVE_INFINITY;

/**
 * A glide with bounds, heading for `goal`: the rest point itself where the coast stops inside them,
 * else the edge it springs back to. Its release and rest point tell whether it starts outside
 * and cannot coast inside, so it springs back at once. Otherwise it coasts until it crosses the edge and springs from there,
 * at the speed it crossed at. The spring is critically damped, its ω₀ the law's `k2`.
 */
function solveBound(
  law: ArrayLike<number>,
  x0: number,
  goal: number,
  v0: number,
  t: number,
  lo: number | undefined,
  hi: number | undefined,
): boolean {
  const tau = law[2] as number;
  const y0 = x0 - goal;
  const over = x0 + v0 * tau - goal;
  const back = over === 0 && backsAtRest(x0, goal, lo, hi);
  if (over === 0 && !back) {
    solveGlide(y0, v0);
    return false;
  }
  const w0 = law[3] as number;
  if (back || y0 * over > 0) {
    springBack(w0, y0, v0, t);
    return false;
  }
  const left = speedLeft(y0, v0, tau);
  const cross = crossingAt(left, tau);
  if (t < cross || cross === Infinity) {
    const e = timed.e;
    solved.y = y0 + v0 * tau * (1 - e);
    solved.dy = v0 * e;
    return false;
  }
  if (law[4] === STOP) {
    solved.y = 0;
    solved.dy = 0;
    return true;
  }
  springBack(w0, 0, v0 * left, t - cross);
  return false;
}

/** A critically damped spring of ω₀ `w0` from `y0` off its goal at `v0`, `t` s on. */
function springBack(w0: number, y0: number, v0: number, t: number): void {
  if (t === Infinity) {
    solved.y = 0;
    solved.dy = 0;
    return;
  }
  const e = Math.exp(-w0 * t);
  const b = v0 + w0 * y0;
  const y = e * (y0 + b * t);
  solved.y = y;
  solved.dy = e * b - w0 * y;
}

/** Where `reflected` leaves a coast: its position and velocity. */
export const walked = { x: 0, v: 0 };

/**
 * A coast from `x0` at `v0` between `lo` and `hi`, `t` s on (Infinity for its rest), into
 * `walked`: each edge it reaches turns it back with `r` of the speed it met the edge at, and it
 * coasts on from there under the same friction. From outside the bounds it coasts in through the
 * near edge; `backs` says when it springs back instead.
 */
export function reflected(
  tau: number,
  r: number,
  lo: number,
  hi: number,
  x0: number,
  v0: number,
  t: number,
): boolean {
  const wall = v0 > 0 ? hi : lo;
  const left = 1 - (wall - x0) / (v0 * tau);
  const cross = left > 0 ? -tau * Math.log(left) : Infinity;
  if (v0 === 0 || !Number.isFinite(cross) || t < cross) {
    walked.x = v0 === 0 ? x0 : x0 - v0 * tau * Math.expm1(-t / tau);
    walked.v = v0 * Math.exp(-t / tau);
    return false;
  }
  const width = hi - lo;
  if (width === 0) {
    walked.x = wall;
    walked.v = 0;
    return true;
  }
  const v = -r * v0 * left;
  const dt = t - cross;
  const travel = -Math.expm1(-dt / tau);
  const speed = Math.abs(v);
  const distance = speed * tau * travel;
  if (distance < width) {
    walked.x = wall + Math.sign(v) * distance;
    walked.v = v * Math.exp(-dt / tau);
    return r === 0;
  }
  if (r === 1) {
    // Perfect reflections fold the unbounded coast into one triangular period.
    const phase = distance % (2 * width);
    const back = phase >= width;
    walked.x = wall + Math.sign(v) * (back ? 2 * width - phase : phase);
    walked.v = (back ? -v : v) * Math.exp(-dt / tau);
    return false;
  }
  // A crossing costs width/τ in speed before reflection. At the kth wall the speed is
  // r^k * (speed + cost) - cost, which gives the number of crossings made by dt.
  const cost = (r * (width / tau)) / (1 - r);
  const decay = -Math.log(r);
  const gone = speed * travel;
  let k = Math.max(1, Math.floor(Math.log1p(gone / cost) / decay));
  let factor = Math.exp(-k * decay);
  let on = tau * (factor * gone + cost * Math.expm1(-k * decay));
  // The logarithms can round to one crossing either side of the count, which the distance past the
  // last wall tells: a whole width more is the next wall met, and less than none is one not met yet.
  const slack = 2 * Number.EPSILON * (width + tau * factor * gone);
  const off = on >= width - slack ? 1 : on < -slack && k > 1 ? -1 : 0;
  if (off !== 0) {
    k += off;
    factor = Math.exp(-k * decay);
    on = tau * (factor * gone + cost * Math.expm1(-k * decay));
  }
  const after = Math.max(0, Math.min(width, on));
  const back = k % 2 === 1;
  walked.x = (back ? (v > 0 ? hi : lo) : wall) + (back ? -1 : 1) * Math.sign(v) * after;
  walked.v = (back ? -v : v) * factor * Math.exp(-dt / tau);
  return false;
}

/** Whether a reflecting coast let go at `x0`, past an edge, springs back rather than coasting in. */
export function backs(tau: number, lo: number, hi: number, x0: number, v0: number): boolean {
  if (x0 < lo) return !(x0 + v0 * tau > lo);
  if (x0 > hi) return !(x0 + v0 * tau < hi);
  return false;
}

/** One axis of a reflecting glide heading for `goal`, its edges `lo` and `hi`, into `solved`. */
function solveReflect(
  law: ArrayLike<number>,
  x0: number,
  goal: number,
  v0: number,
  lo: number,
  hi: number,
  t: number,
): boolean {
  const tau = law[2] as number;
  if (backs(tau, lo, hi, x0, v0)) {
    springBack(law[3] as number, x0 - goal, v0, t);
    return false;
  }
  const stopped = reflected(tau, law[4] as number, lo, hi, x0, v0, t);
  solved.y = walked.x - goal;
  solved.dy = walked.v;
  return stopped;
}

/** Springs and glides that can spring back need a lasting energy bound before sleep. */
export function canSpringBack(form: number | undefined): boolean {
  return form === UNDER || form === CRITICAL || form === OVER || form === BOUND || form === REFLECT;
}

/** Spring energy cannot grow. Normalize it by the tighter position or speed limit. */
export function withinEnergy(law: ArrayLike<number>, distance: number, speed: number): boolean {
  const w =
    law[0] === OVER
      ? Math.sqrt(-(law[2] as number)) * Math.sqrt(-(law[3] as number))
      : (law[3] as number);
  const limit = Math.abs(law[1] as number);
  if (speed === 0 && distance === 0) return true;
  return Math.hypot(distance * Math.max(1, w), speed / Math.min(1, w)) <= limit;
}

/** Peak of an undamped orbit, with both lengths scaled to the tighter tolerance. */
export function withinOrbit(
  law: ArrayLike<number>,
  distance: number,
  speed: number,
  dot: number,
): boolean {
  const limit = -(law[1] as number);
  const w = law[3] as number;
  const y = (distance / limit) * Math.max(1, w);
  const v = speed / limit / Math.min(1, w);
  if (!(y <= 1 && v <= 1)) return false;
  const a = y * y;
  const b = v * v;
  return a + b + Math.hypot(a - b, 2 * dot) <= 2;
}

/** Where `closed` keeps each axis's distance and speed to measure them as one length. */
let ys = new Float64Array(4);
let dys = new Float64Array(4);

/**
 * A stretch at voice time `t`, released at `at` from `x0` moving at `v0` toward `to` (each read
 * from its offset), into `xo` and `vo`: the one copy of the closed forms, which `law` (a patch's
 * `[form, settle, k1, k2, k3]`, the head of a patch's buffer or a copy of it) picks between. A tween reads `ease` and
 * `ms`, the stretch's length, dividing in milliseconds so a boundary lands exactly; every other
 * form ignores them. A reflecting glide reads each axis's edges from `edges` at `e`: every axis's
 * least edge, then every axis's greatest.
 */
export function closed(
  law: ArrayLike<number>,
  ease: Curve | undefined,
  n: number,
  at: number,
  ms: number,
  x0: ArrayLike<number>,
  x: number,
  v0: ArrayLike<number>,
  v: number,
  to: ArrayLike<number>,
  g: number,
  t: number,
  xo: Float64Array,
  vo: Float64Array,
  edges?: ArrayLike<number>,
  e = 0,
  snap = true,
  measure?: SettleMeasure,
): boolean {
  if (law[0] === EASED)
    return eased(ease as Curve, n, progress(t, at, ms), ms, x0, x, to, g, xo, vo);
  const dt = Math.max(0, t - at) / 1000;
  // A negative settle holds the distance and the speed each as one length over the axes.
  const by = law[1] as number;
  const length = by < 0;
  const settle = length ? -by : by;
  const form = law[0];
  if (dt === Infinity && (form === CRITICAL || form === OVER || form === UNDER)) {
    // Undamped, an axis swings for good, with no limit to give, unless it was released at rest.
    const undamped = form === UNDER && law[2] === 0;
    let still = settle > 0;
    for (let i = 0; i < n; i++) {
      const goal = to[g + i] as number;
      const swings = undamped && (x0[x + i] !== goal || v0[v + i] !== 0);
      if (swings) still = false;
      xo[i] = swings ? Number.NaN : goal;
      vo[i] = swings ? Number.NaN : 0;
    }
    return still;
  }
  if (law[0] === COAST && law[3] === SPEED)
    return coastSlowing(law[2] as number, length, settle, n, v0, v, to, g, xo, vo, dt);
  // With no settle only a glide a hard edge has stopped, exactly where it rests, reads still.
  const bounded = form === BOUND || form === REFLECT;
  let still = settle > 0 || bounded;
  let hitEdge = false;
  const permanent = measure?.permanent === true;
  const track = length || permanent;
  if (track && ys.length < n) {
    ys = new Float64Array(n);
    dys = new Float64Array(n);
  }
  prepare(law, dt);
  for (let i = 0; i < n; i++) {
    const goal = to[g + i] as number;
    let stopped = false;
    if (form === BOUND)
      stopped = solveBound(
        law,
        x0[x + i] as number,
        goal,
        v0[v + i] as number,
        dt,
        edges?.[e + i],
        edges?.[e + n + i],
      );
    else if (law[0] === REFLECT) {
      const lo = (edges as ArrayLike<number>)[e + i] as number;
      const hi = (edges as ArrayLike<number>)[e + n + i] as number;
      stopped = solveReflect(law, x0[x + i] as number, goal, v0[v + i] as number, lo, hi, dt);
    } else solve(law, (x0[x + i] as number) - goal, v0[v + i] as number, dt);
    xo[i] = goal + solved.y;
    vo[i] = solved.dy;
    if (settle === 0 && bounded) {
      hitEdge ||= stopped;
      still &&= solved.y === 0 && (stopped || (x0[x + i] === goal && v0[v + i] === 0));
    }
    if (track) {
      ys[i] = solved.y;
      dys[i] = solved.dy;
    } else if (settle > 0 && (Math.abs(solved.y) > settle || Math.abs(solved.dy) > settle))
      still = false;
  }
  if (settle === 0) return still && hitEdge;
  if (length && (lengthOf(ys, 0, n) > settle || lengthOf(dys, 0, n) > settle)) still = false;
  if (permanent) {
    // A reflected coast can travel at most its remaining unfolded glide distance. The same
    // bound is conservative for a reflected release whose axis is already springing back.
    if (form === REFLECT)
      for (let i = 0; i < n; i++)
        ys[i] = Math.max(
          Math.abs(ys[i] as number),
          Math.abs(dys[i] as number) * (law[2] as number),
        );
    if (!length) {
      for (let i = 0; i < n; i++)
        if (!withinEnergy(law, ys[i] as number, dys[i] as number)) return false;
      return true;
    }
    const distance = lengthOf(ys, 0, n);
    const speed = lengthOf(dys, 0, n);
    if (form === UNDER && law[2] === 0) {
      const w = law[3] as number;
      const positionFactor = Math.max(1, w);
      const speedFactor = Math.min(1, w);
      let dot = 0;
      for (let i = 0; i < n; i++) {
        const y = ((ys[i] as number) / settle) * positionFactor;
        const v = (dys[i] as number) / settle / speedFactor;
        dot += y * v;
      }
      if (!withinOrbit(law, distance, speed, dot)) return false;
      measure.dot = (measure.dot ?? 0) + dot;
    } else if (!withinEnergy(law, distance, speed)) return false;
    measure.distance = Math.hypot(measure.distance, distance);
    measure.speed = Math.hypot(measure.speed, speed);
    return still;
  }
  if (measure !== undefined && !measure.snapOnly) {
    measure.distance = Math.hypot(measure.distance, lengthOf(ys, 0, n));
    measure.speed = Math.hypot(measure.speed, lengthOf(dys, 0, n));
  }
  if (snap && still && measure === undefined)
    for (let i = 0; i < n; i++) {
      xo[i] = to[g + i] as number;
      vo[i] = 0;
    }
  return still;
}

/**
 * A coast under `settleOn: 'speed'`, `dt` s after release, into `xo` and `vo`: its speed falls as
 * e^(−t/τ) and it stops where that reaches `settle`, which is where it heads (`coastRest`). Each
 * axis stops on its own, or with `length` all at once, when the speed as one length does.
 */
function coastSlowing(
  tau: number,
  length: boolean,
  settle: number,
  n: number,
  v0: ArrayLike<number>,
  v: number,
  to: ArrayLike<number>,
  g: number,
  xo: Float64Array,
  vo: Float64Array,
  dt: number,
): boolean {
  const e = dt === 0 ? 1 : Math.exp(-dt / tau);
  const shared = length ? coastCutoff(settle, v0, v, n) : null;
  let still = true;
  for (let i = 0; i < n; i++) {
    const vi = v0[v + i] as number;
    const goal = to[g + i] as number;
    const speed = Math.abs(vi);
    const cutoff = shared ?? (speed === 0 ? 1 : settle / speed);
    const stopped = settle === 0 ? vi === 0 : shared === null ? speed * e <= settle : e <= cutoff;
    if (stopped) {
      xo[i] = goal;
      vo[i] = 0;
    } else {
      xo[i] = goal - coastDistance(tau, vi, Math.max(0, e - cutoff));
      vo[i] = vi * e;
      still = false;
    }
  }
  return still;
}
