import { Loans } from '../../nest.js';
import type { Curve } from '../motion/easing/easing.js';
import { backward, left, progress, slope } from '../motion/easing/tweened.js';
import { COAST, closed, DRIFT, EASED, velocityFor } from '../motion/laws/closed.js';
import type { ClosedIn, ReleaseVelocity, SettleMeasure } from '../motion/laws/spaces.js';

/** Below this chroma a color is gray and its hue is noise, so it takes the other end's. */
export const GRAY = 1e-4;

/** Where `shortWay` leaves the hue a way starts from and how far it turns. */
export const HUES = [0, 0];

/** The way from hue `ah` to `bh` the short way round into `HUES`, a gray end taking the other's. */
export function shortWay(ah: number, ac: number, bh: number, bc: number): void {
  const from = ac < GRAY ? bh : ah;
  const to = bc < GRAY ? ah : bh;
  let turn = to - from;
  if (turn > Math.PI) turn -= 2 * Math.PI;
  else if (turn < -Math.PI) turn += 2 * Math.PI;
  HUES[0] = from;
  HUES[1] = turn;
}

/** Below this, an ink pose's summed `(a, b)` has canceled out and shows no hue. */
export const CANCEL = 1e-9;

/**
 * What an ink pose's `(a, b)` is multiplied by to show at the chroma `C` it holds, all three with
 * its coverage divided out: 0, for gray, where `(a, b)` canceled.
 */
export function heldChroma(a: number, b: number, C: number): number {
  const r = Math.sqrt(a * a + b * b);
  return r < CANCEL ? 0 : C / r;
}

/** The chroma of a color whose `(a, b)` is `(A, B)`: ink's five numbers hold their own at `k`. */
function chroma(A: number, B: number, v: ArrayLike<number>, k: number, s: number, n: number) {
  const r = Math.sqrt(A * A + B * B);
  return n === 4 ? r : r < CANCEL ? 0 : (v[k] ?? 0) * s;
}

/**
 * Two premultiplied colors, `n` numbers each read from `x` at `i` and `y` at `j`, into `out` as
 * `[L, C, h, w]` each, `y`'s hue the short way round from `x`'s. Four numbers are OKLab's
 * `[w·L, w·a, w·b, w]`; five are ink's `[w·L, w·a, w·b, w·C, w]`, whose chroma is their own. A
 * color with no coverage takes the other end's. A `signed` pair, as a motion's is, can start with
 * negative coverage after an overshoot, which still carries its premultiplied color.
 */
export function lchPair(
  x: ArrayLike<number>,
  i: number,
  y: ArrayLike<number>,
  j: number,
  out: Float64Array,
  xn = 4,
  yn = 4,
  signed = false,
): void {
  const xw = x[i + xn - 1] ?? 0;
  const yw = y[j + yn - 1] ?? 0;
  const ownsX = signed ? xw !== 0 : xw > 0;
  const ownsY = signed ? yw !== 0 : yw > 0;
  const ys = ownsY ? 1 / yw : 0;
  const yL = (y[j] ?? 0) * ys;
  const yA = (y[j + 1] ?? 0) * ys;
  const yB = (y[j + 2] ?? 0) * ys;
  const xs = ownsX ? 1 / xw : 0;
  const xL = ownsX ? (x[i] ?? 0) * xs : yL;
  const xA = ownsX ? (x[i + 1] ?? 0) * xs : yA;
  const xB = ownsX ? (x[i + 2] ?? 0) * xs : yB;
  const yc = chroma(yA, yB, y, j + 3, ys, yn);
  const xc = ownsX ? chroma(xA, xB, x, i + 3, xs, xn) : yc;
  const toL = ownsY ? yL : xL;
  const toA = ownsY ? yA : xA;
  const toB = ownsY ? yB : xB;
  const toC = ownsY ? yc : xc;
  shortWay(Math.atan2(xB, xA), xc, Math.atan2(toB, toA), toC);
  out[0] = xL;
  out[1] = xc;
  out[2] = HUES[0] as number;
  out[3] = xw;
  out[4] = toL;
  out[5] = toC;
  out[6] = (HUES[0] as number) + (HUES[1] as number);
  out[7] = yw;
}

const scratch = new Loans(() => ({
  pair: new Float64Array(10),
  rates: new Float64Array(5),
  rest: new Float64Array(5),
  xs: new Float64Array(5),
  vs: new Float64Array(5),
}));

/**
 * A motion's two ends into `out` on `width` axes each: `[L, r, h, w]`, `r` the length of `(a, b)`,
 * and for ink's five numbers the chroma it holds after them. Hues that blended shorten `(a, b)` but
 * not the chroma shown, so the two travel apart. An `(a, b)` that canceled takes the other end's hue.
 */
export function motionPair(
  width: number,
  x0: ArrayLike<number>,
  x: number,
  to: ArrayLike<number>,
  g: number,
  out: Float64Array,
  signed = true,
  fromWidth = width,
  toWidth = width,
): void {
  lchPair(x0, x, to, g, out, fromWidth, toWidth, signed);
  if (width === 4) return;
  const xw = out[3] as number;
  const L = out[4] as number;
  const h = out[6] as number;
  const yw = out[7] as number;
  const from = signed ? xw !== 0 : xw > 0;
  const ownsTarget = signed ? yw !== 0 : yw > 0;
  const by = from ? 1 / xw : ownsTarget ? 1 / yw : 0;
  const v = from ? x0 : to;
  const i = from ? x : g;
  out[1] = radius(v, i, by);
  out[4] = (from ? fromWidth : toWidth) === 5 ? (v[i + 3] as number) * by : (out[1] as number);
  out[5] = L;
  out[6] = ownsTarget ? radius(to, g, 1 / yw) : (out[1] as number);
  out[7] = h;
  out[8] = yw;
  out[9] = ownsTarget
    ? toWidth === 5
      ? (to[g + 3] as number) / yw
      : (out[6] as number)
    : (out[4] as number);
}

/** The length of the `(a, b)` after `i` in `v`, its coverage divided out by `s`. */
function radius(v: ArrayLike<number>, i: number, s: number): number {
  const a = (v[i + 1] as number) * s;
  const b = (v[i + 2] as number) * s;
  return Math.sqrt(a * a + b * b);
}

/** Set the starting direction without letting a nearly gray start borrow the target hue. */
function startHue(pair: Float64Array, hue: number, width: number): void {
  const r = pair[width + 1] as number;
  const C = width === 4 ? r : r < CANCEL ? 0 : (pair[width + 4] as number);
  shortWay(hue, GRAY, pair[width + 2] as number, C);
  pair[2] = hue;
  pair[width + 2] = hue + (HUES[1] as number);
}

/** Convert a premultiplied velocity to polar rates, preserving the direction at launch. */
function startRates(
  pair: Float64Array,
  rates: Float64Array,
  x0: ArrayLike<number>,
  x: number,
  v0: ArrayLike<number>,
  v: number,
  width: number,
): void {
  const w = pair[3] as number;
  const dw = v0[v + width - 1] as number;
  rates.fill(0);
  rates[3] = dw;
  if (w === 0 && dw !== 0) {
    // At zero coverage, color emerges with the ratio of color velocity to coverage velocity.
    const a = (v0[v + 1] as number) / dw;
    const b = (v0[v + 2] as number) / dw;
    pair[0] = (v0[v] as number) / dw;
    pair[1] = Math.hypot(a, b);
    if (width === 5) pair[4] = (v0[v + 3] as number) / dw;
    if (pair[1] > 0) startHue(pair, Math.atan2(b, a), width);
    if (pair[width + 3] === 0)
      for (let i = 0; i < width; i++) if (i !== 3) pair[width + i] = pair[i] as number;
  }
  if (w === 0) return;
  const a = (x0[x + 1] as number) / w;
  const b = (x0[x + 2] as number) / w;
  const da = ((v0[v + 1] as number) - dw * a) / w;
  const db = ((v0[v + 2] as number) - dw * b) / w;
  const chroma = Math.hypot(a, b);
  rates[0] = ((v0[v] as number) - dw * (pair[0] as number)) / w;
  pair[1] = chroma;
  if (width === 5) rates[4] = ((v0[v + 3] as number) - dw * (pair[4] as number)) / w;
  // What is left of five numbers' `(a, b)` once it canceled is roundoff, with no direction to keep.
  if (width === 5 ? chroma >= CANCEL : chroma > 0) {
    startHue(pair, Math.atan2(b, a), width);
    const cos = a / chroma;
    const sin = b / chroma;
    rates[1] = da * cos + db * sin;
    rates[2] = (db * cos - da * sin) / chroma;
  } else if (da !== 0 || db !== 0) {
    startHue(pair, Math.atan2(db, da), width);
    rates[1] = Math.hypot(da, db);
  }
}

/** Applies drift settle in hue coordinates, then stores the accepted velocity in OKLab. */
export const releaseLch: ReleaseVelocity = (law, value, velocity) =>
  releaseHue(4, law, value, velocity);
export const releaseInk: ReleaseVelocity = (law, value, velocity) =>
  releaseHue(5, law, value, velocity);

export const releaseRatesLch = (value: number[], velocity: number[]): Float64Array =>
  launchRates(4, value, velocity, new Float64Array(8));
export const releaseRatesInk = (value: number[], velocity: number[]): Float64Array =>
  launchRates(5, value, velocity, new Float64Array(10));

function launchRates(
  width: number,
  value: number[],
  velocity: number[],
  pair: Float64Array,
): Float64Array {
  const rates = new Float64Array(width);
  motionPair(width, value, 0, value, 0, pair);
  startRates(pair, rates, value, 0, velocity, 0, width);
  return rates;
}

function releaseHue(
  width: number,
  law: readonly number[],
  value: number[],
  velocity: number[],
): number[] {
  const pair = new Float64Array(2 * width);
  const rates = launchRates(width, value, velocity, pair);
  const kept = velocityFor(law, Array.from(rates));
  if (kept.every((rate, i) => rate === rates[i])) return velocity;
  const [dL, dC, dh, dw, dHeld = 0] = kept as [number, number, number, number, number?];
  const [L, C, h, w] = Array.from(pair.subarray(0, 4)) as [number, number, number, number];
  const a = Math.cos(h);
  const b = Math.sin(h);
  const dA = (dC * a - C * dh * b) * w + C * a * dw;
  const dB = (dC * b + C * dh * a) * w + C * b * dw;
  const light = dL * w + L * dw;
  return width === 4
    ? [light, dA, dB, dw]
    : [light, dA, dB, dHeld * w + (pair[4] as number) * dw, dw];
}

/** Hue motion on the compact OKLab and packed ink forms, respectively. */
export const closedLch: ClosedIn = (...args) => solveLch(4, ...args);
export const closedInk: ClosedIn = (...args) => solveLch(5, ...args);

/**
 * `closed` for a stretch of a color traveling round the hue, as `ink` does: its ends and velocity,
 * premultiplied OKLab as the patch keeps them, moved into `[L, C, h, w]`, with the chroma an ink pose
 * holds as a fifth axis, solved there axis by axis, and the position and velocity moved back into
 * `xo` and `vo`. A tween that has made no progress stands at its start's own numbers, whatever hue
 * a gray start borrows once it moves. A spring heads round the hue the short way from where
 * the stretch starts, so a retarget bends the path rather than restarting it, and one that
 * overshoots its target overshoots in hue too. A glide comes to rest `v·τ` along each
 * axis, so it coasts round the hue rather than off along a tangent.
 */
function solveLch(
  width: number,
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
  _form?: number,
): boolean {
  // An easing can probe another hue-space motion before this stretch has read its ends.
  const { pair: p, rates, rest, xs, vs } = scratch.take();
  try {
    motionPair(width, x0, x, to, g, p);
    if (law[0] !== EASED) startRates(p, rates, x0, x, v0, v, width);
    let goal: Float64Array = p;
    let o = width;
    if (law[0] === COAST) {
      const tau = law[2] as number;
      for (let i = 0; i < width; i++) rest[i] = (p[i] as number) + (rates[i] as number) * tau;
      goal = rest;
      o = 0;
    }
    const drift = law[0] === DRIFT;
    const landed = closed(
      law,
      ease,
      width,
      at,
      ms,
      p,
      0,
      rates,
      0,
      goal,
      o,
      t,
      xs,
      vs,
      undefined,
      0,
      !drift,
      measure,
    );
    const still = drift ? law[1] !== 0 && rates.every((rate) => rate === 0) : landed;
    const exactEnd = measure === undefined && still && o === width;
    if (exactEnd && !(law[0] === EASED && slope.now && backward.now && progress(t, at, ms) === 1)) {
      for (let i = 0; i < width; i++) {
        xo[i] = to[g + i] as number;
        vo[i] = 0;
      }
      return true;
    }
    const nL = xs[0] as number;
    const nC = xs[1] as number;
    const nh = xs[2] as number;
    const nw = xs[3] as number;
    const cos = Math.cos(nh);
    const sin = Math.sin(nh);
    const a = nC * cos;
    const b = nC * sin;
    const rL = vs[0] as number;
    const rC = vs[1] as number;
    const rh = vs[2] as number;
    const rw = vs[3] as number;
    xo[0] = nL * nw;
    xo[1] = a * nw;
    xo[2] = b * nw;
    xo[width - 1] = nw;
    vo[0] = rL * nw + nL * rw;
    vo[1] = (rC * cos - nC * rh * sin) * nw + a * rw;
    vo[2] = (rC * sin + nC * rh * cos) * nw + b * rw;
    vo[width - 1] = rw;
    if (width === 5) {
      // Past gray the way turns to the opposite hue, which the chroma shown there does not go below 0 for.
      const held = xs[4] as number;
      const sign = held < 0 ? -1 : 1;
      xo[3] = sign * held * nw;
      vo[3] = sign * ((vs[4] as number) * nw + held * rw);
    }
    if (exactEnd) {
      for (let i = 0; i < width; i++) xo[i] = to[g + i] as number;
    } else if (law[0] === EASED && left(ease as Curve, progress(t, at, ms)) === 1)
      for (let i = 0; i < width; i++) xo[i] = x0[x + i] as number;
    return still;
  } finally {
    scratch.give();
  }
}
