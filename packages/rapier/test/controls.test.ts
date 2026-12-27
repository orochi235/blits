import R2 from '@dimforge/rapier2d-compat';
import R3 from '@dimforge/rapier3d-compat';
import { kit, patch } from '@msb235/blits';
import { expect, it } from 'vitest';
import { channels2, channels3, type Pose2, type Pose3, physics } from '../src/index.js';
import { at } from './scenes.js';

/** A 1 kg body with gravity off, read at frame 60, with `drive` applied to its controls first. */
function float(
  drive?: (sim: ReturnType<typeof make>, ball: ReturnType<ReturnType<typeof make>['body']>) => void,
) {
  const sim = make();
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5).setMass(1));
  drive?.(sim, ball);
  for (let f = 0; f <= 60; f++) sim.sync(at(f));
  return sim.mix.probe(ball) as Pose2;
}
const make = () => physics<Pose2>(kit<Pose2>(channels2), { rapier: R2, gravity: [0, 0] });
const push = (delta: Partial<Pose2>) =>
  patch<object, Pose2>(0, () => delta, { writes: Object.keys(delta) as (keyof Pose2)[] });

it('moves a body by a force on its controls, scaled by the voice weight', () => {
  const full = float((_s, b) => b.drive({ patch: push({ force: [2, 0] }) }));
  const half = float((_s, b) => b.drive({ patch: push({ force: [2, 0] }), weight: 0.5 }));
  expect(full.position[0]).toBeGreaterThan(0.5);
  expect(half.position[0]).toBeCloseTo(full.position[0] / 2, 4);
  expect(full.position[1]).toBeCloseTo(0, 6);
});

it('moves a body by a force a voice cued through the mix puts on its controls', () => {
  const driven = float((_s, b) => b.drive({ patch: push({ force: [2, 0] }) }));
  const cued = float((s, b) =>
    s.mix.cue({ patch: push({ force: [2, 0] }), subjects: [b.controls] }),
  );
  expect(cued.position).toEqual(driven.position);
});

it('pushes nothing from a voice at weight 0', () => {
  const still = float((_s, b) =>
    b.drive({ patch: push({ force: [2, 0], torque: 0.5 }), weight: 0 }),
  );
  expect(still.position).toEqual([0, 0]);
  expect(still.rotation).toBe(0);
});

it('spins a body by a torque on its controls', () => {
  const spun = float((_s, b) => b.drive({ patch: push({ torque: 0.5 }) }));
  expect(Math.abs(spun.rotation)).toBeGreaterThan(0.1);
});

it('moves a body by one impulse, once', () => {
  const sim = make();
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5).setMass(1));
  sim.sync(at(0));
  ball.impulse([1, 0]);
  const x = (f: number) => {
    sim.sync(at(f));
    return (sim.mix.probe(ball) as Pose2).position[0];
  };
  const a = x(30);
  const b = x(60);
  // Constant speed after one kick: the second half covers what the first did.
  expect(a).toBeGreaterThan(0.2);
  expect(b - a).toBeCloseTo(a, 2);
});

it('pushes a 3D body by force and torque', () => {
  const sim = physics<Pose3>(kit<Pose3>(channels3), { rapier: R3, gravity: [0, 0, 0] });
  const ball = sim.body(R3.RigidBodyDesc.dynamic(), R3.ColliderDesc.ball(0.5).setMass(1));
  ball.drive({
    patch: patch<object, Pose3>(0, () => ({ force: [0, 0, 2], torque: [0, 0.5, 0] }), {
      writes: ['force', 'torque'],
    }),
  });
  for (let f = 0; f <= 60; f++) sim.sync(at(f));
  const p = sim.mix.probe(ball) as Pose3;
  expect(p.position[2]).toBeGreaterThan(0.5);
  expect(Math.abs(p.rotation[1])).toBeGreaterThan(0.05);
});

it('turns a 2D rotation the short way round in radians', () => {
  expect(channels2.rotation.lerp(3, -3, 0.5)).toBeCloseTo(Math.PI, 6);
});

it('accepts a 3D module wrapper declaring its dimensions and rejects a 2D kit with it', () => {
  const rapier = { World: R3.World, dimensions: 3 as const };
  expect(() => physics(channels2, { rapier })).toThrow(/provide 3D/);
  const world = physics(channels3, { rapier, gravity: [0, 0, -10] });
  const b = world.body(R3.RigidBodyDesc.dynamic(), R3.ColliderDesc.ball(0.5));
  world.sync(0);
  world.sync(100);
  expect(world.mix.probe(b).position[2]).toBeLessThan(0);
  world.close();
});

it('keeps the physics forces added by the host when a drive stops', () => {
  const sim = make();
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5).setMass(1));
  sim.sync(0);
  const body = (sim.world() as unknown as R2.World).getRigidBody(0);
  body.addForce({ x: 0, y: 2 }, true);
  body.addTorque(0.5, true);
  const driven = ball.drive({ patch: push({ force: [2, 0] }) });
  sim.sync(20);
  driven.fade({ over: 0 });
  sim.sync(50);
  const first = body.linvel().y;
  const rotation = body.angvel();
  sim.sync(150);
  expect(body.linvel().y).toBeGreaterThan(first);
  expect(body.angvel()).toBeGreaterThan(rotation);
  sim.close();
});

it('keeps the gravity it was given, whatever the host later writes to the array', () => {
  const gravity = [0, -9.81];
  const sim = physics<Pose2>(kit<Pose2>(channels2), { rapier: R2, gravity });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  gravity[1] = 0;
  for (let f = 0; f <= 10; f++) sim.sync(at(f));
  expect(sim.mix.probe(ball).position[1]).toBeLessThan(0);
  sim.close();
});

it('adds nothing to the world for a body whose cue throws', () => {
  let fail = false;
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    reduce: () => {
      if (fail) throw new Error('no answer');
      return false;
    },
  });
  sim.sync(at(0));
  fail = true;
  expect(() => sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5))).toThrow(
    'no answer',
  );
  fail = false;
  sim.sync(at(1));
  sim.sync(at(2));
  expect((sim.world() as unknown as R2.World).bodies.len()).toBe(0);
  sim.close();
});
