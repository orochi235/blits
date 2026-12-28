import { angle, type Kit, mean, quat, sum, type Vec, vec } from '@msb235/blits';

/** The channels a 2D world reads and writes: a body's pose, and the push on its controls. */
export interface Pose2 {
  position: Vec<2>;
  rotation: number;
  force: Vec<2>;
  torque: number;
}

/** The channels a 3D world reads and writes: a body's pose, and the push on its controls. */
export interface Pose3 {
  position: Vec<3>;
  rotation: Vec<4>;
  force: Vec<3>;
  torque: Vec<3>;
}

/** A 2D world's channels, to spread into a kit. */
export const channels2: Kit<Pose2> = {
  position: vec(2, sum()),
  rotation: angle({ turn: 2 * Math.PI }),
  force: vec(2, sum()),
  torque: sum(),
};

/** A 3D world's channels, to spread into a kit. */
export const channels3: Kit<Pose3> = {
  position: vec(3, sum()),
  rotation: quat(),
  force: vec(3, sum()),
  torque: vec(3, sum()),
};

/**
 * Where a voice on a kinematic 2D body's controls moves it: a position and an angle in radians. Each
 * has no rest, so a body with no voice writing it stays where it is. Each is a `mean`: of the voices
 * writing one, each counts by its weight, so a crossfade between two goals moves the body from one
 * to the other, and a voice fading out alone keeps its goal until it stops.
 */
export interface Kinematic2 {
  goal?: Vec<2>;
  facing?: number;
}

/** Where a voice on a kinematic 3D body's controls moves it: a position and an `[x, y, z, w]` quaternion. See `Kinematic2`. */
export interface Kinematic3 {
  goal?: Vec<3>;
  facing?: Vec<4>;
}

/** A kinematic 2D body's channels, to spread into a kit beside `channels2`. */
export const kinematic2: Kit<Kinematic2> = {
  goal: vec(2, mean()),
  facing: mean({ lerp: angle({ turn: 2 * Math.PI }).lerp }),
};

const slerp = quat().lerp;
const unit = (q: Vec<4>): Vec<4> => {
  const n = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
};

/** A kinematic 3D body's channels, to spread into a kit beside `channels3`. */
export const kinematic3: Kit<Kinematic3> = {
  goal: vec(3, mean()),
  // A keyed facing need not be unit length, and slerp weighs its ends by their lengths.
  facing: mean({ width: 4, lerp: (a: Vec<4>, b: Vec<4>, u: number) => slerp(unit(a), unit(b), u) }),
};
