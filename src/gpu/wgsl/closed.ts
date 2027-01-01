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
fn blits_sprung(w0: f32, y0: f32, v0: f32, t: f32) -> vec4f {
  let z = w0 * t;
  let e = exp(-z);
  let b = v0 + w0 * y0;
  let y = e * (y0 + b * t);
  let moved = v0 * t * e - y0 * z * z * blits_psi(z);
  let slowed = v0 * blits_decay(z) - e * z * b;
  return vec4f(y, e * b - w0 * y, moved, slowed);
}`;

/**
 * Each law of `closed()` in `src/values/motion/laws/closed.ts` on one axis, as a WGSL function of `t` seconds since
 * release giving `vec4f(y, dy, moved, slowed)`: distance, speed, and their changes since release.
 * The changes keep the progress the absolute values round away early on. Each reads the law's
 * constants at `values[k + 2u .. k + 4u]`, as `k1, k2, k3` sit in `[form, settle, k1, k2, k3]`.
 */
const UNDER_WGSL = /* wgsl */ `
fn blits_closed_under(k: u32, y0: f32, v0: f32, t: f32) -> vec4f {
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
  let slowed = v0 * (blits_decay(z) - 2.0 * e * half * half) -
    e * (wd * y0 + zeta * w0 * b) * s;
  return vec4f(y, -zeta * w0 * y + e * wd * (b * c - y0 * s), moved, slowed);
}`;

const CRITICAL_WGSL = /* wgsl */ `
fn blits_closed_critical(k: u32, y0: f32, v0: f32, t: f32) -> vec4f {
  return blits_sprung(values[k + 3u], y0, v0, t);
}`;

const OVER_WGSL = /* wgsl */ `
fn blits_closed_over(k: u32, y0: f32, v0: f32, t: f32) -> vec4f {
  let r1 = values[k + 2u];
  let r2 = values[k + 3u];
  let a = -r1 * t;
  let z = (r1 - r2) * t;
  let e = exp(-a);
  let phi = blits_phi(z);
  let c = v0 - r1 * y0;
  let y = e * (y0 + c * t * phi);
  let lost = a * a * blits_psi(a) + e * a * z * (phi - blits_psi(z));
  let moved = v0 * t * phi * e - y0 * lost;
  let slowed = r1 * moved + c * blits_decay(-r2 * t);
  return vec4f(y, r1 * y + c * exp(r2 * t), moved, slowed);
}`;

const COAST_WGSL = /* wgsl */ `
fn blits_closed_coast(k: u32, y0: f32, v0: f32, t: f32) -> vec4f {
  let z = t / values[k + 2u];
  let e = exp(-z);
  let decay = blits_decay(z);
  return vec4f(y0 * e, v0 * e, y0 * decay, v0 * decay);
}`;

const DRIFT_WGSL = /* wgsl */ `
fn blits_closed_drift(k: u32, y0: f32, v0: f32, t: f32) -> vec4f {
  return vec4f(y0 + v0 * t, v0, v0 * t, 0.0);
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

/** `solveBound`, from `y0` off its goal, on the branch and with the crossing time the row gives. */
const BOUND_WGSL = /* wgsl */ `
fn blits_closed_bound(k: u32, branch: u32, cross: vec2f, y0: f32, v0: f32, t: f32, elapsed: vec2f, flags: u32) -> vec4f {
  let tau = values[k + 2u];
  let z = t / tau;
  let e = exp(-z);
  if (branch == ${Branch.COAST}u) {
    let decay = blits_decay(z);
    return vec4f(y0 * e, v0 * e, y0 * decay, v0 * decay);
  }
  let w0 = values[k + 3u];
  if (branch == ${Branch.BACK}u) { return blits_sprung(w0, y0, v0, t); }
  let since = blits_apart(elapsed.x, elapsed.y, cross.x, cross.y, flags);
  if (since < 0.0) {
    let decay = blits_decay(z);
    let moved = -v0 * tau * decay;
    return vec4f(y0 + moved, v0 * e, moved, v0 * decay);
  }
  if (values[k + 4u] == ${STOP}.0) { return vec4f(0.0, 0.0, -y0, -v0); }
  let coasting = (cross.x / 1000.0) / tau;
  let past = blits_sprung(w0, 0.0, v0 * exp(-coasting), since / 1000.0);
  return vec4f(past.xy, past.x - y0, past.w + v0 * blits_decay(coasting));
}`;

/** A law's WGSL for a stretch of `n` axes, or why the GPU leaves the law on the CPU. */
type LawCode =
  | { readonly code: (n: number, turn?: number) => { helpers: string[]; body: string } }
  | { readonly why: string };

/** Row offset of the distance and speed margins, after distances and crossing times. */
export const marginsAt = (form: Form, n: number): number => 3 + (form === BOUND ? 5 : 4) * n;

/** Row offset of the release residual, after the per-axis values and the settle data. */
export const releaseLowAt = (form: Form, n: number, turned = false): number =>
  form === EASED ? 3 + (turned ? 6 : 3) * n : marginsAt(form, n) + Math.max(4, 2 * n);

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

// The moving solver's release values stay untouched. Use its change near the release
// threshold; when the release is far outside it, use the current absolute value to avoid
// cancellation between a large initial margin and a large return toward the goal.
const SETTLE_WGSL = /* wgsl */ `
fn blits_axis_margin(origin: f32, at: f32, moved: f32, margin: f32, settle: f32) -> bool {
  if (abs(origin) > 2.0 * settle || abs(origin) < 0.5 * settle) { return abs(at) <= settle; }
  let signed = select(-moved, moved, origin >= 0.0);
  let change = select(-signed - 2.0 * abs(origin), signed, (origin >= 0.0) == (at >= 0.0));
  return margin + change <= 0.0;
}

fn blits_length_change(origin: f32, at: f32, moved: f32, scale: f32, relative: bool) -> f32 {
  if (relative) {
    let change = moved / scale;
    return change * (2.0 * (origin / scale) + change);
  }
  let value = at / scale;
  return value * value;
}
`;

/** A law solved as distance and speed plus their changes from the authored release. */
const solved =
  (form: Form, helper: string, solve: (at: ReturnType<typeof placesOf>) => string) =>
  (n: number) => {
    const at = placesOf(n);
    return {
      helpers: [DECAY_WGSL, SPRUNG_WGSL, SETTLE_WGSL, helper],
      body: [
        'let dt = max(0.0, elapsed.x) / 1000.0;',
        'let by = values[k + 1u];',
        'let length = by < 0.0;',
        'let settle = abs(by);',
        `let margins = r + ${marginsAt(form, n)}u;`,
        'var still = settle > 0.0;',
        'var far = 0.0;',
        'var fast = 0.0;',
        'var distance_margin = 0.0; var speed_margin = 0.0;',
        'var distance_scale = settle; var speed_scale = settle;',
        'var distance_relative = false; var speed_relative = false;',
        'if (length) {',
        '  distance_margin = persub[margins]; speed_margin = persub[margins + 1u];',
        '  distance_scale = persub[margins + 2u]; speed_scale = persub[margins + 3u];',
        '  let ds = settle / distance_scale; let vs = settle / speed_scale;',
        '  distance_relative = distance_margin <= 3.0 * ds * ds;',
        '  speed_relative = speed_margin <= 3.0 * vs * vs;',
        '  distance_scale = select(settle, distance_scale, distance_relative);',
        '  speed_scale = select(settle, speed_scale, speed_relative);',
        '}',
        `for (var a = 0u; a < ${n}u; a++) {`,
        `let goal = ${at.to};`,
        `let origin = ${at.x0};`,
        `var release = vec2f(${at.y0}, ${at.v0});`,
        'var yd = vec4f(release, 0.0, 0.0);',
        'x[a] = origin;',
        solve(at),
        'if (dt > 0.0) { x[a] = select(goal + yd.x, origin + yd.z, abs(yd.z) < abs(yd.x)); }',
        'if (length) {',
        '  far += blits_length_change(release.x, yd.x, yd.z, distance_scale, distance_relative);',
        '  fast += blits_length_change(release.y, yd.y, yd.w, speed_scale, speed_relative);',
        '} else if (still &&',
        `  (!blits_axis_margin(release.x, yd.x, yd.z, persub[margins + a], settle) ||
            !blits_axis_margin(release.y, yd.y, yd.w, persub[margins + ${n}u + a], settle))) { still = false; }`,
        '}',
        'if (length) {',
        '  still = select(far <= 1.0, distance_margin + far <= 0.0, distance_relative) &&',
        '          select(fast <= 1.0, speed_margin + fast <= 0.0, speed_relative);',
        '}',
        `if (still) { for (var a = 0u; a < ${n}u; a++) { x[a] = ${at.to}; } }`,
      ].join(' '),
    };
  };

const sprung = (form: Form, name: string, helper: string) => ({
  code: solved(
    form,
    helper,
    ({ y0, v0 }) => `if (dt > 0.0) { yd = blits_closed_${name}(k, ${y0}, ${v0}, dt); }`,
  ),
});

/** What the GPU does with each law the CPU has: one added there has no entry here until it is answered for. */
const LAWS: Record<Form, LawCode> = {
  [UNDER]: sprung(UNDER, 'under', UNDER_WGSL),
  [CRITICAL]: sprung(CRITICAL, 'critical', CRITICAL_WGSL),
  [OVER]: sprung(OVER, 'over', OVER_WGSL),
  [COAST]: sprung(COAST, 'coast', COAST_WGSL),
  [DRIFT]: sprung(DRIFT, 'drift', DRIFT_WGSL),
  [EASED]: { code: easedLaw },
  [BOUND]: {
    code: solved(
      BOUND,
      BOUND_WGSL,
      ({ cross }) => `
        let branch = (u32(persub[r + 1u]) >> (${BRANCH_SHIFT}u + 2u * a)) & 3u;
        let crossing = ${cross};
        if (branch == ${Branch.CROSS}u && all(crossing == vec2f(0.0)) && values[k + 4u] == ${STOP}.0) {
          release = vec2f(0.0);
          yd = vec4f(0.0);
          x[a] = goal;
        } else {
          yd = blits_closed_bound(k, branch, crossing, release.x, release.y, dt,
            select(elapsed, vec2f(0.0), elapsed.x < 0.0), motion_flags);
        }
      `,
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
