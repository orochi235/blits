import R3 from '@dimforge/rapier3d-compat';
import type { Vec } from '@msb235/blits';
import { expect, it } from 'vitest';
import { channels3 } from '../src/index.js';
import { dimsOf, type RapierBody } from '../src/rapier.js';

await R3.init();

const times = (a: Vec<4>, b: Vec<4>): Vec<4> => channels3.rotation.merge(a, b);
/** A turn of `angle` radians about `axis`, a unit vector. */
const about = ([x, y, z]: Vec<3>, angle: number): Vec<4> => {
  const s = Math.sin(angle / 2);
  return [x * s, y * s, z * s, Math.cos(angle / 2)];
};

const POSES: Vec<4>[] = [
  [0, 1, 0, 0],
  [0, 0, 1, 0],
  [1, 0, 0, 0],
  [0, 0, 0, 1],
  [0.5, 0.5, 0.5, 0.5],
  [0.1, 0.7, -0.5, 0.5],
].map((q) => q.map((v) => v / Math.hypot(...q)) as Vec<4>);
const AXES: Vec<3>[] = [
  [1, 0, 0],
  [0, -1, 0],
  [0.6, 0, -0.8],
];
const PAIRS: [Vec<4>, Vec<4>][] = [
  [POSES[0] as Vec<4>, POSES[1] as Vec<4>],
  [POSES[1] as Vec<4>, POSES[0] as Vec<4>],
];
for (const from of POSES)
  for (const axis of AXES)
    for (const off of [-1e-3, -1e-15, 0, 1e-15, 1e-3])
      PAIRS.push([from, times(about(axis, Math.PI + off), from)]);

it('sends a body on the way the rotation channel turned it, at a half turn and either side', () => {
  const world = new R3.World({ x: 0, y: 0, z: 0 });
  const body = world.createRigidBody(R3.RigidBodyDesc.dynamic());
  for (const [before, now] of PAIRS) {
    const position = [0, 0, 0];
    dimsOf(R3 as never).place(
      body as unknown as RapierBody,
      { position, rotation: now },
      { position, rotation: before },
      1000,
    );
    const w = body.angvel();
    const speed = Math.hypot(w.x, w.y, w.z);
    // Turned at that speed for a quarter of the time, it is where the channel is a quarter through.
    const turned = times(about([w.x / speed, w.y / speed, w.z / speed], speed / 4), before);
    const want = channels3.rotation.lerp(before, now, 0.25);
    const dot = turned.reduce((sum, v, i) => sum + v * (want[i] as number), 0);
    expect(Math.abs(dot), `${before} to ${now}`).toBeCloseTo(1, 5);
  }
  world.free();
});
