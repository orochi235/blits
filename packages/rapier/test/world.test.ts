import R2 from '@dimforge/rapier2d-compat';
import { expect, it } from 'vitest';
import { dimsOf, type RapierWorld } from '../src/rapier.js';
import { applyLog, type Entry, type State } from '../src/world.js';

await R2.init();

it('takes a body back out of the world when one of its colliders fails', () => {
  const world = new R2.World({ x: 0, y: 0 });
  const state: State = { bytes: null, world: null, handles: new Map(), t: Number.NaN };
  const bad = { create: 'not a collider' };
  const log: Entry[] = [
    {
      at: 0,
      seq: 0,
      key: 0,
      kind: 'add',
      desc: R2.RigidBodyDesc.dynamic(),
      colliders: [R2.ColliderDesc.ball(0.5), bad],
    },
  ];
  const w = world as unknown as RapierWorld;
  const create = w.createCollider.bind(w);
  w.createCollider = (desc, parent) => {
    if ((desc as unknown) === bad) throw new Error('bad collider');
    return create(desc, parent);
  };
  expect(() => applyLog(state, w, log, 10, 0, dimsOf(R2 as never))).toThrow('bad collider');
  expect(world.bodies.len()).toBe(0);
  expect(world.colliders.len()).toBe(0);
  expect(state.handles.size).toBe(0);
});
