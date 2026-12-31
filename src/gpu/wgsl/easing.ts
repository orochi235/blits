import { CURVES } from '../../values/motion/easing/easing.js';

/** Each kind of curve at `u`, its pack at `values[at]`. */
const KINDS: Record<keyof typeof CURVES, string> = {
  straight: 'u',
  bezier: 'blits_bezier(at, u, 0.0, 0u)',
  steps: 'blits_ease_steps(at, u)',
  points: 'blits_ease_points(at, u)',
};

/**
 * `blits_ease(at, u)`: evaluates the curve packed by `curveData` at `values[at .. at + 5]`, a
 * `linear` easing's points where its head says, as `bezier`, `steps` and `linear` in
 * `src/values/motion/easing/easing.ts` do. Needs `values: array<f32>` in scope. The f32 limits
 * (parameter error of 1e-7, at most 24 bisection steps) suit f32.
 */
export const EASING_WGSL = /* wgsl */ `
// u_low is what u rounded off. A fast-math compiler regroups c - u - u_low as c - (u + u_low), which
// rounds it off again, so c - u goes behind the clock's flags, as blits_keep puts it.
fn blits_bezier(at: u32, u: f32, u_low: f32, flags: u32) -> f32 {
  if (u < 0.0 || (u == 0.0 && u_low <= 0.0)) { return 0.0; }
  if (u > 1.0 || (u == 1.0 && u_low >= 0.0)) { return 1.0; }
  let x1 = values[at + 1u];
  let y1 = values[at + 2u];
  let x2 = values[at + 3u];
  let y2 = values[at + 4u];
  let cx = 3.0 * x1;
  let bx = 3.0 * (x2 - x1) - cx;
  let ax = 1.0 - cx - bx;
  let cy = 3.0 * y1;
  let by = 3.0 * (y2 - y1) - cy;
  let ay = 1.0 - cy - by;
  // x(t) - u by powers of t - c, where c is the start, middle or end, whichever is nearest to where
  // x moves least. A curve can be flat only at one of those, and there each coefficient below is
  // small without being a difference of large ones, so what is left of x(t) - u is not rounded off.
  var c = select(1.0, 0.0, x1 <= 1.0 - x2);
  if (ax > 0.0) { c = round(2.0 * clamp((2.0 * x1 - x2) / ax, 0.0, 1.0)) * 0.5; }
  let far1 = 1.0 - x1;
  let far2 = 1.0 - x2;
  let away = bitcast<f32>(bitcast<u32>(c - u) ^ (flags & 0x80000000u)) - u_low;
  var c0 = bitcast<f32>(bitcast<u32>(away) ^ (flags & 0x80000000u));
  var c1 = cx;
  var c2 = bx;
  if (c == 0.5) {
    c0 = c0 - 0.375 * (far1 - x2);
    c1 = 0.75 * (far1 + x2);
    c2 = 1.5 * (far1 - x2);
  } else if (c == 1.0) {
    c1 = 3.0 * far2;
    c2 = 3.0 * (2.0 * far2 - far1);
  }
  var lo = 0.0;
  var hi = 1.0;
  var t = u;
  for (var i = 0; i < 8; i++) {
    let s = t - c;
    let err = c0 + s * (c1 + s * (c2 + s * ax));
    if (err == 0.0) { return ((ay * t + by) * t + cy) * t; }
    if (err < 0.0) { lo = t; } else { hi = t; }
    let d = c1 + s * (2.0 * c2 + s * 3.0 * ax);
    if (d == 0.0) { break; }
    let next = t - err / d;
    if (!(next > lo && next < hi)) { break; }
    if (abs(next - t) <= 1e-7) { return ((ay * next + by) * next + cy) * next; }
    t = next;
  }
  for (var i = 0; i < 24; i++) {
    if (hi - lo <= 1e-7) { break; }
    let mid = (lo + hi) * 0.5;
    let s = mid - c;
    if (c0 + s * (c1 + s * (c2 + s * ax)) < 0.0) { lo = mid; } else { hi = mid; }
  }
  t = (lo + hi) * 0.5;
  return ((ay * t + by) * t + cy) * t;
}

fn blits_ease_points(at: u32, u: f32) -> f32 {
  let p = at + u32(values[at + 1u]) + (u32(values[at + 3u]) << 16u);
  let n = u32(values[at + 2u]);
  var hit = -1;
  var below = -1;
  for (var i = 0u; i < n; i++) {
    let x = values[p + 2u * i];
    if (x == u) { hit = i32(i); }
    if (x < u) { below = i32(i); }
  }
  if (hit >= 0) { return values[p + 2u * u32(hit) + 1u]; }
  let a = u32(min(max(below, 0), i32(n) - 2));
  let ax = values[p + 2u * a];
  let ay = values[p + 2u * a + 1u];
  let bx = values[p + 2u * a + 2u];
  let by = values[p + 2u * a + 3u];
  if (ax == bx) { return select(by, ay, u < ax); }
  return ay + (by - ay) * ((u - ax) / (bx - ax));
}

fn blits_ease_steps(at: u32, u: f32) -> f32 {
  let n = values[at + 1u];
  let jumps = n + values[at + 3u];
  let c = clamp(u, 0.0, 1.0);
  var k = floor(c * n);
  if ((k + 1.0) / n <= c) { k += 1.0; } else if (k / n > c) { k -= 1.0; }
  return min(jumps, k + values[at + 2u]) / jumps;
}

fn blits_ease(at: u32, u: f32) -> f32 {
  switch u32(values[at]) {
    ${Object.entries(KINDS)
      .map(([kind, code]) => `case ${CURVES[kind as keyof typeof CURVES]}u: { return ${code}; }`)
      .join('\n    ')}
    default: { return u; }
  }
}
`;

/** Easing on the motion's split clock, for edge selection and interpolation. */
export const MOTION_EASING_WGSL = /* wgsl */ `
fn blits_scale_time(a: vec2f, b: vec2f, flags: u32) -> vec2f {
  let high = blits_keep(a.x * b.x, flags);
  let low = fma(a.x, b.x, -high) + a.y * b.x + a.x * b.y;
  return vec2f(high, low);
}

fn blits_motion_ease(at: u32, u: f32, elapsed: vec2f, ms: vec2f, flags: u32) -> f32 {
  let kind = u32(values[at]);
  if (kind == ${CURVES.steps}u) {
    let n = values[at + 1u];
    let jumps = n + values[at + 3u];
    let scaled = blits_scale_time(elapsed, vec2f(n, 0.0), flags);
    var k = floor(clamp(u, 0.0, 1.0) * n);
    let next = blits_scale_time(ms, vec2f(k + 1.0, 0.0), flags);
    let edge = blits_scale_time(ms, vec2f(k, 0.0), flags);
    if (blits_apart(scaled.x, scaled.y, next.x, next.y, flags) >= 0.0) {
      k += 1.0;
    } else if (blits_apart(scaled.x, scaled.y, edge.x, edge.y, flags) < 0.0) {
      k -= 1.0;
    }
    return min(jumps, k + values[at + 2u]) / jumps;
  }
  if (kind == ${CURVES.points}u) {
    let p = at + u32(values[at + 1u]) + (u32(values[at + 3u]) << 16u);
    let n = u32(values[at + 2u]);
    var below = -1;
    var left = vec2f(0.0);
    var right = vec2f(0.0);
    for (var i = 0u; i < n; i++) {
      let x = vec2f(values[p + 2u * i], values[p + 2u * n + i]);
      left = right;
      right = blits_scale_time(ms, x, flags);
      if (blits_apart(elapsed.x, elapsed.y, right.x, right.y, flags) >= 0.0) {
        below = i32(i);
      } else if (i > 0u) {
        break;
      }
    }
    let a = u32(min(max(below, 0), i32(n) - 2));
    let ay = values[p + 2u * a + 1u];
    let by = values[p + 2u * a + 3u];
    let span = blits_apart(right.x, right.y, left.x, left.y, flags);
    if (span == 0.0) { return select(ay, by, below > i32(a)); }
    let into = blits_apart(elapsed.x, elapsed.y, left.x, left.y, flags);
    return ay + (by - ay) * (into / span);
  }
  // Recover the quotient remainder before the division can erase the clock's low part.
  let remainder = fma(-u, ms.x, elapsed.x) + blits_keep(elapsed.y - u * ms.y, flags);
  let u_low = remainder / ms.x;
  if (kind == ${CURVES.bezier}u) { return blits_bezier(at, u, u_low, flags); }
  return u + u_low;
}
`;
