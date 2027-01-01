/** Rebuilds a canonical angle without rounding a negative cut offset onto the cut. */
export const KEY_ANGLE_WGSL = /* wgsl */ `
fn blits_keys_angle(offset: f32, turn: f32) -> f32 {
  let half = turn * 0.5;
  var local = offset;
  if (abs(local) >= turn) { local = local % turn; }
  let below = half - max(half * 0.0000002384185791015625, 1.401298464324817e-45);
  return select(local - half, min(half + local, below), local < 0.0);
}
`;
