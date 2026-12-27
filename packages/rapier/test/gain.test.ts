import R2 from '@dimforge/rapier2d-compat';
import { kit, patch } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { channels2, type Pose2, physics } from '../src/index.js';
import { at } from './scenes.js';

await R2.init();

/** A box falling onto a floor, pushed sideways, with an impulse up at frame 30. */
function falling(opts: { history?: boolean; grid?: number; rate?: number } = {}) {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    ...(opts.history === false ? {} : { history: { ms: 10_000, every: 250, tape } }),
    ...(opts.grid === undefined ? {} : { grid: opts.grid }),
  });
  if (opts.rate !== undefined) sim.mix.rate = opts.rate;
  sim.body(R2.RigidBodyDesc.fixed(), R2.ColliderDesc.cuboid(10, 0.1));
  const box = sim.body(
    R2.RigidBodyDesc.dynamic().setTranslation(0, 2),
    R2.ColliderDesc.cuboid(0.25, 0.25),
  );
  const state = () => {
    const world = sim.world() as unknown as R2.World | undefined;
    const b = world?.getRigidBody(1);
    return b && [world?.bodies.len(), b.translation().x, b.translation().y, b.linvel().y];
  };
  return { sim, box, state };
}

it.each([undefined, 40])(
  'keeps the world at gain 0 and shows it again at 1, on grid %s',
  (grid) => {
    const want = falling(grid === undefined ? {} : { grid });
    const got = falling(grid === undefined ? {} : { grid });
    for (let f = 0; f <= 40; f++) {
      if (f === 10) got.sim.mix.gain = 0;
      if (f === 30) got.sim.mix.gain = 1;
      want.sim.sync(at(f));
      got.sim.sync(at(f));
      expect([f, got.state()]).toEqual([f, want.state()]);
      // Read again in the same frame, and after a read elsewhere, it is the same world.
      got.sim.mix.project(at(f) + 5);
      expect(got.sim.world()).toBe(got.sim.world());
      const shown = got.sim.mix.probe(got.box).position;
      expect(shown).toEqual(f >= 10 && f < 30 ? [0, 0] : want.sim.mix.probe(want.box).position);
    }
    got.sim.mix.seek(at(20));
    want.sim.mix.seek(at(20));
    expect(got.state()).toEqual(want.state());
  },
);

it('holds the bodies added before a world first read at gain 0', () => {
  const { sim } = falling();
  sim.mix.gain = 0;
  sim.sync(at(0));
  expect((sim.world() as unknown as R2.World).bodies.len()).toBe(2);
});
