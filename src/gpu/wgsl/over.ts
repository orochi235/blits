import { LINEAR_WGSL } from './channels.js';
import { LAB_WGSL } from './lab.js';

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
 *   ordered mode's stack `[tag, n, r, g, b, α, …]` over `base`; lay layers `0..n` in order over the
 *   decoded base, then `clamp` to 0..1.
 *
 * @category gpu
 */
export const OVER_WGSL = `${LINEAR_WGSL}
${LAB_WGSL}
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
  if (w >= 1.0) { return blits_clip(blits_linear(lab.x, lab.y, lab.z)); }
  let u = mix(blits_lab(under), lab, w);
  return blits_clip(blits_linear(u.x, u.y, u.z));
}

fn blits_over_free(pose: vec4f, under: vec3f) -> vec3f {
  let t = pose.w;
  let p = pose.xyz;
  if (t == -1.0) { return blits_clip(under * (vec3f(1.0) - p)); }
  if (t == -2.0) { return blits_clip(under + p - under * p); }
  if (t == -3.0) { return blits_clip(under + p); }
  if (t == -4.0) { return blits_clip(max(under, p)); }
  if (t == -5.0) { return blits_clip(min(under, vec3f(1.0) - p)); }
  return under;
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
fn blits_axis(t: f32, b: f32, s: f32) -> f32 {
  switch i32(-t) {
    case 6: { return blits_hard(s, b); }
    case 7: { return blits_soft(b, s); }
    case 8: { return blits_hard(b, s); }
    case 9: { return abs(b - s); }
    case 10: { return blits_dodge(b, s); }
    case 11: { return blits_burn(b, s); }
    case 12: { return b + s - 2.0 * b * s; }
    case 13: { return max(b - s, 0.0); }
    case 14: {
      if (b <= 0.0) { return 0.0; }
      if (s <= 0.0) { return 1.0; }
      return clamp(b / s, 0.0, 1.0);
    }
    case 15: { return clamp(b + s - 1.0, 0.0, 1.0); }
    case 16: { return select(blits_dodge(b, 2.0 * s - 1.0), blits_burn(b, 2.0 * s), s <= 0.5); }
    case 17: { return clamp(b + 2.0 * s - 1.0, 0.0, 1.0); }
    case 18: { return select(max(b, 2.0 * s - 1.0), min(b, 2.0 * s), s <= 0.5); }
    case 19: { return select(0.0, 1.0, min(b, s) >= 1.0 - max(b, s)); }
    default: { return s; }
  }
}
// The f32 conversions can move a corner a few ulps outside an exact channel limit.
const BLITS_GAMUT_EDGE: f32 = 1e-6;
fn blits_fits(c: vec3f) -> bool {
  return all(c >= vec3f(-BLITS_GAMUT_EDGE)) && all(c <= vec3f(1.0 + BLITS_GAMUT_EDGE));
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
            if (fit > best && blits_fits(blits_linear(L, A * fit, B * fit))) { best = fit; }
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
  var rgb = blits_linear(l, A, B);
  if (!blits_fits(rgb)) {
    let at = blits_chroma(l, A, B, rgb);
    rgb = blits_linear(l, A * at, B * at);
  }
  return blits_clip(rgb);
}
fn blits_hued(L: f32, hA: f32, hB: f32, cA: f32, cB: f32) -> vec3f {
  let h = length(vec2f(hA, hB));
  let c = length(vec2f(cA, cB));
  if (h < 1e-6 || c < 1e-6) { return blits_put(L, 0.0, 0.0); }
  return blits_put(L, hA * c / h, hB * c / h);
}
fn blits_whole(t: f32, base: vec3f, s: vec3f) -> vec3f {
  let b = blits_lab(base);
  let l = blits_lab(s);
  switch i32(-t) {
    case 20: { return blits_hued(b.x, l.y, l.z, b.y, b.z); }
    case 21: { return blits_hued(b.x, b.y, b.z, l.y, l.z); }
    case 22: { return blits_put(b.x, l.y, l.z); }
    case 23: { return blits_put(l.x, b.y, b.z); }
    case 24: { return select(base, s, l.x < b.x); }
    case 25: { return select(base, s, l.x > b.x); }
    default: { return s; }
  }
}
fn blits_lay(t: f32, base: vec3f, layer: vec4f) -> vec3f {
  let s = layer.xyz;
  var to: vec3f;
  if (t <= -20.0) {
    to = blits_whole(t, base, s);
  } else {
    to = vec3f(blits_axis(t, base.x, s.x), blits_axis(t, base.y, s.y), blits_axis(t, base.z, s.z));
  }
  return base + (to - base) * layer.w;
}
`;
