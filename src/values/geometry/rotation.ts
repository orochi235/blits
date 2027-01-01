import {
  doubles,
  type LerpInto,
  lerpsInPlace,
  type Vec,
  vouch,
} from '../../engine/fold/channels.js';
import { release } from '../../shared.js';
import type { Channel, Resting } from '../../types.js';
import { movesIn, type Space } from '../motion/laws/spaces.js';
import {
  closedSphere,
  landingCoordinatesSphere,
  landsAfterSphere,
  placedSphere,
  releaseRatesSphere,
  releaseSphere,
  sphereSide,
} from './sphere.js';
import { shortWay } from './turns.js';

/** A rotation: a motion turns it about an axis, never off the unit sphere. */
const SPHERE: Space = {
  key: `rotation@${release}`,
  is: 'is a rotation',
  values: 'unit quaternions, four numbers each',
  axes: 4,
  closed: closedSphere,
  placed: placedSphere,
  releaseVelocity: releaseSphere,
  releaseRates: releaseRatesSphere,
  landsAfter: landsAfterSphere,
  landingCoordinates: landingCoordinatesSphere,
};

/**
 * What `angle` takes.
 *
 * @category channel
 */
export interface AngleOptions {
  /**
   * One full turn in the channel's unit. Default 360, for degrees, where `matrix` takes radians;
   * `2 * Math.PI` for radians.
   */
  turn?: number;
}

/**
 * A rotation about one axis that interpolates the short way round. It adds as `sum` does, and from
 * 350 to 10 it passes 0, not 180. A weight below 1 fades it the short way to rest too. Its values
 * are angles, so two a whole number of turns apart are the same value, and a fold may answer with
 * either. A `spring` or `tween` on it heads the short way round to its target, so it may land a
 * whole number of turns from the value given, and a `glide` turns as far as it is flung. So does
 * a motion on a `vec` of angles, axis by axis.
 *
 * The values are unwrapped: an angle answers in no fixed range, but continues from where its motion
 * started, so a tween from 350 to 10 passes 365 and may land on 370. A host that compares the
 * number or shows it wraps it itself.
 *
 * @category channel
 */
export function angle(opts?: AngleOptions): Resting<number> {
  const turn = opts?.turn ?? 360;
  if (!(turn > 0 && Number.isFinite(turn)))
    throw new RangeError('blits: an angle takes a finite positive turn');
  const channel: Resting<number> = {
    kind: `angle(${turn})`,
    rest: 0,
    merge: (a, b) => a + b,
    scale: (v, w) => shortWay(v, turn) * w,
    lerp: (a, b, u) => a + shortWay(b - a, turn) * u,
  };
  vouch(channel as Channel<unknown>, { op: 'sum', axes: 1, turn });
  return channel;
}

type Q = Vec<4>;

/** `a` then `b`, written into `out`, which may be either. */
function multiply(out: number[], a: Q, b: Q): number[] {
  const ax = a[0];
  const ay = a[1];
  const az = a[2];
  const aw = a[3];
  const bx = b[0];
  const by = b[1];
  const bz = b[2];
  const bw = b[3];
  out[0] = aw * bx + ax * bw + ay * bz - az * by;
  out[1] = aw * by - ax * bz + ay * bw + az * bx;
  out[2] = aw * bz + ax * by - ay * bx + az * bw;
  out[3] = aw * bw - ax * bx - ay * by - az * bz;
  return out;
}

/** The short arc from `a` to `b` at `u`, a unit quaternion, written into `out`. */
function slerp(out: number[], a: Q, b: Q, u: number): number[] {
  let dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  // `q` and `-q` are one rotation; the nearer of the two is the short way.
  const sign = sphereSide(a[0], a[1], a[2], a[3], b[0], b[1], b[2], b[3], dot);
  dot *= sign;
  let p = 1 - u;
  let q = u;
  // Nearly parallel, the arc's sine is too small to divide by, and a straight line is as good. At
  // either end the arc's weights are 0 and 1 already, which a full voice's fold meets every frame.
  if (dot < 1 - 1e-9 && u !== 0 && u !== 1) {
    const theta = Math.acos(dot);
    const s = Math.sin(theta);
    p = Math.sin((1 - u) * theta) / s;
    q = Math.sin(u * theta) / s;
  }
  q *= sign;
  const x = p * a[0] + q * b[0];
  const y = p * a[1] + q * b[1];
  const z = p * a[2] + q * b[2];
  const w = p * a[3] + q * b[3];
  const n = Math.sqrt(x * x + y * y + z * z + w * w) || 1;
  out[0] = x / n;
  out[1] = y / n;
  out[2] = z / n;
  out[3] = w / n;
  return out;
}

const IDENTITY: Q = [0, 0, 0, 1];
const scratch: number[] = doubles(4, 0);

/**
 * A rotation in space, as a unit quaternion `[x, y, z, w]`. Contributions compose by the Hamilton
 * product in the order their voices were cued, which matters: rotations do not commute. A weight
 * turns a contribution part of the way from no rotation, along the short arc, and `lerp` takes the
 * short arc between two.
 *
 * A `spring`, `tween` or `glide` on it turns the rotation about an axis, staying on the unit
 * sphere: a tween follows `lerp`'s arc, and a spring heads for its target the short way, or for its
 * negation, which is the same rotation. Its velocity is the quaternion's rate of change, so for
 * angular velocity `ω` (radians a second, about axes fixed to the subject) at `q` it is
 * `½ q ⊗ [ωx, ωy, ωz, 0]`.
 *
 * @category channel
 */
export function quat(): Resting<Vec<4>> {
  const rest = doubles(4, 0);
  rest[3] = 1;
  const channel: Resting<Q> = {
    kind: 'quat',
    rest: rest as Q,
    merge: (a, b) => multiply(doubles(4, 0), a, b) as Q,
    scale: (v, w) => slerp(doubles(4, 0), IDENTITY, v, w) as Q,
    fold: (into, v, w) => multiply(into, into, slerp(scratch, IDENTITY, v, w) as Q) as Q,
    lerp: (a, b, u) => slerp(doubles(4, 0), a, b, u) as Q,
  };
  vouch(channel as Channel<unknown>, { op: 'own', axes: 4, signless: true });
  movesIn(channel as Channel<unknown>, SPHERE);
  lerpsInPlace(
    channel as Channel<unknown>,
    ((out: number[] | undefined, a: Q, b: Q, u: number) =>
      slerp(out?.length === 4 ? out : doubles(4, 0), a, b, u)) as LerpInto,
  );
  return channel;
}
