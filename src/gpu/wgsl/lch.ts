import { GRAY } from '../../values/color/lch.js';

/**
 * `lerpLch` in `color.ts`, with `lchPair` and `shortWay` from `lch.ts`: two OKLab colors with
 * coverage interpolated in OKLCH, hue the short way, a gray end taking the other's hue.
 */
function travel(packed: boolean): string {
  return /* wgsl */ `
fn blits_lerp_lch${packed ? '_key' : ''}(x: array<f32, 4>, y: array<f32, 4>, u: f32${packed ? ', hue: f32' : ''}) -> array<f32, 4> {
  if (u == 0.0) {
    if (x[3] <= 0.0) { return array<f32, 4>(0.0, 0.0, 0.0, 0.0); }
    return x;
  }
  if (u == 1.0) {
    if (y[3] <= 0.0) { return array<f32, 4>(0.0, 0.0, 0.0, 0.0); }
    return y;
  }
  let xw = x[3];
  let yw = y[3];
  var ys = 0.0;
  if (yw > 0.0) { ys = 1.0 / yw; }
  let yL = y[0] * ys;
  let yA = y[1] * ys;
  let yB = y[2] * ys;
  var xL = yL;
  var xA = yA;
  var xB = yB;
  if (xw > 0.0) { let xs = 1.0 / xw; xL = x[0] * xs; xA = x[1] * xs; xB = x[2] * xs; }
  var tL = xL;
  var tA = xA;
  var tB = xB;
  if (yw > 0.0) { tL = yL; tA = yA; tB = yB; }
  let xc = sqrt(xA * xA + xB * xB);
  let yc = sqrt(tA * tA + tB * tB);
  let ah = blits_hue(xA, xB);
  let bh = blits_hue(tA, tB);
  ${packed ? 'let gray = u32(round(hue * 0.25));' : ''}
  let h0 = select(ah, bh, ${packed ? '(gray & 1u) != 0u' : `xc < ${GRAY}`});
  let to = select(bh, ah, ${packed ? '(gray & 2u) != 0u' : `yc < ${GRAY}`});
  var turn = to - h0;
  if (turn > 3.14159265) { turn -= 6.2831853; } else if (turn < -3.14159265) { turn += 6.2831853; }
  ${
    packed
      ? `
  // Keys carry their gray-end decisions and the direction from the unrounded colors.
  let sense = hue - 4.0 * f32(gray);
  if (abs(turn) > 1.57079633 && sense * turn < 0.0) { turn -= sign(turn) * 6.2831853; }
  `
      : ''
  }
  let w = max(0.0, xw + (yw - xw) * u);
  let C = xc + (yc - xc) * u;
  let h = h0 + turn * u;
  return array<f32, 4>((xL + (tL - xL) * u) * w, C * cos(h) * w, C * sin(h) * w, w);
}

`;
}

export const LERP_LCH_WGSL = /* wgsl */ `
fn blits_hue(a: f32, b: f32) -> f32 {
  if (a == 0.0 && b == 0.0) { return 0.0; }
  return atan2(b, a);
}
${travel(false)}
${travel(true)}
`;
