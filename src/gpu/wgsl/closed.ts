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
import { MOTION_CURVE } from '../anchors.js';
import { KEY_ANGLE_WGSL } from './angle.js';
import { EASING_WGSL, MOTION_EASING_WGSL } from './easing.js';
import { literal } from './literal.js';

/**
 * What a law has moved by, in terms that never subtract one number from another near it, which would
 * leave an f32 nothing of a small move. Each goes by series below 1, whose first term left out is
 * under 3e-8.
 *
 * - `blits_phi(z)`: (1 - exp(-z)) / z, so that `blits_decay(z)` is exp(-z) - 1.
 * - `blits_psi(z)`: (1 - (1 + z) exp(-z)) / z^2, the integral of s exp(-zs) over 0..1.
 * - `blits_sag(x)`: 1 - sin(x) / x.
 */
const DECAY_WGSL = /* wgsl */ `
fn blits_phi(z: f32) -> f32 {
  if (z >= 1.0) { return (1.0 - exp(-z)) / z; }
  var phi = 1.0;
  for (var n = 10.0; n > 1.5; n -= 1.0) { phi = 1.0 - z / n * phi; }
  return phi;
}
fn blits_decay(z: f32) -> f32 { return -z * blits_phi(z); }
fn blits_psi(z: f32) -> f32 {
  if (z >= 1.0) { return (1.0 - (1.0 + z) * exp(-z)) / (z * z); }
  var term = 1.0;
  var psi = 0.5;
  for (var n = 1.0; n < 9.5; n += 1.0) {
    term *= -z / n;
    psi += term / (n + 2.0);
  }
  return psi;
}
fn blits_sag(x: f32) -> f32 {
  if (x >= 1.0) { return 1.0 - sin(x) / x; }
  let q = x * x;
  return q / 6.0 * (1.0 - q / 20.0 * (1.0 - q / 42.0 * (1.0 - q / 72.0)));
}`;

/** A critically damped spring of `w0`, for the law and for a bounded glide past its edge. */
const SPRUNG_WGSL = /* wgsl */ `
fn blits_sprung(w0: f32, y0: f32, v0: f32, t: f32) -> vec3f {
  let z = w0 * t;
  let e = exp(-z);
  let b = v0 + w0 * y0;
  let y = e * (y0 + b * t);
  return vec3f(y, e * b - w0 * y, v0 * t * e - y0 * z * z * blits_psi(z));
}`;

/**
 * Each law of `closed()` in `src/values/motion/laws/closed.ts` on one axis, as a WGSL function of `t` seconds since
 * release giving `vec3f(y, dy, moved)`: the distance still to go, its rate, and `y - y0`, how far it
 * has come, which `y` alone has rounded away early on. Each reads the law's
 * constants at `values[k + 2u .. k + 4u]`, as `k1, k2, k3` sit in `[form, settle, k1, k2, k3]`.
 */
const UNDER_WGSL = /* wgsl */ `
fn blits_closed_under(k: u32, y0: f32, v0: f32, t: f32) -> vec3f {
  let zeta = values[k + 2u];
  let w0 = values[k + 3u];
  let wd = values[k + 4u];
  let z = zeta * w0 * t;
  let e = exp(-z);
  let c = cos(wd * t);
  let s = sin(wd * t);
  let b = (v0 + zeta * w0 * y0) / wd;
  let y = e * (y0 * c + b * s);
  // e (cos + z sin(x) / x) - 1 at x = wd t, less the critical spring's own share and the cosine's.
  let half = sin(0.5 * wd * t);
  let lost = z * z * blits_psi(z) + e * (2.0 * half * half + z * blits_sag(wd * t));
  let moved = v0 / wd * e * s - y0 * lost;
  return vec3f(y, -zeta * w0 * y + e * wd * (b * c - y0 * s), moved);
}`;

const CRITICAL_WGSL = /* wgsl */ `
fn blits_closed_critical(k: u32, y0: f32, v0: f32, t: f32) -> vec3f {
  return blits_sprung(values[k + 3u], y0, v0, t);
}`;

const OVER_WGSL = /* wgsl */ `
fn blits_closed_over(k: u32, y0: f32, v0: f32, t: f32) -> vec3f {
  let r1 = values[k + 2u];
  let r2 = values[k + 3u];
  let a = -r1 * t;
  let z = (r1 - r2) * t;
  let e = exp(-a);
  let phi = blits_phi(z);
  let c = v0 - r1 * y0;
  let y = e * (y0 + c * t * phi);
  let lost = a * a * blits_psi(a) + e * a * z * (phi - blits_psi(z));
  return vec3f(y, r1 * y + c * exp(r2 * t), v0 * t * phi * e - y0 * lost);
}`;

const COAST_WGSL = /* wgsl */ `
fn blits_closed_coast(k: u32, y0: f32, v0: f32, t: f32) -> vec3f {
  let z = t / values[k + 2u];
  let e = exp(-z);
  return vec3f(y0 * e, v0 * e, y0 * blits_decay(z));
}`;

const DRIFT_WGSL = /* wgsl */ `
fn blits_closed_drift(k: u32, y0: f32, v0: f32, t: f32) -> vec3f {
  return vec3f(y0 + v0 * t, v0, v0 * t);
}`;

/** A length-settled run is already at rest on release according to the CPU law. */
export const LENGTH_SETTLED = 2 ** 21;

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

/** `solveBound`, from `y0` off its goal, on the branch and with the crossing time the row gives. */
const BOUND_WGSL = /* wgsl */ `
fn blits_closed_bound(k: u32, branch: u32, cross: vec2f, y0: f32, v0: f32, t: f32, elapsed: vec2f, flags: u32) -> vec3f {
  let tau = values[k + 2u];
  let e = exp(-t / tau);
  if (branch == ${Branch.COAST}u) { return vec3f(y0 * e, v0 * e, y0 * blits_decay(t / tau)); }
  let w0 = values[k + 3u];
  if (branch == ${Branch.BACK}u) { return blits_sprung(w0, y0, v0, t); }
  let since = blits_apart(elapsed.x, elapsed.y, cross.x, cross.y, flags);
  if (since < 0.0) {
    let moved = -v0 * tau * blits_decay(t / tau);
    return vec3f(y0 + moved, v0 * e, moved);
  }
  if (values[k + 4u] == ${STOP}.0) { return vec3f(0.0, 0.0, -y0); }
  let past = blits_sprung(w0, 0.0, v0 * exp(-(cross.x / 1000.0) / tau), since / 1000.0);
  return vec3f(past.xy, past.x - y0);
}`;

/** A law's WGSL for a stretch of `n` axes, or why the GPU leaves the law on the CPU. */
type LawCode =
  | { readonly code: (n: number, turn?: number) => { helpers: string[]; body: string } }
  | { readonly why: string };

/** Row offset of the release residual, after the per-axis values. */
export const releaseLowAt = (form: Form, n: number, turned = false): number =>
  3 + (form === EASED ? (turned ? 6 : 3) : form === BOUND ? 5 : 4) * n;

/**
 * A stretch's numbers on axis `a`, as `putRun` lays them, `persub[r ..]` holding its release time,
 * flags and ms first.
 */
const placesOf = (n: number) => ({
  x0: `persub[r + 3u + a]`,
  v0: `persub[r + ${3 + n}u + a]`,
  to: `persub[r + ${3 + 2 * n}u + a]`,
  y0: `persub[r + ${3 + 3 * n}u + a]`,
  cross: `vec2f(persub[r + ${3 + 4 * n}u + a], persub[r + ${releaseLowAt(BOUND, n) + 1}u + a])`,
});

const easedLaw = (n: number, turn?: number) => {
  const { x0, v0, to } = placesOf(n);
  const turned = turn !== undefined;
  return {
    helpers: [EASING_WGSL, MOTION_EASING_WGSL, ...(turned ? [KEY_ANGLE_WGSL] : [])],
    body: [
      `let ms = vec2f(persub[r + 2u], persub[r + ${releaseLowAt(EASED, n, turned) + 1}u]);`,
      'let u = elapsed.x / ms.x;',
      'var eased = 1.0;',
      // Before its release it stands at its start, whatever the easing gives at 0.
      `if (elapsed.x < 0.0) { eased = 0.0; } else if (blits_apart(elapsed.x, elapsed.y, ms.x, ms.y, motion_flags) < 0.0) { eased = blits_motion_ease(k + ${MOTION_CURVE}u, u, elapsed, ms, motion_flags); }`,
      `for (var a = 0u; a < ${n}u; a++) {`,
      ...(turned
        ? [
            `if (eased == 0.0) { x[a] = persub[r + ${3 + 4 * n}u + a]; }`,
            `else if (eased == 1.0) { x[a] = persub[r + ${3 + 5 * n}u + a]; }`,
            'else {',
            `  let turn = vec2f(${literal(turn)}, ${literal(turn - Math.fround(turn))});`,
            `  let origin = vec2f(${x0}, ${v0});`,
            `  let to = vec2f(${to}, persub[r + ${3 + 3 * n}u + a]);`,
            '  let travel = blits_diff(to, origin, motion_flags);',
            '  let offset = blits_diff(origin, -blits_scale_time(travel, vec2f(eased, 0.0), motion_flags), motion_flags);',
            '  let times = floor(offset.x / turn.x + 0.5);',
            '  let local = blits_diff(offset, blits_scale_time(turn, vec2f(times, 0.0), motion_flags), motion_flags);',
            '  x[a] = blits_keys_angle(local.x + local.y, turn.x);',
            '}',
          ]
        : [
            `  let goal = ${to}; let origin = ${x0};`,
            '  if (eased == 0.0) { x[a] = origin; }',
            '  else if (eased == 1.0) { x[a] = goal; }',
            '  else if ((origin < 0.0) != (goal < 0.0)) {',
            '    x[a] = fma(goal, eased, origin * (1.0 - eased));',
            '  } else if (eased <= 0.5) { x[a] = fma(goal - origin, eased, origin); }',
            '  else { x[a] = fma(origin - goal, 1.0 - eased, goal); }',
          ]),
      '}',
    ].join(' '),
  };
};

/**
 * A law solved as a distance, its rate and how far it has come, `solve` setting `yd` from them at
 * release. A place is taken from whichever end of the stretch is nearer, so neither end's own size
 * rounds away a small step from it.
 */
const solved =
  (helper: string, solve: (at: ReturnType<typeof placesOf>) => string) => (n: number) => {
    const at = placesOf(n);
    return {
      helpers: [DECAY_WGSL, SPRUNG_WGSL, helper],
      body: [
        'let dt = max(0.0, elapsed.x) / 1000.0;',
        'let by = values[k + 1u];',
        'let length = by < 0.0;',
        'let settle = abs(by);',
        'var still = settle > 0.0;',
        'var far = 0.0;',
        'var fast = 0.0;',
        `for (var a = 0u; a < ${n}u; a++) {`,
        `let goal = ${at.to};`,
        `let origin = ${at.x0};`,
        `var yd = vec3f(${at.y0}, ${at.v0}, 0.0);`,
        'x[a] = origin;',
        solve(at),
        'if (dt > 0.0) { x[a] = select(goal + yd.x, origin + yd.z, abs(yd.z) < abs(yd.x)); }',
        'far += yd.x * yd.x;',
        'fast += yd.y * yd.y;',
        'if (!length && (abs(yd.x) > settle || abs(yd.y) > settle)) { still = false; }',
        '}',
        `if (length) {
          if (dt == 0.0) { still = (u32(persub[r + 1u]) & ${LENGTH_SETTLED}u) != 0u; }
          else if (sqrt(far) > settle || sqrt(fast) > settle) { still = false; }
        }`,
        `if (still) { for (var a = 0u; a < ${n}u; a++) { x[a] = ${at.to}; } }`,
      ].join(' '),
    };
  };

const sprung = (name: string, helper: string) => ({
  code: solved(
    helper,
    ({ y0, v0 }) => `if (dt > 0.0) { yd = blits_closed_${name}(k, ${y0}, ${v0}, dt); }`,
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
      ({ y0, v0, cross }) =>
        `yd = blits_closed_bound(k, (u32(persub[r + 1u]) >> (${BRANCH_SHIFT}u + 2u * a)) & 3u, ${cross}, ${y0}, ${v0}, dt, select(elapsed, vec2f(0.0), elapsed.x < 0.0), motion_flags); `,
    ),
  },
  [REFLECT]: { why: 'its bounds reflect a coast, which the GPU does not' },
};

/**
 * WGSL setting `x`, an `array<f32, n>`, to a stretch of a law at voice time `t`, as `closed()`
 * does: the stretch is `persub[r ..]` as `putRun` lays it,
 * the law's numbers sit from `values[k]`, a tween's curve after the second-anchor time at `values[k + 8u]`.
 */
export const lawOf = (form: Form): LawCode => LAWS[form];
