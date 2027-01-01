import { type FreeMode, MODES } from '../../values/color/blend-modes.js';
import { type OrderedMode, STACKED } from '../../values/color/stack-blends.js';
import { ADD_ALPHA_WGSL, LINEAR_WGSL, SHOWN_WGSL } from './channels.js';
import { LAB_WGSL, LIGHT_DELTA_WGSL } from './lab.js';

/** Each commuting mode's layer `p` laid over `under`, before it is clipped. */
const FREE: Record<FreeMode, string> = {
  multiply: 'under * (vec3f(1.0) - p)',
  screen:
    'select(select(under + p - under * p, vec3f(1.0), under == vec3f(1.0)), vec3f(1.0), p == vec3f(1.0))',
  add: 'under + p',
  lighten: 'max(under, p)',
  darken: 'min(under, vec3f(1.0) - p)',
};

/** Each ordered mode that blends an axis at a time: layer `s` over base `b`, as `STACKED` gives it. */
const AXES: Record<Exclude<OrderedMode, WholeMode>, string> = {
  overlay: 'blits_hard(s, b)',
  softLight: 'blits_soft(b, s)',
  hardLight: 'blits_hard(b, s)',
  difference: 'abs(b - s)',
  colorDodge: 'blits_dodge(b, s)',
  colorBurn: 'blits_burn(b, s)',
  exclusion: 'b + s - 2.0 * b * s',
  subtract: 'max(b - s, 0.0)',
  divide: 'blits_divide(b, s)',
  linearBurn: 'clamp(b + s - 1.0, 0.0, 1.0)',
  vividLight: 'select(blits_dodge(b, 2.0 * s - 1.0), blits_burn(b, 2.0 * s), s <= 0.5)',
  linearLight: 'clamp(b + 2.0 * s - 1.0, 0.0, 1.0)',
  pinLight: 'select(max(b, 2.0 * s - 1.0), min(b, 2.0 * s), s <= 0.5)',
  // Two numbers from 0 to 1 that add up to 1 are at most 2^-25 short of it as f32s, so a pair that
  // short counts as reaching it. The difference is exact there, where the sum would round.
  hardMix: 'select(0.0, 1.0, min(b, s) - (1.0 - max(b, s)) >= -2.98023223876953125e-8)',
};

type LightMode = 'darkerColor' | 'lighterColor';
type WholeMode = 'hue' | 'saturation' | 'colorMode' | 'luminosity' | LightMode;

/** Each ordered mode that reads the whole color: layer `s` over `base`, `l` and `b` the two in OKLab. */
const WHOLES: Record<Exclude<WholeMode, LightMode>, string> = {
  hue: 'blits_hued(b.x, l.y, l.z, b.y, b.z)',
  saturation: 'blits_hued(b.x, b.y, b.z, l.y, l.z)',
  colorMode: 'blits_put(b.x, l.y, l.z)',
  luminosity: 'blits_put(l.x, b.y, b.z)',
};

/** A switch's arms on a tag less its sign, one a mode. */
function cases<K extends string>(
  modes: Record<K, string>,
  tag: (mode: K) => number,
  wrap = (code: string) => code,
): string {
  return (Object.keys(modes) as K[])
    .map((mode) => `case ${-tag(mode)}: { return ${wrap(modes[mode])}; }`)
    .join('\n    ');
}

const WHOLE_TAGS = ([...Object.keys(WHOLES), 'darkerColor', 'lighterColor'] as WholeMode[])
  .map((mode) => `t == ${STACKED[mode].tag}.0`)
  .join(' || ');

/**
 * WGSL a host's shader includes to lay a color pose over a base as `toHex` does, in linear sRGB:
 * Decode an sRGB-encoded base with `blits_decode`, then lay the pose over it. Return linear RGB
 * to an `*-srgb` render target, which encodes it. Use `blits_encode` when storing sRGB values in
 * a target that does not encode them, such as `rgba8unorm`.
 *
 * - `blits_over_color(pose: vec4f, under: vec3f) -> vec3f` for `color()`, the pose `[Σw·L, Σw·a, Σw·b, Σw]`.
 * - `blits_over_free(pose: vec4f, under: vec3f) -> vec3f` for `multiply`, `screen`, `add`,
 *   `lighten`, and `darken`, the pose `[x, y, z, tag]`.
 * - `blits_lay(tag: f32, base: vec3f, layer: vec4f) -> vec3f` lays one layer `(r, g, b, α)` of an
 *   ordered mode's stack `[tag, n, r, g, b, α, …]` over `base`; lay the `n` layers in index order, starting at 0, over the
 *   decoded base, then `clamp` to 0..1.
 *
 * @category gpu
 */
export const OVER_WGSL = `${LINEAR_WGSL}
${LAB_WGSL}
${LIGHT_DELTA_WGSL}
${SHOWN_WGSL}
${ADD_ALPHA_WGSL}
fn blits_decode(c: vec3f) -> vec3f {
  return select(pow((c + 0.055) / 1.055, vec3f(2.4)), c / 12.92, c <= vec3f(0.04045));
}
fn blits_encode(c: vec3f) -> vec3f {
  let k = clamp(c, vec3f(0.0), vec3f(1.0));
  return select(1.055 * pow(k, vec3f(1.0 / 2.4)) - 0.055, 12.92 * k, k <= vec3f(0.0031308));
}
fn blits_clip(c: vec3f) -> vec3f { return clamp(c, vec3f(0.0), vec3f(1.0)); }

fn blits_over_color(pose: vec4f, under: vec3f) -> vec3f {
  let w = pose.w;
  if (!(w > 0.0)) { return under; }
  let lab = pose.xyz / w;
  if (w >= 1.0) { return blits_shown(blits_linear(lab.x, lab.y, lab.z)); }
  let u = mix(blits_lab(under), lab, w);
  return blits_shown(blits_linear(u.x, u.y, u.z));
}

fn blits_over_free(pose: vec4f, under: vec3f) -> vec3f {
  let p = pose.xyz;
  let mode = select(i32(-pose.w), 3, blits_partial_add(pose.w));
  switch mode {
    ${cases(
      FREE,
      (mode) => MODES[mode].tag,
      (code) => `blits_clip(${code})`,
    )}
    default: { return under; }
  }
}

fn blits_hard(b: f32, s: f32) -> f32 { return select(1.0 - 2.0 * (1.0 - b) * (1.0 - s), 2.0 * b * s, s <= 0.5); }
fn blits_soft(b: f32, s: f32) -> f32 {
  if (s <= 0.5) { return b - (1.0 - 2.0 * s) * b * (1.0 - b); }
  let d = select(sqrt(b), ((16.0 * b - 12.0) * b + 4.0) * b, b <= 0.25);
  return b + (2.0 * s - 1.0) * (d - b);
}
fn blits_dodge(b: f32, s: f32) -> f32 {
  if (b <= 0.0) { return 0.0; }
  if (s >= 1.0) { return 1.0; }
  return clamp(b / (1.0 - s), 0.0, 1.0);
}
fn blits_burn(b: f32, s: f32) -> f32 {
  if (b >= 1.0) { return 1.0; }
  if (s <= 0.0) { return 0.0; }
  return 1.0 - clamp((1.0 - b) / s, 0.0, 1.0);
}
fn blits_divide(b: f32, s: f32) -> f32 {
  if (b <= 0.0) { return 0.0; }
  if (s <= 0.0) { return 1.0; }
  return clamp(b / s, 0.0, 1.0);
}
fn blits_axis(t: f32, b: f32, s: f32) -> f32 {
  switch i32(-t) {
    ${cases(AXES, (mode) => STACKED[mode].tag)}
    default: { return s; }
  }
}
// Use the same gamut limits as the CPU for the target and the search brackets.
const BLITS_GAMUT_EDGE: f32 = 1e-9;
fn blits_fits(c: vec3f) -> bool {
  return all(c >= vec3f(-BLITS_GAMUT_EDGE)) && all(c <= vec3f(1.0 + BLITS_GAMUT_EDGE));
}
// Independently bisected channel roots can round apart at shared corners.
const BLITS_GAMUT_SLACK: f32 = 4e-6;
fn blits_fits_root(c: vec3f) -> bool {
  return all(c >= vec3f(-BLITS_GAMUT_SLACK)) && all(c <= vec3f(1.0 + BLITS_GAMUT_SLACK));
}
// Partition each cubic RGB channel into monotone sections and test both gamut limits.
fn blits_chroma(L: f32, A: f32, B: f32, end: vec3f) -> f32 {
  let opposite = blits_linear(L, -A, -B);
  let cubic = blits_linear(0.0, A, B);
  var best = 0.0;
  for (var axis = 0u; axis < 3u; axis++) {
    let a = 3.0 * cubic[axis];
    let b = end[axis] + opposite[axis] - 2.0 * L * L * L;
    let c = (end[axis] - opposite[axis]) / 2.0 - cubic[axis];
    let d = b * b - 4.0 * a * c;
    var turns = vec2f(1.0);
    if (a == 0.0) {
      if (b != 0.0) { turns.x = clamp(-c / b, 0.0, 1.0); }
    } else if (d >= 0.0) {
      let root = sqrt(d);
      let x = (-b - root) / (2.0 * a);
      let y = (-b + root) / (2.0 * a);
      turns = clamp(vec2f(min(x, y), max(x, y)), vec2f(0.0), vec2f(1.0));
    }
    let stops = vec3f(turns, 1.0);
    var start = 0.0;
    for (var section = 0u; section < 3u; section++) {
      let stop = stops[section];
      if (stop > best) {
        let upper = blits_linear(L, A * stop, B * stop);
        if (blits_fits(upper)) { best = stop; }
        else {
          let lower = blits_linear(L, A * start, B * start);
          let rising = upper[axis] > lower[axis];
          for (var edge = 0u; edge < 2u; edge++) {
            let limit = select(-BLITS_GAMUT_EDGE, 1.0 + BLITS_GAMUT_EDGE, edge == 1u);
            if ((lower[axis] < limit) == (upper[axis] < limit)) { continue; }
            var lo = start;
            var hi = stop;
            for (var i = 0; i < 24; i++) {
              let mid = (lo + hi) / 2.0;
              let v = blits_linear(L, A * mid, B * mid);
              if ((v[axis] < limit) == rising) { lo = mid; } else { hi = mid; }
            }
            let fit = select(lo, hi, (edge == 0u) == rising);
            if (fit > best && blits_fits_root(blits_linear(L, A * fit, B * fit))) { best = fit; }
          }
        }
      }
      start = stop;
    }
  }
  return best;
}
fn blits_put(L0: f32, A: f32, B: f32) -> vec3f {
  let l = clamp(L0, 0.0, 1.0);
  if (l == 0.0 || l == 1.0) { return vec3f(l); }
  var rgb = blits_linear(l, A, B);
  if (!blits_fits(rgb)) {
    let at = blits_chroma(l, A, B, rgb);
    rgb = blits_linear(l, A * at, B * at);
  }
  return blits_shown(rgb);
}
fn blits_hued(L: f32, hA: f32, hB: f32, cA: f32, cB: f32) -> vec3f {
  let h = length(vec2f(hA, hB));
  let c = length(vec2f(cA, cB));
  if (h < 1e-6 || c < 1e-6) { return blits_put(L, 0.0, 0.0); }
  return blits_put(L, hA * c / h, hB * c / h);
}
fn blits_whole(t: f32, base: vec3f, s: vec3f) -> vec3f {
  if (t == ${STACKED.darkerColor.tag}.0) { return select(base, s, blits_light_delta(s, base) < 0.0); }
  if (t == ${STACKED.lighterColor.tag}.0) { return select(base, s, blits_light_delta(s, base) > 0.0); }
  let b = blits_lab(base);
  let l = blits_lab(s);
  switch i32(-t) {
    ${cases(WHOLES, (mode) => STACKED[mode].tag)}
    default: { return s; }
  }
}
fn blits_lay(t: f32, base: vec3f, layer: vec4f) -> vec3f {
  let s = layer.xyz;
  var to: vec3f;
  if (${WHOLE_TAGS}) {
    to = blits_whole(t, base, s);
  } else {
    to = vec3f(blits_axis(t, base.x, s.x), blits_axis(t, base.y, s.y), blits_axis(t, base.z, s.z));
  }
  if (layer.w == 1.0) { return to; }
  return base + (to - base) * layer.w;
}
`;
