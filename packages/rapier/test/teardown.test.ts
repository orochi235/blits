import R2 from '@dimforge/rapier2d-compat';
import { kit, transport } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { expect, it, vi } from 'vitest';
import { channels2, type Pose2, physics } from '../src/index.js';
import { insert } from '../src/world.js';
import { at } from './scenes.js';

vi.mock('../src/world.js', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/world.js')>();
  return { ...real, insert: vi.fn(real.insert) };
});

await R2.init();

it('logs nothing for the calls a transport makes again after the physics on it closed', () => {
  const t = transport({ history: { ms: 10_000, every: 250, tape } });
  const sim = physics<Pose2>(kit<Pose2>(channels2), { rapier: R2, name: 'shut', transport: t });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  for (let f = 0; f <= 30; f++) {
    t.sync(at(f));
    sim.step();
    if (f % 5 === 0) ball.impulse([1, 0]);
  }
  sim.close();
  const logged = vi.mocked(insert).mock.calls.length;
  t.seek(at(2));
  for (let f = 3; f <= 30; f++) t.sync(at(f) + at(30) - at(2));
  expect(vi.mocked(insert).mock.calls.length).toBe(logged);
});

it('refuses a body and an impulse once closed, and lets a frame loop and a teardown run on', () => {
  const sim = physics<Pose2>(kit<Pose2>(channels2), { rapier: R2, name: 'ended' });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  sim.sync(0);
  sim.close();
  const voices = sim.mix.voices().length;
  expect(() => sim.body(R2.RigidBodyDesc.dynamic())).toThrow(/closed/);
  expect(() => ball.impulse([1, 0])).toThrow(/closed/);
  expect(sim.mix.voices().length).toBe(voices);
  expect(() => sim.sync(20)).not.toThrow();
  expect(() => ball.drop()).not.toThrow();
  expect(sim.world()).toBeUndefined();
  expect(() => sim.close()).not.toThrow();
});
