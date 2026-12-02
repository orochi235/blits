/**
 * A rotation's velocity both ways: a unit quaternion `q`'s rate `q'` and its angular velocity `ω`,
 * radians a second about axes fixed to the subject, where `q' = ½ q ⊗ [ω, 0]` and so
 * `ω = 2 conj(q) ⊗ q'`. Rates read at different rotations don't add; angular velocities do.
 */

/**
 * The angular velocity of the quaternion at `q[o..o+4]` moving at `dq[o..o+4]`, written into
 * `out[o..o+4]` as `[ωx, ωy, ωz, 0]`.
 */
export function angularAt(
  q: ArrayLike<number>,
  dq: ArrayLike<number>,
  o: number,
  out: number[],
): void {
  let x = q[o] as number;
  let y = q[o + 1] as number;
  let z = q[o + 2] as number;
  let w = q[o + 3] as number;
  const n = Math.hypot(x, y, z, w) || 1;
  x /= n;
  y /= n;
  z /= n;
  w /= n;
  const bx = dq[o] as number;
  const by = dq[o + 1] as number;
  const bz = dq[o + 2] as number;
  const bw = dq[o + 3] as number;
  // 2 · conj(q) ⊗ dq, its vector part; the scalar part is the rate off the sphere, dropped.
  out[o] = 2 * (w * bx - x * bw - y * bz + z * by);
  out[o + 1] = 2 * (w * by + x * bz - y * bw - z * bx);
  out[o + 2] = 2 * (w * bz - x * by + y * bx - z * bw);
  out[o + 3] = 0;
}

/**
 * `v[o..o+4]` plus the rate the angular velocity `omega[o..o+3]` gives the quaternion at
 * `x[o..o+4]`, `½ q ⊗ [ω, 0]`, written into `out[o..o+4]`.
 */
export function rateAt(
  x: ArrayLike<number>,
  o: number,
  omega: ArrayLike<number>,
  v: ArrayLike<number>,
  out: number[],
): void {
  let qx = x[o] as number;
  let qy = x[o + 1] as number;
  let qz = x[o + 2] as number;
  let qw = x[o + 3] as number;
  const n = Math.hypot(qx, qy, qz, qw) || 1;
  qx /= n;
  qy /= n;
  qz /= n;
  qw /= n;
  const wx = omega[o] as number;
  const wy = omega[o + 1] as number;
  const wz = omega[o + 2] as number;
  out[o] = (v[o] as number) + 0.5 * (qw * wx + qy * wz - qz * wy);
  out[o + 1] = (v[o + 1] as number) + 0.5 * (qw * wy - qx * wz + qz * wx);
  out[o + 2] = (v[o + 2] as number) + 0.5 * (qw * wz + qx * wy - qy * wx);
  out[o + 3] = (v[o + 3] as number) + 0.5 * (-qx * wx - qy * wy - qz * wz);
}
