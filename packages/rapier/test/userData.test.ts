import R2 from '@dimforge/rapier2d-compat';
import { kit } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { channels2, type Pose2, physics } from '../src/index.js';
import { at } from './scenes.js';

await R2.init();

class Tag {
  #name = 'player';
  get name() {
    return this.#name;
  }
}

/** A world of one body described with `given`, and what the body in the world holds now. */
function holding(given: unknown) {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    history: { ms: 10_000, every: 250, tape },
  });
  const desc = R2.RigidBodyDesc.dynamic().setTranslation(0, 2).setUserData(given);
  sim.body(desc, R2.ColliderDesc.ball(0.5));
  const live = () => (sim.world() as unknown as R2.World).getRigidBody(0);
  return { sim, desc, live };
}

it("gives a body in the world the host's own userData, whatever it is", () => {
  for (const given of [new Map([['kind', 'player']]), new Tag(), { kind: 'player' }, 'player']) {
    const { sim, desc, live } = holding(given);
    // The rest of the description is a copy, which the host may reuse for another body.
    desc.translation.y = 50;
    sim.sync(at(0));
    sim.sync(at(1));
    expect(live().userData).toBe(given);
    expect(live().translation().y).toBeLessThan(3);
    sim.close();
  }
});

it("keeps a body's userData through a seek back and the frames played after it", () => {
  const given = new Tag();
  const { sim, live } = holding(given);
  for (let f = 0; f <= 40; f++) sim.sync(at(f));
  sim.mix.seek(at(30));
  expect(live().userData).toBe(given);
  sim.sync(at(41));
  expect(live().userData).toBe(given);
  sim.close();
});
