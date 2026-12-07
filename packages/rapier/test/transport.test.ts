import R2 from '@dimforge/rapier2d-compat';
import { kit, mix, patch, sum, transport } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { channels2, type Pose2, physics } from '../src/index.js';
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
  sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  const frame = (f: number) => {
    t.sync(at(f));
    sim.step();
  };
  return { t, sim, frame };
}

it('shows no world at a time sought before the world was cued', () => {
  const { t, sim, frame } = joined(10);
  for (let f = 10; f <= 30; f++) frame(f);
  expect(sim.world()).toBeDefined();
  t.seek(at(5));
  expect(sim.world()).toBeUndefined();
});
