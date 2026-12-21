import {
  BOUND,
  COAST,
  CRITICAL,
  DRIFT,
  EASED,
  OVER,
  STOP,
  UNDER,
} from '../../values/motion/laws/closed.js';
import { type Form, REFLECT } from '../../values/motion/laws/forms.js';
import { SECOND_TIME } from '../anchors.js';
import { EASING_WGSL } from './easing.js';

/**
 * Each law of `closed()` in `src/values/motion/laws/closed.ts` on one axis, as a WGSL function of `t` seconds since
 * release giving `vec2f(y, dy)`: the distance still to go and its rate. Each reads the law's
 * constants at `values[k + 2u .. k + 4u]`, as `k1, k2, k3` sit in `[form, settle, k1, k2, k3]`.
 */
const UNDER_WGSL = /* wgsl */ `
fn blits_closed_under(k: u32, y0: f32, v0: f32, t: f32) -> vec2f {
  let zeta = values[k + 2u];
  let w0 = values[k + 3u];
  let wd = values[k + 4u];
  let e = exp(-zeta * w0 * t);
  let c = cos(wd * t);
  let s = sin(wd * t);
  let b = (v0 + zeta * w0 * y0) / wd;
  let y = e * (y0 * c + b * s);
  return vec2f(y, -zeta * w0 * y + e * wd * (b * c - y0 * s));
}`;

const CRITICAL_WGSL = /* wgsl */ `
fn blits_closed_critical(k: u32, y0: f32, v0: f32, t: f32) -> vec2f {
  let w0 = values[k + 3u];
  let e = exp(-w0 * t);
  let b = v0 + w0 * y0;
  let y = e * (y0 + b * t);
  return vec2f(y, e * b - w0 * y);
}`;

const OVER_WGSL = /* wgsl */ `
fn blits_closed_over(k: u32, y0: f32, v0: f32, t: f32) -> vec2f {
  let r1 = values[k + 2u];
  let r2 = values[k + 3u];
  let z = (r1 - r2) * t;
  // (1 - exp(-z)) / z, by its series below 1, where the subtraction cancels the exponential's bits:
  // through z^9 / 10!, the first term left out is under 3e-8.
  var phi = 1.0;
  if (z < 1.0) {
    for (var k = 10.0; k > 1.5; k -= 1.0) {
      phi = 1.0 - z / k * phi;
    }
  } else {
    phi = (1.0 - exp(-z)) / z;
  }
  let c = v0 - r1 * y0;
  let y = exp(r1 * t) * (y0 + c * t * phi);
  return vec2f(y, r1 * y + c * exp(r2 * t));
}`;

const COAST_WGSL = /* wgsl */ `
fn blits_closed_coast(k: u32, y0: f32, v0: f32, t: f32) -> vec2f {
  let tau = values[k + 2u];
  let e = exp(-t / tau);
  return vec2f(y0 * e, v0 * e);
}`;

const DRIFT_WGSL = /* wgsl */ `
fn blits_closed_drift(k: u32, y0: f32, v0: f32, t: f32) -> vec2f {
  return vec2f(y0 + v0 * t, v0);
}`;

/** Where a row's flags word carries each axis's `Branch`, two bits an axis from this bit. */
export const BRANCH_SHIFT = 4;

/** Which way `solveBound` goes on an axis, decided on the CPU in f64 as `solveBound` decides it. */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package; see `Row`
export const enum Branch {
  /** The coast stops inside the bounds. */
  COAST = 0,
  /** Let go past an edge, it springs back at once. */
  BACK = 1,
  /** It coasts until it crosses an edge and springs back from there. */
  CROSS = 2,
}

/** `solveBound`, from `x0` toward `goal`, on the branch the row's flags give. */
const BOUND_WGSL = /* wgsl */ `
fn blits_closed_bound(k: u32, branch: u32, x0: f32, goal: f32, v0: f32, t: f32) -> vec2f {
  let tau = values[k + 2u];
  let y0 = x0 - goal;
  if (branch == ${Branch.COAST}u) {
    let e = exp(-t / tau);
    return vec2f(y0 * e, v0 * e);
  }
  let w0 = values[k + 3u];
  if (branch == ${Branch.BACK}u) {
    let e = exp(-w0 * t);
    let b = v0 + w0 * y0;
    let y = e * (y0 + b * t);
    return vec2f(y, e * b - w0 * y);
  }
  let left = 1.0 + y0 / (v0 * tau);
  if (!(left > 0.0) || t < -tau * log(left)) {
    let e = exp(-t / tau);
    return vec2f(y0 + v0 * tau * (1.0 - e), v0 * e);
  }
  if (values[k + 4u] == ${STOP}.0) { return vec2f(0.0, 0.0); }
  let s = t + tau * log(left);
  let vc = v0 * left;
  let e = exp(-w0 * s);
  return vec2f(e * vc * s, e * vc * (1.0 - w0 * s));
}`;

/** A law's WGSL for a stretch of `n` axes, or why the GPU leaves the law on the CPU. */
type LawCode =
  | { readonly code: (n: number) => { helpers: string[]; body: string } }
  | { readonly why: string };

/**
 * A stretch's release position, velocity and goal on axis `a`, `persub[r ..]` holding its release
 * time, flags and ms first.
 */
const placesOf = (n: number) => ({
  x0: `persub[r + 3u + a]`,
  v0: `persub[r + ${3 + n}u + a]`,
  to: `persub[r + ${3 + 2 * n}u + a]`,
});

const easedLaw = (n: number) => {
  const { x0, to } = placesOf(n);
  return {
    helpers: [EASING_WGSL],
    body: [
      'let u = max(0.0, t - persub[r]) / persub[r + 2u];',
      'var eased = 1.0;',
      `if (u < 1.0) { eased = blits_ease(k + ${SECOND_TIME + 1}u, u); }`,
      `for (var a = 0u; a < ${n}u; a++) {`,
      `  let goal = ${to}; let origin = ${x0};`,
      '  if (eased == 0.0) { x[a] = origin; }',
      '  else if (eased == 1.0) { x[a] = goal; }',
      '  else if ((origin < 0.0) != (goal < 0.0)) {',
      '    x[a] = fma(goal, eased, origin * (1.0 - eased));',
      '  } else if (eased <= 0.5) { x[a] = fma(goal - origin, eased, origin); }',
      '  else { x[a] = fma(origin - goal, 1.0 - eased, goal); }',
      '}',
    ].join(' '),
  };
};

/** A law solved as a distance and its rate, `solve` setting `yd` from them at release. */
const solved =
  (helper: string, solve: (at: ReturnType<typeof placesOf>) => string) => (n: number) => {
    const at = placesOf(n);
    return {
      helpers: [helper],
      body: [
        'let dt = max(0.0, t - persub[r]) / 1000.0;',
        'let by = values[k + 1u];',
        'let length = by < 0.0;',
        'let settle = abs(by);',
        'var still = settle > 0.0;',
        'var far = 0.0;',
        'var fast = 0.0;',
        `for (var a = 0u; a < ${n}u; a++) {`,
        `let goal = ${at.to};`,
        `let origin = ${at.x0};`,
        `var yd = vec2f(origin - goal, ${at.v0});`,
        'x[a] = origin;',
        solve(at),
        'far += yd.x * yd.x;',
        'fast += yd.y * yd.y;',
        'if (!length && (abs(yd.x) > settle || abs(yd.y) > settle)) { still = false; }',
        '}',
        'if (length && (sqrt(far) > settle || sqrt(fast) > settle)) { still = false; }',
        `if (still) { for (var a = 0u; a < ${n}u; a++) { x[a] = ${at.to}; } }`,
      ].join(' '),
    };
  };

const sprung = (name: string, helper: string) => ({
  code: solved(
    helper,
    ({ x0, v0 }) =>
      `if (dt > 0.0) { yd = blits_closed_${name}(k, ${x0} - goal, ${v0}, dt); x[a] = goal + yd.x; }`,
  ),
});

/** What the GPU does with each law the CPU has: one added there has no entry here until it is answered for. */
const LAWS: Record<Form, LawCode> = {
  [UNDER]: sprung('under', UNDER_WGSL),
  [CRITICAL]: sprung('critical', CRITICAL_WGSL),
  [OVER]: sprung('over', OVER_WGSL),
  [COAST]: sprung('coast', COAST_WGSL),
  [DRIFT]: sprung('drift', DRIFT_WGSL),
  [EASED]: { code: easedLaw },
  [BOUND]: {
    code: solved(
      BOUND_WGSL,
      ({ x0, v0 }) =>
        `yd = blits_closed_bound(k, (u32(persub[r + 1u]) >> (${BRANCH_SHIFT}u + 2u * a)) & 3u, ${x0}, goal, ${v0}, dt); if (dt > 0.0) { x[a] = goal + yd.x; }`,
    ),
  },
  [REFLECT]: { why: 'its bounds reflect a coast, which the GPU does not' },
};

/**
 * WGSL setting `x`, an `array<f32, n>`, to a stretch of a law at voice time `t`, as `closed()`
 * does: the stretch is `persub[r ..]` (release time, flags, ms, then `x0`, `v0` and `to` per axis),
 * the law's numbers sit from `values[k]`, a tween's curve after the second-anchor time at `values[k + 6u]`.
 */
export const lawOf = (form: Form): LawCode => LAWS[form];
