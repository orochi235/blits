import R2 from '@dimforge/rapier2d-compat';
import { kit, mix, patch, sum, transport } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { expect, it, vi } from 'vitest';
import { Authored } from '../src/holds.js';
import { type Body, channels2, type Pose2, physics } from '../src/index.js';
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

/** A physics and a mix beside it on a taped transport, played to frame 30 with a dot cued at frame 20. */
function shared() {
  const t = transport({ history: { ms: 10_000, every: 250, tape } });
  const beside = mix<object, { x: number }>(kit({ x: sum() }), { transport: t, name: 'beside' });
  const sim = physics<Pose2>(kit<Pose2>(channels2), { rapier: R2, name: 'shut', transport: t });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  const dot = {};
  const play = (from: number, to: number, shift = 0) => {
    for (let f = from; f <= to; f++) {
      t.sync(at(f) + shift);
      sim.step();
      if (f === 20 && shift === 0)
        beside.cue({
          patch: patch<object, { x: number }>(0, () => ({ x: 1 }), { writes: ['x'] }),
          subjects: [dot],
        });
    }
  };
  return { t, sim, ball, play, x: () => beside.probe(dot).x };
}

it('makes a body’s calls inside a host call again quietly once closed, as the same body', async () => {
  const { t, sim, play, x } = shared();
  const late: unknown[] = [];
  const hear = (e: unknown) => late.push(e);
  play(0, 5);
  const made: { body: Body<Pose2, Record<string, never>>; voices: number[] }[] = [];
  sim.mix.call('spawn', () => {
    const body = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
    body.impulse([1, 0]);
    const drive = body.drive({
      patch: patch<object, Pose2>(0, () => ({ force: [1, 0] }), { writes: ['force'] }),
    });
    const held = body.cue({
      patch: patch<object, Pose2>(0, () => ({ position: [1, 0] }), { writes: ['position'] }),
      role: sim.role,
    });
    body.drop();
    made.push({ body, voices: [body.simulated.id, drive.id, held.id] });
  });
  play(6, 30);
  sim.close();
  const logged = vi.mocked(insert).mock.calls.length;
  process.on('uncaughtException', hear);
  try {
    t.seek(at(2));
    play(3, 30, at(30) - at(2));
    await new Promise((resolve) => setTimeout(resolve, 0));
  } finally {
    process.off('uncaughtException', hear);
  }
  expect(late).toEqual([]);
  expect(made).toHaveLength(2);
  expect(made[1]?.body).toBe(made[0]?.body);
  expect(made[1]?.voices).toEqual(made[0]?.voices);
  expect(vi.mocked(insert).mock.calls.length).toBe(logged);
  expect(x()).toBe(1);
});

it('leaves the tape of its transport alone where a body is dropped once closed', () => {
  const { t, sim, ball, play, x } = shared();
  play(0, 30);
  sim.close();
  t.seek(at(10));
  ball.drop();
  play(11, 30, at(30) - at(10));
  expect(x()).toBe(1);
});

it('keeps no voice a body cues in the simulation’s role once closed', () => {
  const track = vi.spyOn(Authored.prototype, 'track');
  const { sim, ball, play } = shared();
  play(0, 5);
  sim.close();
  const voice = ball.cue({
    patch: patch<object, Pose2>(0, () => ({ position: [3, 0] }), { writes: ['position'] }),
    role: sim.role,
  });
  expect(voice.state).not.toBe('done');
  expect(track).not.toHaveBeenCalled();
  track.mockRestore();
});
