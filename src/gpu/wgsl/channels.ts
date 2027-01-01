import { hasStockLerp, lerpNumber, numericOf } from '../../engine/fold/channels.js';
import { axisAt, stockPointwise } from '../../engine/fold/vec/vec.js';
import type { Channel } from '../../types.js';
import {
  ADD_ALPHA_BASE,
  type BlendRule,
  blendRuleOf,
  MODES,
  type Mode,
} from '../../values/color/blend-modes.js';
import { lerpsCoverage } from '../../values/color/color.js';
import { type Coverage, coverageOf } from '../../values/color/coverage.js';
import { type Extreme, extremeOf } from '../../values/color/extremes.js';
import { RGB_WHITE, RGB_ZERO } from '../../values/color/oklab.js';
import { LAB_WGSL } from './lab.js';
import { LERP_LCH_WGSL, LIVE_HUE } from './lch.js';
import { literal } from './literal.js';

/**
 * A channel's WGSL: how many numbers a subject's value takes, its rest, and how a voice's value
 * `v` at weight `w` folds into `acc`. Each snippet works on `array<f32, N>` values named `acc`
 * and `v`, and `fold` assigns `acc`.
 */
export interface ChannelCode {
  readonly axes: number;
  /** A single GPU input number whose CPU value is still an array. */
  readonly oneAxisVector?: boolean;
  readonly rest: readonly number[];
  readonly fold: string;
  /** Converts a running vec3f state per axis to the final scalar axes, before bounds. */
  readonly finish?: (acc: string) => string;
  /** How many numbers a voice's value takes, where that differs from the folded value's `axes`. */
  readonly input?: number;
  /** WGSL declarations `fold` and `lerp` use, each included once in a kernel. */
  readonly helpers?: string | readonly string[];
  /** The channel's bounds, which its folded value is clamped to, as the CPU's `clamp` does. */
  readonly bounds?: readonly [number, number];
  /** Rest values a lone full-weight contribution can be folded away against. */
  readonly maskingRest?: readonly number[];
  /** Where a motion on the channel moves colors with coverage; absent for none. */
  readonly coverage?: Coverage;
  /**
   * The channel's `lerp` on one axis, as a WGSL expression of `x`, `y` and `u`: how a role's members
   * blend, and how keyframes interpolate. Undefined where the GPU has none yet; a role then mixes
   * straight.
   */
  readonly lerp?: string;
  /** The WGSL divisor for a role that averages angles. */
  readonly roleTurn?: string;
  /** A keys segment carries its hue direction in addition to the stop value. */
  readonly keyHue?: 'free' | 'held';
  readonly addTravel?: boolean;
  readonly blend?: 'free' | 'stack';
  /** The full turn deciding each angle segment's direction before its stops are packed. */
  readonly keyTurn?: number;
  /** Whether the constructor vouched for this interpolation function. */
  readonly stockLerp?: boolean;
  /**
   * The channel's `lerp` where its axes do not interpolate apart, as a hue's do not: a WGSL
   * expression of `x` and `y`, each `array<f32, input>`, and `u`. Takes the place of `lerp`.
   */
  readonly lerpAll?: string;
  /** A role's interpolated ordered layer is stored through clipped linear sRGB. */
  readonly ordered?: Extract<BlendRule, { kind: 'stack' }>;
  /** The CPU `lerp` that `lerp` or `lerpAll` ports: a keys track interpolating by any other stays on the CPU. */
  readonly source?: Channel<unknown>['lerp'];
}

/**
 * WGSL setting `out`, an `array<f32, n>`, to arrays `x` and `y` interpolated by `u` as `code`'s
 * `lerp` does, or straight where it has none.
 */
export function lerpWgsl(
  code: ChannelCode | undefined,
  n: number,
  out: string,
  x: string,
  y: string,
  u: string,
): string {
  if (code?.lerpAll !== undefined)
    return `{ let x = ${x}; let y = ${y}; let u = ${u}; ${out} = ${code.lerpAll}; }`;
  return `for (var a = 0u; a < ${n}u; a++) { let x = ${x}[a]; let y = ${y}[a]; let u = ${u}; ${out}[a] = ${code?.lerp ?? STRAIGHT}; }`;
}

export function roleLerpWgsl(code: ChannelCode | undefined, axes: number, into: string): string {
  if (code?.roleTurn === undefined) {
    if (code?.ordered === undefined) return lerpWgsl(code, axes, into, into, 'v', 'w / total');
    const lerp = lerpWgsl(code, axes, into, 'first', 'next', 'w / total');
    return `let first = blits_free_as_color(${into}); let next = blits_free_as_color(v); ${lerp}`;
  }
  return `for (var a = 0u; a < ${axes}u; a++) { ${into}[a] = blits_role_turn(${into}[a], v[a], t, w, ${code.roleTurn}); }`;
}

/** A runner's or channel's `helpers`, as a list. */
export const helpersOf = (h: string | readonly string[] | undefined): readonly string[] =>
  h === undefined ? [] : typeof h === 'string' ? [h] : h;

/** The `lerp` of every rule whose values interpolate as plain numbers. */
const STRAIGHT = 'mix(x, y, u)';

/** Each stock op's fold of one axis `a`, its rest, for a channel of numbers or a `vec` of them. */
const OPS: Record<string, { rest: number; fold: string }> = {
  sum: { rest: 0, fold: 'acc[a] = acc[a] + v[a] * w;' },
  mul: {
    rest: 1,
    fold: 'if (w >= 1.0) { acc[a] *= v[a]; } else { acc[a] *= 1.0 + (v[a] - 1.0) * w; }',
  },
  max: { rest: 0, fold: 'acc[a] = max(acc[a], v[a] * w);' },
};

function stock(op: string, axes: number): ChannelCode {
  const o = OPS[op] as { rest: number; fold: string };
  return {
    axes,
    rest: Array.from({ length: axes }, () => o.rest),
    ...(op === 'max' ? { maskingRest: Array.from({ length: axes }, () => o.rest) } : {}),
    fold: `for (var a = 0u; a < ${axes}u; a++) { ${o.fold} }`,
    lerp: STRAIGHT,
  };
}

/**
 * The WGSL for a channel's rule, or undefined where the GPU has none, or why not where its rule or
 * bounds take a number no f32 literal holds; either way it stays on the CPU.
 */
export function codeFor(channel: Channel<unknown>): ChannelCode | { why: string } | undefined {
  if (channel.clamp !== undefined) return undefined;
  let code: ChannelCode | undefined;
  try {
    code = ruleOf(channel);
    for (const b of channel.bounds ?? []) literal(b);
  } catch (e) {
    if (e instanceof RangeError) return { why: `whose rule takes ${e.message}` };
    throw e;
  }
  if (code === undefined) return undefined;
  const coverage = coverageOf(channel);
  return {
    ...code,
    ...(coverage === null ? {} : { coverage }),
    ...(channel.bounds === undefined ? {} : { bounds: channel.bounds }),
    ...(code.lerp === undefined && code.lerpAll === undefined
      ? {}
      : {
          source: channel.lerp,
          stockLerp:
            hasStockLerp(channel) || channel.lerp === lerpNumber || stockPointwise(channel),
        }),
  };
}

/**
 * `shortWay` in `turns.ts`, into [-turn/2, turn/2) as `Math.round` taking halves up leaves it. The
 * last two lines are not redundant: a compiler may divide by `turn` as a multiply by its f32
 * reciprocal, which puts -180 / 360 a hair below -0.5.
 */
const SHORT_WAY = `fn blits_short_way(d: f32, turn: f32) -> f32 {
  var s = d - turn * floor(d / turn + 0.5);
  if (s >= turn * 0.5) { s = s - turn; }
  if (s < -turn * 0.5) { s = s + turn; }
  return s;
}
fn blits_fold_angle(d: f32, turn: f32, low: f32) -> f32 {
  let whole = floor(d / turn + 0.5);
  let local = fma(-whole, turn, d) - whole * low;
  let side = select(-0.5, 0.5, local >= 0.0);
  let odd = whole + side;
  let edge = fma(-odd, turn, d) - odd * low;
  let exp = i32((bitcast<u32>(d) >> 23u) & 255u) - 127;
  let band = ldexp(1.0, exp - 24);
  if (abs(edge) <= band) { return -turn * 0.5; }
  if (side > 0.0 && edge > 0.0) { return local - turn; }
  if (side < 0.0 && edge < 0.0) { return local + turn; }
  return local;
}
fn blits_role_turn(x: f32, y: f32, wx: f32, wy: f32, turn: f32) -> f32 {
  let x0 = blits_short_way(x, turn);
  let y0 = blits_short_way(y, turn);
  let delta = blits_short_way(y0 - x0, turn);
  let total = wx + wy;
  if (abs(delta) == turn * 0.5) {
    if (wx == wy) { return (x0 + y0) * 0.5; }
    if (wy > wx) { return y0 + blits_short_way(x0 - y0, turn) * (wx / total); }
  }
  return x0 + delta * (wy / total);
}`;

function angleDivisor(turn: number): string {
  if (Math.fround(turn) === 0)
    throw new RangeError(`a turn of ${turn}, which rounds to zero in f32`);
  return literal(turn);
}

function ruleOf(channel: Channel<unknown>): ChannelCode | undefined {
  const n = numericOf(channel);
  if (n?.axes === 0) return undefined;
  const plain = typeof channel.rest === 'number';
  if (n !== undefined && n.turn !== undefined && n.op === 'sum' && n.axes === 1 && plain) {
    const t = angleDivisor(n.turn);
    const low = literal(n.turn - Math.fround(n.turn));
    return {
      axes: 1,
      rest: [0],
      helpers: SHORT_WAY,
      fold: `acc[0] = acc[0] + blits_fold_angle(v[0], ${t}, ${low}) * w;`,
      lerp: `x + blits_short_way(y - x, ${t}) * u`,
      roleTurn: t,
      keyTurn: n.turn,
    };
  }
  if (n?.turns !== undefined) {
    // One turn on every axis, a vec of angles; a vec mixing angles with straight axes stays on the CPU.
    const t0 = n.turns[0] as number;
    if (!(t0 > 0) || n.turns.some((t) => t !== t0) || !Array.isArray(channel.rest))
      return undefined;
    const t = angleDivisor(t0);
    const low = literal(t0 - Math.fround(t0));
    return {
      axes: n.axes,
      oneAxisVector: n.axes === 1,
      rest: (channel.rest as number[]).slice(),
      helpers: SHORT_WAY,
      fold: `for (var a = 0u; a < ${n.axes}u; a++) { acc[a] = acc[a] + blits_fold_angle(v[a], ${t}, ${low}) * w; }`,
      lerp: `x + blits_short_way(y - x, ${t}) * u`,
      roleTurn: t,
      keyTurn: t0,
    };
  }
  if (n !== undefined && n.turn === undefined && n.op in OPS) {
    if (plain || Array.isArray(channel.rest)) {
      const rule = { ...stock(n.op, n.axes), oneAxisVector: n.axes === 1 && !plain };
      return lerpsCoverage(channel)
        ? { ...rule, helpers: LAB_LERP_WGSL, lerpAll: 'blits_lerp_lab(x, y, u)' }
        : rule;
    }
  }
  const blend = blendRuleOf(channel);
  if (blend !== undefined) return blended(blend);
  if (plain) {
    const extreme = extremeOf(channel);
    if (extreme !== undefined) return extremeCode([channel.rest as number], [extreme], false);
  } else if (stockPointwise(channel) && Array.isArray(channel.rest)) {
    const rest = channel.rest as number[];
    const rules = rest.map((_, a) => {
      const axis = axisAt(channel, a);
      return axis === undefined ? undefined : extremeOf(axis as Channel<unknown>);
    });
    if (rest.length > 0 && rules.every((rule) => rule !== undefined))
      return extremeCode(rest, rules as Extreme[], true);
  }
  return undefined;
}

/** Each extreme's fold of the value at `value` into `acc`. */
const EXTREMES: {
  [K in Extreme['op']]: (rule: Extract<Extreme, { op: K }>, acc: string, value: string) => string;
} = {
  min: ({ top }, acc, value) =>
    `if (w >= 1.0) { ${acc} = min(${acc}, ${value}); } else { ${acc} = min(${acc}, ${literal(top)} * (1.0 - w) + ${value} * w); }`,
  screen: (_, acc, value) =>
    `let s = ${value} * w; ${acc} = select(${acc} + s - ${acc} * s, 1.0, ${acc} == 1.0 || s == 1.0);`,
  norm: (_, acc, value) => `${acc} += ${value} * w;`,
};

/** A scaled signed sum of powers. The extra part retains terms rounded out of the first. */
const NORM_WGSL = `fn blits_norm_exponent(x: f32) -> i32 {
  return i32(bitcast<u32>(x) >> 23u) - 127;
}
fn blits_norm_scale(shift: i32) -> f32 {
  return bitcast<f32>(u32(shift + 127) << 23u);
}
fn blits_shift_power(sum: vec2f, shift: i32, flags: u32) -> vec2f {
  let first = max(-126, shift);
  var next = sum * blits_norm_scale(first);
  if (shift < first) {
    let second = max(-126, shift - first);
    let third = max(-126, shift - first - second);
    next = vec2f(blits_keep(next.x, flags), blits_keep(next.y, flags)) * blits_norm_scale(second);
    next = vec2f(blits_keep(next.x, flags), blits_keep(next.y, flags)) * blits_norm_scale(third);
  }
  return next;
}
fn blits_norm_power(acc: vec3f, v: f32, w: f32, power: f32, flags: u32) -> vec3f {
  let hi = blits_keep(v * w, flags);
  if (hi == 0.0) { return acc; }
  let lo = fma(v, w, -hi);
  let size = abs(hi);
  let e = max(-126, blits_norm_exponent(size));
  let power_exp = f32(e) * power;
  let term_exp = i32(floor(power_exp));
  let term = sign(hi) * pow(size / blits_norm_scale(e), power) * exp2(fract(power_exp));
  let tail = term * (power * (lo / hi));
  var scale = term_exp;
  var sum = acc.xy;
  var part = vec2f(term, tail);
  if (any(sum != vec2f(0.0))) {
    let prior = i32(acc.z);
    scale = max(scale, prior);
    if (prior < scale) { sum = blits_shift_power(sum, prior - scale, flags); }
    if (term_exp < scale) { part = blits_shift_power(part, term_exp - scale, flags); }
  }
  return vec3f(blits_diff(sum, -part, flags), f32(scale));
}
fn blits_norm_root(acc: vec3f, inverse: f32) -> f32 {
  let sum = acc.x + acc.y;
  if (sum == 0.0) { return 0.0; }
  let e = acc.z * inverse;
  let whole = clamp(floor(e), -126.0, 127.0);
  return sign(sum) * (pow(abs(sum), inverse) * exp2(e - whole)) * blits_norm_scale(i32(whole));
}
fn blits_norm(acc: vec3f, v: f32, power: f32, flags: u32) -> vec3f {
  if (v == 0.0) { return acc; }
  let size = abs(v);
  let scale = max(size, acc.z);
  var sum = acc.xy;
  if (acc.z > 0.0 && scale != acc.z) { sum *= pow(acc.z / scale, power); }
  let term = sign(v) * pow(size / scale, power);
  let next = blits_diff(sum, vec2f(-term, 0.0), flags);
  return vec3f(next, select(scale, 0.0, all(next == vec2f(0.0))));
}
fn blits_norm_finish(acc: vec3f, inverse: f32) -> f32 {
  let sum = acc.x + acc.y;
  return sign(sum) * pow(abs(sum), inverse) * acc.z;
}`;

function normPower(rule: Extreme): number | undefined {
  return rule.op === 'norm' && rule.power !== 1 ? rule.power : undefined;
}

function extremeCode(rest: number[], rules: readonly Extreme[], vector: boolean): ChannelCode {
  const first = rules[0] as Extreme;
  const running = rules.some((rule) => normPower(rule) !== undefined);
  const allSame = rules.every(
    (rule) =>
      rule.op === first.op &&
      (rule.op !== 'min' || first.op !== 'min' || rule.top === first.top) &&
      (rule.op !== 'norm' || first.op !== 'norm' || rule.power === first.power),
  );
  const step = (rule: Extreme, axis: string) => {
    const acc = `acc[${axis}]`;
    const value = `v[${axis}]`;
    const power = normPower(rule);
    if (power !== undefined)
      return power <= 64
        ? `${acc} = blits_norm_power(${acc}, ${value}, w, ${literal(power)}, flags);`
        : `${acc} = blits_norm(${acc}, ${value} * w, ${literal(power)}, flags);`;
    const fold = EXTREMES[rule.op] as (rule: Extreme, acc: string, value: string) => string;
    return fold(rule, running ? `${acc}.x` : acc, value);
  };
  const fold = !vector
    ? step(first, '0')
    : allSame
      ? `for (var a = 0u; a < ${rest.length}u; a++) { ${step(first, 'a')} }`
      : rules.map((rule, a) => `{ ${step(rule, `${a}u`)} }`).join(' ');
  const finish = (acc: string) =>
    rules
      .map((rule, a) => {
        const power = normPower(rule);
        const axis = `${acc}[${a}]`;
        return power === undefined
          ? `${axis}.x`
          : power <= 64
            ? `blits_norm_root(${axis}, ${literal(1 / power)})`
            : `blits_norm_finish(${axis}, ${literal(1 / power)})`;
      })
      .join(', ');
  return {
    axes: rest.length,
    oneAxisVector: vector && rest.length === 1,
    maskingRest: rest,
    rest,
    fold,
    lerp: STRAIGHT,
    ...(running ? { finish, helpers: NORM_WGSL } : {}),
  };
}

/** OKLab to linear sRGB, unclipped: `linearOf` in `oklab.ts`. */
export const LINEAR_WGSL = `fn blits_linear(L: f32, A: f32, B: f32) -> vec3f {
  if (A == 0.0 && B == 0.0) { return vec3f(L * L * L); }
  let l_ = L + 0.3963377774 * A + 0.2158037573 * B;
  let m_ = L - 0.1055613458 * A - 0.0638541728 * B;
  let s_ = L - 0.0894841775 * A - 1.291485548 * B;
  let l = l_ * l_ * l_;
  let m = m_ * m_ * m_;
  let s = s_ * s_ * s_;
  return vec3f(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  );
}`;

/** Whether `tag` is that of a commuting mode `pick` takes. */
const tagged = (pick: (mode: Mode) => boolean) =>
  Object.values(MODES)
    .filter(pick)
    .map((mode) => `tag == ${literal(mode.tag)}`)
    .join(' || ');

export const ADD_ALPHA_WGSL = `fn blits_partial_add(tag: f32) -> bool {
  return tag >= ${literal(ADD_ALPHA_BASE)} && tag < ${literal(MODES.add.tag)};
}
fn blits_add_coverage(tag: f32) -> f32 {
  return select(1.0, (tag - ${literal(ADD_ALPHA_BASE)}) * 2.0, blits_partial_add(tag));
}`;

const FREE_TAG_WGSL = `${ADD_ALPHA_WGSL}
fn blits_free_tag(tag: f32, p: vec3f) -> bool {
  return (${tagged(() => true)} || blits_partial_add(tag)) &&
    all((bitcast<vec3u>(p) & vec3u(0x80000000u)) == vec3u(0u)) &&
    all(p >= vec3f(0.0));
}
fn blits_inverted_tag(tag: f32) -> bool { return ${tagged((mode) => mode.invert)}; }
fn blits_coverage(tag: f32, folded: bool) -> f32 {
  return select(min(tag, 1.0), blits_add_coverage(tag), folded);
}`;

const LAB_LERP_WGSL = `fn blits_lerp_lab(x: array<f32, 4>, y: array<f32, 4>, u: f32) -> array<f32, 4> {
  let w = x[3] + (y[3] - x[3]) * u;
  if (w <= 0.0) { return array<f32, 4>(0.0, 0.0, 0.0, 0.0); }
  return array<f32, 4>(mix(x[0], y[0], u), mix(x[1], y[1], u), mix(x[2], y[2], u), w);
}`;

const FREE_AS_COLOR_WGSL = `fn blits_free_as_color(v: array<f32, 4>) -> array<f32, 4> {
  let tag = v[3];
  if (!blits_free_tag(tag, vec3f(v[0], v[1], v[2]))) {
    if (tag > 0.0) { return v; }
    return array<f32, 4>();
  }
  let alpha = blits_add_coverage(tag);
  if (!(alpha > 0.0)) { return array<f32, 4>(); }
  let p = vec3f(v[0], v[1], v[2]) / alpha;
  let c = alpha * blits_lab(select(p, vec3f(1.0) - p, blits_inverted_tag(tag)));
  return array<f32, 4>(c.x, c.y, c.z, alpha);
}`;

const FREE_LERP_WGSL = `fn blits_lerp_free(x: array<f32, 4>, y: array<f32, 4>, u: f32) -> array<f32, 4> {
  let a = blits_free_as_color(x);
  let b = blits_free_as_color(y);
  return blits_lerp_lab(a, b, u);
}`;

/**
 * WGSL for `cover` in `coverage.ts`: a motion's sample `x` on `n` axes as what it contributes, its
 * stretch at `persub[r ..]` as `putRun` lays it, with the helpers it calls.
 */
export function coverWgsl(coverage: Coverage, n: number): { helpers: string[]; body: string } {
  const body = coverage.colors.map(({ at, last, layer }) => {
    const none = Array.from({ length: last - at + 1 }, (_, i) => `x[${at + i}] = 0.0;`).join(' ');
    const held = layer
      ? ` && !(blits_free_tag(x[${last}], vec3f(x[${at}], x[${at + 1}], x[${at + 2}])) && (x[${last}] == persub[r + ${3 + last}u] || x[${last}] == persub[r + ${3 + 2 * n + last}u]))`
      : '';
    return `if (x[${last}] <= 0.0${held}) { ${none} }`;
  });
  return {
    helpers: coverage.colors.some((c) => c.layer) ? [FREE_TAG_WGSL] : [],
    body: body.join(' '),
  };
}

/** `v`, where the way from `x` to `y` is at `u`, or at an exact end that end's own layer. */
const FREE_END_WGSL = `fn blits_free_end(x: array<f32, 4>, y: array<f32, 4>, v: array<f32, 4>, u: f32) -> array<f32, 4> {
  if (u == 0.0 && blits_free_tag(x[3], vec3f(x[0], x[1], x[2]))) { return x; }
  if (u == 1.0 && blits_free_tag(y[3], vec3f(y[0], y[1], y[2]))) { return y; }
  return v;
}`;

const ADD_TRAVEL_WGSL = `fn blits_headroom(v: array<f32, 4>) -> bool {
  return (v[3] == ${literal(MODES.add.tag)} || blits_partial_add(v[3])) && blits_free_tag(v[3], vec3f(v[0], v[1], v[2])) && max(v[0], max(v[1], v[2])) > blits_add_coverage(v[3]);
}
fn blits_add_travel(x: array<f32, 4>, y: array<f32, 4>, v: array<f32, 4>, u: f32) -> array<f32, 4> {
  if (u == 0.0 || u == 1.0) { return v; }
  let tag_x = x[3];
  if (x[0] == y[0] && x[1] == y[1] && x[2] == y[2] && tag_x == y[3] &&
      (tag_x == ${literal(MODES.add.tag)} || blits_partial_add(tag_x)) &&
      blits_free_tag(tag_x, vec3f(x[0], x[1], x[2])) &&
      blits_free_tag(tag_x, vec3f(y[0], y[1], y[2]))) { return x; }
  if (!blits_headroom(x) && !blits_headroom(y)) { return v; }
  let cov = v[3];
  if (!(cov > 0.0)) { return array<f32, 4>(0.0, 0.0, 0.0, 0.0); }
  let tag = select(${literal(ADD_ALPHA_BASE)} + cov * 0.5, ${literal(MODES.add.tag)}, cov >= 1.0);
  let rgb = max(vec3f(0.0), blits_linear(v[0] / cov, v[1] / cov, v[2] / cov)) * blits_add_coverage(tag);
  return array<f32, 4>(rgb.x, rgb.y, rgb.z, tag);
}`;

/** A free blend's interpolation, including the hue direction a keyframe can supply. */
export function freeTravel(
  x: string,
  y: string,
  u: string,
  hue: string | undefined,
  add: boolean,
): string {
  const value =
    hue === undefined
      ? `blits_lerp_free(${x}, ${y}, ${u})`
      : `blits_lerp_lch(blits_free_as_color(${x}), blits_free_as_color(${y}), ${u}, ${hue})`;
  const way = add ? `blits_add_travel(${x}, ${y}, ${value}, ${u})` : value;
  return `blits_free_end(${x}, ${y}, ${way}, ${u})`;
}

/** Linear sRGB as a layer shows it, clipped and its axes by an edge set on it: `shownRgb` in `oklab.ts`. */
export const SHOWN_WGSL = `fn blits_shown(rgb: vec3f) -> vec3f {
  let clipped = clamp(rgb, vec3f(0.0), vec3f(1.0));
  let floor_rgb = ${RGB_ZERO} * max(clipped.x, max(clipped.y, clipped.z));
  return select(select(clipped, vec3f(0.0), clipped <= vec3f(floor_rgb)), vec3f(1.0), clipped >= vec3f(${RGB_WHITE}));
}`;

/** A voice's OKLab contribution `v` as the linear sRGB its layer shows. */
const LAYER = 'let c = blits_shown(blits_linear(v[0] / cov, v[1] / cov, v[2] / cov));';

/** A role's next member sees a stack lerp's single layer converted back to OKLab. */
const STORE_LAYER_WGSL = `fn blits_store_layer(v: array<f32, 4>) -> array<f32, 4> {
  let cov = v[3];
  if (!(cov > 0.0)) { return array<f32, 4>(0.0, 0.0, 0.0, 0.0); }
  ${LAYER}
  let a = min(cov, 1.0);
  let lab = blits_lab(c) * a;
  return array<f32, 4>(lab.x, lab.y, lab.z, a);
}`;

/**
 * A blend mode's `lerp`, as `blending` and `stacking` give it: straight across OKLab or round the
 * hue, a stack's held at either end. None for a rule that does not say which.
 */
function travel(
  rule: NonNullable<ReturnType<typeof blendRuleOf>>,
): Pick<ChannelCode, 'lerp' | 'lerpAll' | 'helpers' | 'keyHue' | 'addTravel'> {
  const held = rule.kind === 'stack';
  if (!held && rule.round !== undefined)
    return {
      addTravel: rule.op === 'sum',
      helpers: [
        LINEAR_WGSL,
        LAB_WGSL,
        FREE_TAG_WGSL,
        LAB_LERP_WGSL,
        FREE_AS_COLOR_WGSL,
        FREE_LERP_WGSL,
        FREE_END_WGSL,
        ...(rule.op === 'sum' ? [ADD_TRAVEL_WGSL] : []),
        ...(rule.round ? [LERP_LCH_WGSL] : []),
      ],
      lerpAll: freeTravel('x', 'y', 'u', rule.round ? LIVE_HUE : undefined, rule.op === 'sum'),
      ...(rule.round ? { keyHue: 'free' } : {}),
    };
  if (rule.round === false)
    return {
      helpers: [LINEAR_WGSL, LAB_LERP_WGSL],
      lerpAll: 'blits_lerp_lab(x, y, u)',
    };
  if (rule.round === true)
    return {
      helpers: [LINEAR_WGSL, LERP_LCH_WGSL],
      lerpAll: `blits_lerp_lch(x, y, u, ${LIVE_HUE})`,
      keyHue: 'held',
    };
  return { helpers: LINEAR_WGSL };
}

/** How each free mode's op folds a layer's `x` into the pose. */
const FREE_OPS: Record<Extract<BlendRule, { kind: 'free' }>['op'], string> = {
  screen: 'acc[a] = select(acc[a] + x[a] - acc[a] * x[a], 1.0, acc[a] == 1.0 || x[a] == 1.0);',
  sum: 'acc[a] = acc[a] + x[a];',
  max: 'acc[a] = max(acc[a], x[a]);',
};

/**
 * A blend mode's fold, as `foldInto` in `blend-modes.ts` (the pose one layer, `[x, y, z, tag]`)
 * or `layOn` in `stacked-modes.ts` (the pose `[tag, n, r, g, b, α, …]`).
 */
function blended(rule: NonNullable<ReturnType<typeof blendRuleOf>>): ChannelCode {
  if (rule.kind === 'free') {
    const path = travel(rule);
    const x = rule.invert ? 'vec3f(1.0) - c' : 'c';
    const folded = rule.op === 'sum' ? 'vec3f(v[0], v[1], v[2])' : 'axes';
    return {
      axes: 4,
      blend: 'free',
      rest: [0, 0, 0, 0],
      ...path,
      helpers: [...helpersOf(path.helpers), FREE_TAG_WGSL, SHOWN_WGSL],
      fold: [
        'let cov = v[3]; let folded = blits_free_tag(cov, vec3f(v[0], v[1], v[2])); let alpha = blits_coverage(cov, folded);',
        'if (w > 0.0 && alpha > 0.0) {',
        '  let axes = clamp(vec3f(v[0], v[1], v[2]), vec3f(0.0), vec3f(alpha));',
        `  var x = w * ${folded};`,
        `  if (!folded) { ${LAYER} x = w * min(cov, 1.0) * (${x}); }`,
        `  else if (blits_inverted_tag(cov) != ${rule.invert}) { x = w * (vec3f(alpha) - axes); }`,
        `  for (var a = 0u; a < 3u; a++) { ${FREE_OPS[rule.op]} }`,
        `  acc[3] = ${literal(rule.tag)};`,
        '}',
      ].join(' '),
    };
  }
  const axes = 2 + 4 * rule.layers;
  const path = travel(rule);
  return {
    axes,
    input: 4,
    blend: 'stack',
    rest: [rule.tag, 0, ...Array.from({ length: 4 * rule.layers }, () => 0)],
    ...path,
    ordered: rule,
    helpers: [
      ...helpersOf(path.helpers),
      LAB_WGSL,
      FREE_TAG_WGSL,
      FREE_AS_COLOR_WGSL,
      SHOWN_WGSL,
      STORE_LAYER_WGSL,
    ],
    fold: `let cov = v[3]; let folded = blits_free_tag(cov, vec3f(v[0], v[1], v[2]));
      let coverage = blits_coverage(cov, folded);
      let alpha = w * coverage;
      let n = u32(acc[1]); if (w > 0.0 && alpha > 0.0 && n < ${rule.layers}u) {
        var rgb: vec3f;
        if (folded) {
          let p = vec3f(v[0], v[1], v[2]) / coverage;
          rgb = blits_shown(select(p, vec3f(1.0) - p, blits_inverted_tag(cov)));
        } else { ${LAYER} rgb = c; }
        let at = 2u + 4u * n; acc[1] = f32(n + 1u); acc[at] = rgb.x; acc[at + 1u] = rgb.y;
        acc[at + 2u] = rgb.z; acc[at + 3u] = alpha;
      }`,
  };
}
