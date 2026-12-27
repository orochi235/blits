import { quat, type Vec } from '@msb235/blits';

/** A vector as Rapier takes and gives it: `z` in 3D only. */
export interface RapierVector {
  x: number;
  y: number;
  z?: number;
}

/** What blits-rapier uses of a Rapier rigid body, in either build. */
export interface RapierBody {
  readonly handle: number;
  /** The host's own, from the body's description. Rapier's snapshot of a world leaves it out. */
  userData?: unknown;
  translation(): RapierVector;
  /** Local center of mass. Custom wrapper bodies may omit it when the origin is the center. */
  localCom?(): RapierVector;
  rotation(): number | { x: number; y: number; z: number; w: number };
  addForce(force: RapierVector, wake: boolean): void;
  addTorque(torque: never, wake: boolean): void;
  applyImpulse(impulse: RapierVector, wake: boolean): void;
  resetForces(wake: boolean): void;
  resetTorques(wake: boolean): void;
  setTranslation(v: RapierVector, wake: boolean): void;
  setRotation(r: never, wake: boolean): void;
  setLinvel(v: RapierVector, wake: boolean): void;
  setAngvel(v: never, wake: boolean): void;
  setNextKinematicTranslation(v: RapierVector): void;
  setNextKinematicRotation(r: never): void;
}

/** What blits-rapier uses of a Rapier world, in either build. */
export interface RapierWorld {
  timestep: number;
  step(): void;
  takeSnapshot(): Uint8Array;
  createRigidBody(desc: never): RapierBody;
  createCollider(desc: never, parent?: never): unknown;
  getRigidBody(handle: number): RapierBody;
  removeRigidBody(body: never): void;
  free(): void;
}

/**
 * A Rapier module, `@dimforge/rapier2d-compat` or `@dimforge/rapier3d-compat` or a build like
 * them, already initialized. Which one is passed decides the dimensions.
 */
export interface RapierModule {
  /** Specify dimensions for a wrapper that does not export Rapier’s vector classes. */
  dimensions?: 2 | 3;
  World: {
    new (gravity: never): RapierWorld;
    restoreSnapshot(data: Uint8Array): RapierWorld;
  };
}

/** The arithmetic that differs between the 2D and 3D builds, behind one shape. */
export interface Dims {
  readonly n: 2 | 3;
  vector(v: readonly number[]): RapierVector;
  position(body: RapierBody): number[];
  /** An angle in 2D, `[x, y, z, w]` in 3D: what the `rotation` channel holds. */
  rotation(body: RapierBody): number | number[];
  /** Adds `torque`, a number in 2D and three numbers in 3D. */
  torque(body: RapierBody, torque: number | readonly number[], wake?: boolean): void;
  /** Puts the body at a pose, moving at the speed it took to get there from `before` over `dt` ms. */
  place(
    body: RapierBody,
    now: Placed,
    before: Placed | undefined,
    dt: number,
    speedAt?: Placed,
  ): void;
  /** Moves a kinematic body to whichever of a position and rotation is given, over the next step. */
  aim(body: RapierBody, goal: Goal): void;
}

/** Where a kinematic body's controls ask it to be: either part may be absent. */
export interface Goal {
  position?: readonly number[];
  rotation?: number | readonly number[];
}

/** A body's position and rotation as the channels hold them. */
export interface Placed {
  position: readonly number[];
  rotation: number | readonly number[];
}

const speed = (now: readonly number[], before: readonly number[] | undefined, dt: number) =>
  now.map((x, i) => (before === undefined || dt <= 0 ? 0 : (x - (before[i] ?? x)) / (dt / 1000)));

/** Rotates a center-of-mass offset into world axes and adds its tangential speed. */
function centerSpeed(
  body: RapierBody,
  pose: Placed,
  velocity: number[],
  spin: readonly number[],
): number[] {
  const center = body.localCom?.();
  if (center === undefined) return velocity;
  const { x, y, z = 0 } = center;
  if (typeof pose.rotation === 'number') {
    const c = Math.cos(pose.rotation);
    const s = Math.sin(pose.rotation);
    const w = spin[2] as number;
    velocity[0] = (velocity[0] as number) - w * (x * s + y * c);
    velocity[1] = (velocity[1] as number) + w * (x * c - y * s);
  } else {
    const [qx, qy, qz, qw] = pose.rotation as readonly [number, number, number, number];
    const axis = [qx, qy, qz];
    const twice = cross(axis, [x, y, z]).map((v) => 2 * v);
    const turned = cross(axis, twice);
    const arm = [x, y, z].map((v, i) => v + qw * (twice[i] as number) + (turned[i] as number));
    const tangential = cross(spin, arm);
    for (let i = 0; i < 3; i++) velocity[i] = (velocity[i] as number) + (tangential[i] as number);
  }
  return velocity;
}

function cross(a: readonly number[], b: readonly number[]): number[] {
  const [x, y, z] = a as readonly [number, number, number];
  const [u, v, w] = b as readonly [number, number, number];
  return [y * w - z * v, z * u - x * w, x * v - y * u];
}

const two: Dims = {
  n: 2,
  vector: (v) => ({ x: v[0] ?? 0, y: v[1] ?? 0 }),
  position: (b) => {
    const t = b.translation();
    return [t.x, t.y];
  },
  rotation: (b) => b.rotation() as number,
  torque: (b, t, wake = true) =>
    b.addTorque((typeof t === 'number' ? t : (t[0] ?? 0)) as never, wake),
  place: (b, now, before, dt, speedAt = now) => {
    const r = now.rotation as number;
    b.setTranslation(two.vector(now.position), true);
    b.setRotation(r as never, true);
    let turn =
      before === undefined ? 0 : (speedAt.rotation as number) - (before.rotation as number);
    turn -= 2 * Math.PI * Math.round(turn / (2 * Math.PI));
    const angular = dt > 0 ? turn / (dt / 1000) : 0;
    const linear = speed(speedAt.position, before?.position, dt);
    b.setLinvel(two.vector(centerSpeed(b, speedAt, linear, [0, 0, angular])), true);
    b.setAngvel(angular as never, true);
  },
  aim: (b, goal) => {
    if (goal.position !== undefined) b.setNextKinematicTranslation(two.vector(goal.position));
    if (goal.rotation !== undefined) b.setNextKinematicRotation(goal.rotation as never);
  },
};

const three: Dims = {
  n: 3,
  vector: (v) => ({ x: v[0] ?? 0, y: v[1] ?? 0, z: v[2] ?? 0 }),
  position: (b) => {
    const t = b.translation();
    return [t.x, t.y, t.z ?? 0];
  },
  rotation: (b) => {
    const q = b.rotation() as { x: number; y: number; z: number; w: number };
    return [q.x, q.y, q.z, q.w];
  },
  torque: (b, t, wake = true) =>
    b.addTorque(three.vector(typeof t === 'number' ? [0, 0, t] : t) as never, wake),
  place: (b, now, before, dt, speedAt = now) => {
    const [x, y, z, w] = now.rotation as readonly number[];
    b.setTranslation(three.vector(now.position), true);
    b.setRotation({ x, y, z, w } as never, true);
    const angular = spin(
      speedAt.rotation as number[],
      before?.rotation as number[] | undefined,
      dt,
    );
    const linear = speed(speedAt.position, before?.position, dt);
    b.setLinvel(three.vector(centerSpeed(b, speedAt, linear, angular)), true);
    b.setAngvel(three.vector(angular) as never, true);
  },
  aim: (b, goal) => {
    if (goal.position !== undefined) b.setNextKinematicTranslation(three.vector(goal.position));
    if (goal.rotation === undefined) return;
    const [x, y, z, w] = goal.rotation as [number, number, number, number];
    // A keyed facing need not be unit length, and Rapier takes it as given.
    const n = Math.hypot(x, y, z, w) || 1;
    b.setNextKinematicRotation({ x: x / n, y: y / n, z: z / n, w: w / n } as never);
  },
};

const channel = quat();

/**
 * The angular velocity turning `before` into `now` over `dt` ms, both `[x, y, z, w]`, the way round
 * the `rotation` channel turns. Which way that is at a half turn is the channel's to say, so this
 * reads the pose it gives halfway, a quarter turn away at most.
 */
function spin(now: readonly number[], before: readonly number[] | undefined, dt: number): number[] {
  if (before === undefined || dt <= 0) return [0, 0, 0];
  const [bx, by, bz, bw] = before as Vec<4>;
  const out = channel.lerp(before as Vec<4>, now as Vec<4>, 0.5);
  const [ax, ay, az, aw] = out;
  // halfway · conj(before): half the turn in world axes, as Rapier's angvel is.
  const x = bw * ax - bx * aw + by * az - bz * ay;
  const y = bw * ay - by * aw + bz * ax - bx * az;
  const z = bw * az - bz * aw + bx * ay - by * ax;
  const w = bw * aw + bx * ax + by * ay + bz * az;
  const s = Math.hypot(x, y, z);
  if (s < 1e-12) return [0, 0, 0];
  const k = (4 * Math.atan2(s, w)) / s / (dt / 1000);
  // The channel's array is a new one, so it holds the answer in its first three and spares another.
  out[0] = x * k;
  out[1] = y * k;
  out[2] = z * k;
  return out;
}

/** The 3D build where the module has `Vector3`, else the 2D. */
export function dimsOf(rapier: RapierModule): Dims {
  return (rapier.dimensions ?? ('Vector3' in rapier ? 3 : 2)) === 3 ? three : two;
}
