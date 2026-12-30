import { Loans } from '../../nest.js';
import type { Curve } from '../motion/easing/easing.js';
import { backward, progress, slope } from '../motion/easing/tweened.js';
import { COAST, closed, DRIFT, EASED, velocityFor } from '../motion/laws/closed.js';
import type { ReleaseVelocity, SettleMeasure } from '../motion/laws/spaces.js';
import { shortWay } from './turns.js';

type Out = { [i: number]: number };

/**
 * A matrix's parts, `[x, y, rotate, shear, scaleX, scaleY]`: the translation, the rotation, then
 * the scaled axes, x along `scaleX` and y `shear` along x and `scaleY` across it. `shear` is an
 * amount, not CSS's ratio to `scaleY`, so a y axis lying along x survives where `scaleY` is 0. A
 * flip lands in `scaleY`, and a matrix with no extent along x takes its rotation from its y axis.
 */
export function parts<T extends Out>(out: T, m: ArrayLike<number>, i = 0, flatAngle?: number): T {
  const a = m[i] as number;
  const b = m[i + 1] as number;
  const c = m[i + 2] as number;
  const d = m[i + 3] as number;
  const sx = Math.hypot(a, b);
  const angle = sx === 0 ? (flatAngle ?? Math.atan2(-c, d)) : Math.atan2(b, a);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  out[0] = m[i + 4] as number;
  out[1] = m[i + 5] as number;
  out[2] = angle;
  out[3] = cos * c + sin * d;
  out[4] = sx;
  out[5] = -sin * c + cos * d;
  return out;
}

/**
 * Whether `p` are the parts of a matrix that draws nothing, as one scaled to 0 does. It has no
 * rotation: the one `parts` answers with is read off the signs of its zeros.
 */
export const drawsNothing = (p: ArrayLike<number>): boolean =>
  p[3] === 0 && p[4] === 0 && p[5] === 0;

/** The matrix with `parts` `[x, y, rotate, shear, scaleX, scaleY]`, written into `out`. */
export function compose<T extends Out>(out: T, p: ArrayLike<number>): T {
  const angle = p[2] as number;
  const k = p[3] as number;
  const sx = p[4] as number;
  const sy = p[5] as number;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  out[0] = cos * sx;
  out[1] = sin * sx;
  out[2] = cos * k - sin * sy;
  out[3] = sin * k + cos * sy;
  out[4] = p[0] as number;
  out[5] = p[1] as number;
  return out;
}

/** The rate of `parts` at `m` (from `i`) moving at `dm` (from `j`), into `out`, with `p` its parts. */
function partsRate(
  out: Float64Array,
  m: ArrayLike<number>,
  i: number,
  dm: ArrayLike<number>,
  j: number,
  p: Float64Array,
): void {
  const a = m[i] as number;
  const b = m[i + 1] as number;
  const c = m[i + 2] as number;
  const d = m[i + 3] as number;
  const da = dm[j] as number;
  const db = dm[j + 1] as number;
  const dc = dm[j + 2] as number;
  const dd = dm[j + 3] as number;
  const angle = p[2] as number;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const sx = p[4] as number;
  let turn: number;
  let grow: number;
  if (sx > 0) {
    const ux = a / sx;
    const uy = b / sx;
    turn = (ux * db - uy * da) / sx;
    grow = ux * da + uy * db;
  } else {
    const r = da === 0 && db === 0 ? Math.hypot(c, d) : 0;
    turn = r > 0 ? ((c / r) * dd - (d / r) * dc) / r : 0;
    grow = cos * da + sin * db;
  }
  out[0] = dm[j + 4] as number;
  out[1] = dm[j + 5] as number;
  out[2] = turn;
  out[3] = cos * dc + sin * dd + turn * (p[5] as number);
  out[4] = grow;
  out[5] = -sin * dc + cos * dd - turn * (p[3] as number);
}

/** The rate of `compose` at parts `p` moving at `dp`, into `out`. */
function composeRate(out: Float64Array, p: Float64Array, dp: Float64Array): void {
  const angle = p[2] as number;
  const k = p[3] as number;
  const sx = p[4] as number;
  const sy = p[5] as number;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const turn = dp[2] as number;
  const dk = dp[3] as number;
  const dsx = dp[4] as number;
  const dsy = dp[5] as number;
  out[0] = cos * dsx - sin * sx * turn;
  out[1] = sin * dsx + cos * sx * turn;
  out[2] = cos * dk - sin * dsy - turn * (sin * k + cos * sy);
  out[3] = sin * dk + cos * dsy + turn * (cos * k - sin * sy);
  out[4] = dp[0] as number;
  out[5] = dp[1] as number;
}

/**
 * Turns parts `p`, moving at `dp`, into whichever of the matrix's two forms lies nearer `goal`
 * along the rotation, shear and scales: `[θ, k, sx, sy]` and `[θ + π, −k, −sx, −sy]` are one
 * matrix, and `parts` always answers with `sx` of 0 or more. A spring that overshoots `scaleX` past
 * 0 has the second, so taking the first on a retarget would spin it half a turn; the rotation is
 * then taken the short way to the goal's. Where both scales overshot, the numbers read as a half
 * turn too, so a stretch let go of there says it has the second with `flips`.
 */
function nearer(p: Float64Array, dp: Float64Array, goal: Float64Array, flips: boolean): void {
  const TURN = 2 * Math.PI;
  const g = goal[2] as number;
  const k = p[3] as number;
  const sx = p[4] as number;
  const sy = p[5] as number;
  const as = -shortWay(g - (p[2] as number), TURN);
  const flipped = -shortWay(g - ((p[2] as number) + Math.PI), TURN);
  const gk = goal[3] as number;
  const gx = goal[4] as number;
  const gy = goal[5] as number;
  const kept = Math.abs(k - gk) + Math.abs(sx - gx) + Math.abs(sy - gy);
  const other = Math.abs(k + gk) + Math.abs(sx + gx) + Math.abs(sy + gy);
  const sameHand = sy !== 0 && Math.sign(sy) === Math.sign(gy);
  if (
    flips ||
    (!sameHand && (other < kept || (other === kept && Math.abs(flipped) < Math.abs(as))))
  ) {
    p[2] = g + flipped;
    for (let i = 3; i < 6; i++) {
      p[i] = -(p[i] as number);
      dp[i] = -(dp[i] as number);
    }
  } else p[2] = g + as;
}

interface Scratch {
  start: Float64Array;
  velocity: Float64Array;
  goal: Float64Array;
  pose: Float64Array;
  rate: Float64Array;
}

const scratch = new Loans<Scratch>(() => ({
  start: new Float64Array(6),
  velocity: new Float64Array(6),
  goal: new Float64Array(6),
  pose: new Float64Array(6),
  rate: new Float64Array(6),
}));

/** Places release and motion velocity in the same affine coordinates. */
function placeParts(
  start: Float64Array,
  velocity: Float64Array,
  x0: ArrayLike<number>,
  x: number,
  v0: ArrayLike<number>,
  v: number,
  goalAngle?: number,
): void {
  let flatAngle: number | undefined;
  if (x0[x] === 0 && x0[x + 1] === 0) {
    if (v0[v] !== 0 || v0[v + 1] !== 0)
      flatAngle = Math.atan2(v0[v + 1] as number, v0[v] as number);
    else if (x0[x + 2] === 0 && x0[x + 3] === 0) flatAngle = goalAngle;
  }
  parts(start, x0, x, flatAngle);
  partsRate(velocity, x0, x, v0, v, start);
}

export function releaseRatesParts(value: number[], velocity: number[]): Float64Array {
  const start = new Float64Array(6);
  const rates = new Float64Array(6);
  placeParts(start, rates, value, 0, velocity, 0);
  return rates;
}

export const releaseParts: ReleaseVelocity = (law, value, velocity) => {
  if (law[0] !== DRIFT) return velocity;
  const loan = scratch.take();
  try {
    placeParts(loan.start, loan.velocity, value, 0, velocity, 0);
    const kept = velocityFor(law, Array.from(loan.velocity));
    if (kept.every((rate, i) => rate === loan.velocity[i])) return velocity;
    loan.rate.set(kept);
    composeRate(loan.pose, loan.start, loan.rate);
    return Array.from(loan.pose);
  } finally {
    scratch.give();
  }
};

/** Solves a stretch's parts at `t`, and their rates, into the `pose` and `rate` on loan. */
function solveParts(
  loan: Scratch,
  law: Float64Array,
  ease: Curve | undefined,
  at: number,
  ms: number,
  x0: ArrayLike<number>,
  x: number,
  v0: ArrayLike<number>,
  v: number,
  to: ArrayLike<number>,
  g: number,
  t: number,
  flips: number,
  measure?: SettleMeasure,
  snap = true,
): boolean {
  const { start, velocity, goal, pose, rate } = loan;
  const form = law[0];
  const aimed = form !== COAST && form !== DRIFT;
  if (aimed) parts(goal, to, g);
  const goalFlat = aimed && drawsNothing(goal);
  placeParts(start, velocity, x0, x, v0, v, aimed && !goalFlat ? goal[2] : undefined);
  if (form === COAST) {
    const tau = law[2] as number;
    for (let i = 0; i < 6; i++) goal[i] = (start[i] as number) + (velocity[i] as number) * tau;
  } else if (form === DRIFT) goal.set(start);
  else {
    // Drawing nothing at one end, it holds the other's rotation, as the lerp does. The second form's
    // is half a turn on.
    if (goalFlat) goal[2] = (start[2] as number) + (flips !== 0 ? Math.PI : 0);
    nearer(start, velocity, goal, flips !== 0);
  }
  return closed(
    law,
    ease,
    6,
    at,
    ms,
    start,
    0,
    velocity,
    0,
    goal,
    0,
    t,
    pose,
    rate,
    undefined,
    0,
    snap,
    measure,
  );
}

/**
 * `closed` for a stretch of a 2D transform, solved on its parts as `affine`'s `lerp` goes between
 * two. A spring or tween starts from the form of its matrix nearer its target (`nearer`), so it
 * follows that lerp unless the other decomposition is nearer; a glide coasts each part
 * on, and a fling may turn it any number of times.
 */
export function closedParts(
  law: Float64Array,
  ease: Curve | undefined,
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
  measure?: SettleMeasure,
  flips = 0,
): boolean {
  const loan = scratch.take();
  const { pose, rate } = loan;
  try {
    const still = solveParts(loan, law, ease, at, ms, x0, x, v0, v, to, g, t, flips, measure);
    const form = law[0];
    if (measure === undefined && still && form !== COAST && form !== DRIFT) {
      for (let i = 0; i < 6; i++) {
        xo[i] = to[g + i] as number;
        vo[i] = 0;
      }
      if (form === EASED && slope.now && backward.now && progress(t, at, ms) === 1)
        composeRate(vo, pose, rate);
      return true;
    }
    compose(xo, pose);
    composeRate(vo, pose, rate);
    return still;
  } finally {
    scratch.give();
  }
}

/** Whether a turn is at most a quarter one, taken the short way. */
const quarter = (turn: number): boolean =>
  Math.abs(shortWay(turn, 2 * Math.PI)) <= Math.PI / 2 + 1e-9;

/**
 * The form a stretch of a 2D transform hands on as it is let go of at `t`: 1 where its x scale is
 * past 0 and it is still bound for much the same place, a target of the same hand within a quarter
 * turn of its last, either of which may draw nothing. It then plays on through 0 as it was going. Toward any other target the matrix
 * alone picks the form, as for a value the host gave: the nearer one is the shorter way there.
 */
export function formOfParts(
  law: Float64Array,
  ease: Curve | undefined,
  at: number,
  ms: number,
  x0: ArrayLike<number>,
  x: number,
  v0: ArrayLike<number>,
  v: number,
  to: ArrayLike<number>,
  g: number,
  t: number,
  flips: number,
  next: ArrayLike<number>,
  ng: number,
  deferSettle = false,
): number {
  const form = law[0];
  // Neither heads for a target, and each coasts the same way in either form.
  if (form === COAST || form === DRIFT) return 0;
  const loan = scratch.take();
  try {
    const still = solveParts(
      loan,
      law,
      ease,
      at,
      ms,
      x0,
      x,
      v0,
      v,
      to,
      g,
      t,
      flips,
      undefined,
      !deferSettle,
    );
    if (still && !deferSettle) return 0;
    const { goal: last, start: aim, pose, rate } = loan;
    const sx = pose[4] as number;
    // A flat matrix is read by the way its x axis is growing, so its rate says which it is.
    if (!(sx < 0 || (sx === 0 && (rate[4] as number) < 0))) return 0;
    parts(aim, next, ng);
    if (drawsNothing(aim)) return 1;
    const turn = (aim[2] as number) - (last[2] as number);
    // A target flat across x is of either hand, and one flat along x is as much its other form.
    const hands = (aim[5] as number) * (last[5] as number);
    const flat = aim[4] === 0 || last[4] === 0;
    const near = (hands >= 0 && quarter(turn)) || (flat && hands <= 0 && quarter(turn + Math.PI));
    return near ? 1 : 0;
  } finally {
    scratch.give();
  }
}
