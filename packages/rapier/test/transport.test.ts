import R2 from '@dimforge/rapier2d-compat';
import { kit, mix, patch, sum, transport } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { type Body, channels2, type Pose2, physics } from '../src/index.js';
import { at } from './scenes.js';

await R2.init();

/** A transport with a mix of its own playing from frame 0, and a physics mix joining at frame `join`. */
function joined(join: number) {
  const t = transport({ history: { ms: 10_000, every: 250, tape } });
  const beside = mix<object, { x: number }>(kit({ x: sum() }), { transport: t, name: 'beside' });
  beside.cue({
    patch: patch<object, { x: number }>(10_000, (p) => ({ x: p }), { writes: ['x'] }),
    subjects: [{}],
  });
  for (let f = 0; f < join; f++) t.sync(at(f));
  const sim = physics<Pose2>(kit<Pose2>(channels2), { rapier: R2, name: 'world', transport: t });
  const body = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  const frame = (f: number) => {
    t.sync(at(f));
    sim.step();
  };
  return { t, sim, body, frame };
}

it('shows no world at a time sought before the world was cued', () => {
  const { t, sim, frame } = joined(10);
  for (let f = 10; f <= 30; f++) frame(f);
  expect(sim.world()).toBeDefined();
  t.seek(at(5));
  expect(sim.world()).toBeUndefined();
});

it("shows the world sought to a transport's own seek listener", () => {
  const { t, sim, frame } = joined(0);
  const y = () => (sim.world() as unknown as R2.World).getRigidBody(0).translation().y;
  let want = Number.NaN;
  for (let f = 0; f <= 60; f++) {
    frame(f);
    if (f === 30) want = y();
  }
  let heard = Number.NaN;
  t.onSeek(() => {
    heard = y();
  });
  t.seek(at(30));
  expect(heard).toBe(want);
  expect(y()).toBe(want);
});

it("shows the sought body pose to a transport's own seek listener", () => {
  const { t, sim, body, frame } = joined(0);
  const y = () => sim.mix.probe(body).position[1];
  let want: number | undefined;
  for (let f = 0; f <= 60; f++) {
    frame(f);
    if (f === 30) want = y();
  }
  expect(y()).not.toBe(want);
  let heard: number | undefined;
  t.onSeek(() => {
    heard = y();
  });
  t.seek(at(30));
  expect(heard).toBe(want);
});

it('recreates the world after a branch taken before its first cue', () => {
  const { t, sim, frame } = joined(10);
  t.sync(at(10));
  for (let f = 11; f <= 30; f++) frame(f);
  t.seek(at(10));
  const body = sim.body(R2.RigidBodyDesc.dynamic().setTranslation(4, 2), R2.ColliderDesc.ball(0.5));
  t.sync(t.timestamp + 100);
  sim.step();
  t.sync(t.timestamp + 100);
  sim.step();
  expect(sim.world()).toBeDefined();
  expect(sim.mix.probe(body).position[1]).toBeLessThan(2);
});

it('replays a body created inside a host call as the same body', () => {
  const { t, sim, frame } = joined(0);
  frame(0);
  frame(1);
  const seen: Body<Pose2, Record<string, never>>[] = [];
  sim.mix.call('spawn from host', () => {
    const body = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
    seen.push(body);
  });
  frame(2);
  frame(3);
  t.seek(at(0));
  t.sync(t.timestamp + 100);
  sim.step();
  expect(seen).toHaveLength(2);
  expect(seen[1]).toBe(seen[0]);
});

it('shows no world at a paused frame before the one that cued it', () => {
  const { t, sim, body, frame } = joined(3);
  t.rate = 0;
  t.sync(at(3));
  const before = sim.mix.seq;
  for (let f = 4; f <= 8; f++) frame(f);
  expect(sim.world()).toBeDefined();
  t.seek({ frame: before });
  expect(sim.world()).toBeUndefined();
  expect(sim.mix.probe(body).position).toEqual([0, 0]);
});

it.each([1, 12])(
  'plays on the world of a branch picked again after another replaced its first cue, %i frames at a time',
  (stride) => {
    const make = () => {
      const t = transport({ history: { ms: 10_000, every: 250, tape } });
      t.sync(at(0));
      const sim = physics<Pose2>(kit<Pose2>(channels2), {
        rapier: R2,
        name: 'world',
        transport: t,
      });
      const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
      for (let f = 1; f < 10; f++) t.sync(at(f));
      const poses: number[][] = [];
      const frame = (f: number, shift = 0) => {
        t.sync(at(f) + shift);
        sim.step();
        poses[f] = [...sim.mix.probe(ball).position];
      };
      return { t, sim, ball, poses, frame };
    };
    const { t, sim, ball, poses, frame } = make();
    for (let f = 10; f <= 40; f++) frame(f);
    ball.impulse([1, 0]);
    for (let f = 41; f <= 60; f++) frame(f);
    const want = poses.slice();
    t.seek(at(5));
    let shift = at(60) - at(5);
    ball.impulse([0, 5]);
    for (let f = 6; f <= 30; f++) frame(f, shift);
    expect(poses[30]).not.toEqual(want[30]);
    // The frame before the one the impulse was made in, so both branches lie ahead.
    t.seek(at(4));
    shift += at(30) - at(4);
    const first = t.tape?.branches().find((b) => !b.current);
    t.tape?.switchBranch(first?.id as number);
    const length = () => {
      let n = t.tape?.undoDepth() ?? 0;
      while (t.tape?.timestampAt(n) !== undefined) n++;
      return n;
    };
    const calls = length();
    for (let f = 4 + stride; f <= 60; f += stride) {
      frame(f, shift);
      if (f >= 10) expect([f, poses[f]]).toEqual([f, want[f]]);
    }
    expect(length()).toBe(calls);
    sim.close();
  },
);
