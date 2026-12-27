import R2 from '@dimforge/rapier2d-compat';
import { kit, patch, transport } from '@msb235/blits';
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
    const b = world?.bodies.getAll().find((body) => body.isDynamic());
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

it.each([
  { over: 0 },
  { over: 200 },
  { over: 0, history: false },
  { over: 0, rate: 0.7 },
  { over: 90, grid: 40 },
])('plays the world on through a mute, %o', ({ over, ...opts }) => {
  const run = (muted: boolean) => {
    const s = falling(opts);
    const out: unknown[] = [];
    const push = patch<object, Pose2>(0, () => ({ force: [1, 0] }), { writes: ['force'] });
    for (let f = 0; f <= 60; f++) {
      if (f === 20) {
        if (muted) s.sim.mix.mute({ over });
        // Its pushes end with every other voice's, so the run compared drops them too.
        else s.sim.mix.touch();
      }
      if (f === 40) s.box.drive({ patch: push });
      s.sim.sync(at(f));
      if (f === 30) s.box.impulse([0, 1]);
      out.push(s.state());
    }
    if (opts.history !== false) {
      s.sim.mix.seek(at(10));
      out.push(s.state());
      s.sim.mix.seek(at(35));
      out.push(s.state());
      s.sim.mix.seek(at(10));
      const shift = at(60) - at(10);
      for (let f = 11; f <= 60; f++) {
        s.sim.sync(at(f) + shift);
        out.push(s.state());
      }
    }
    s.sim.close();
    return out;
  };
  const want = run(false);
  expect(want.at(-1)).toBeDefined();
  expect(run(true)).toEqual(want);
});

it('plays the world on where it is read between a mute on a paused mix and the next step', () => {
  const t = transport({ history: { ms: 10_000, every: 250, tape } });
  const sim = physics<Pose2>(kit<Pose2>(channels2), { rapier: R2, name: 'world', transport: t });
  sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  const y = () => (sim.world() as unknown as R2.World).getRigidBody(0).translation().y;
  for (let f = 0; f <= 20; f++) {
    t.sync(at(f));
    sim.step();
  }
  const want = y();
  expect(want).toBeLessThan(0);
  t.rate = 0;
  sim.mix.mute({ over: 0 });
  for (let f = 21; f <= 23; f++) {
    t.sync(at(f));
    expect(y()).toBe(want);
    sim.step();
    expect(y()).toBe(want);
  }
  sim.close();
});
