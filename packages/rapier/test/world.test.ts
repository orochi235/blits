import R2 from '@dimforge/rapier2d-compat';
import { expect, it } from 'vitest';
import { dimsOf, type RapierWorld } from '../src/rapier.js';
import { applyLog, copy, createWorlds, type Entry, type State, step } from '../src/world.js';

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

it('holds no more than one rebuilt world beside the live one, however many copies are read', () => {
  const worlds = createWorlds(R2 as never);
  const live = worlds.create({ x: 0, y: -9.81 });
  worlds.keep(live);
  const copies = Array.from({ length: 5 }, () => copy(live));
  for (const c of copies) worlds.of(c);
  const rebuilt = [live, ...copies].filter((s) => s.world !== null);
  expect(rebuilt).toEqual([live, copies[4]]);
  // One let go is rebuilt from its snapshot when read again.
  expect(worlds.of(copies[0] as State)).toBeDefined();
  worlds.free();
});

it('keeps user data by reference in copied and shelved worlds', () => {
  const original = { original: true };
  const assigned = { assigned: true };
  const worlds = createWorlds(R2 as never, new Map([[0, original]]));
  const live = worlds.create({ x: 0, y: 0 });
  worlds.keep(live);
  const body = worlds.of(live).createRigidBody(R2.RigidBodyDesc.dynamic() as never);
  live.handles.set(0, body.handle);
  body.userData = original;
  const before = copy(live);
  body.userData = assigned;
  const after = copy(live);
  body.userData = undefined;
  const cleared = copy(live);
  expect(worlds.of(before).getRigidBody(body.handle).userData).toBe(original);
  expect(worlds.of(after).getRigidBody(body.handle).userData).toBe(assigned);
  expect(worlds.of(cleared).getRigidBody(body.handle).userData).toBeUndefined();
  expect(worlds.of(after).getRigidBody(body.handle).userData).toBe(assigned);
  worlds.free();
});

it.each([
  ['addForce', 0],
  ['addTorque', 0],
  ['addForce', 1],
  ['addTorque', 1],
] as const)('leaves no push in the world when %s fails on body %i', (method, failing) => {
  const world = new R2.World({ x: 0, y: 0 });
  const handles = new Map<number, number>();
  for (const key of [0, 1]) {
    const body = world.createRigidBody(R2.RigidBodyDesc.dynamic());
    world.createCollider(R2.ColliderDesc.ball(0.5), body);
    handles.set(key, body.handle);
  }
  const state: State = { bytes: null, world: null, handles, t: 0 };
  const w = world as unknown as RapierWorld;
  const pushes = { 0: [2, 0, 1], 1: [0, 3, 1] };
  const push = { at: 10, seq: 1, pushes, holds: {}, goals: {} };
  const take = () => step(state, w, [], push, 10, 10, 0, dimsOf(R2 as never));
  const body = world.getRigidBody(handles.get(failing) as number);
  Object.assign(body, {
    [method]: () => {
      throw new Error('refused');
    },
  });
  expect(take).toThrow('refused');
  Reflect.deleteProperty(body, method);
  for (const handle of handles.values()) {
    expect(world.getRigidBody(handle).userForce()).toEqual({ x: 0, y: 0 });
    expect(world.getRigidBody(handle).userTorque()).toBe(0);
  }
  world.free();
});

it('applies the new hold when a failed step is retried with a different pose', () => {
  const world = new R2.World({ x: 0, y: 0 });
  const body = world.createRigidBody(R2.RigidBodyDesc.dynamic());
  const state: State = { bytes: null, world: null, handles: new Map([[0, body.handle]]), t: 0 };
  const w = world as unknown as RapierWorld;
  const take = (x: number) =>
    step(
      state,
      w,
      [],
      {
        at: 10,
        seq: 1,
        pushes: { 0: [1, 0, 0] },
        holds: { 0: { now: { position: [x, 0], rotation: 0 }, before: undefined, dt: 0 } },
        goals: {},
      },
      10,
      10,
      0,
      dimsOf(R2 as never),
    );
  const addForce = body.addForce;
  body.addForce = () => {
    throw new Error('refused');
  };
  expect(() => take(4)).toThrow('refused');
  body.addForce = addForce;
  take(8);
  expect(body.translation().x).toBeCloseTo(8);
  world.free();
});

it.each(['addForce', 'addTorque'] as const)(
  'commits the completed step and retries only outstanding pushes after inverse %s fails',
  (method) => {
    const world = new R2.World({ x: 0, y: 0 });
    const bodies = [0, 1].map(() => {
      const body = world.createRigidBody(R2.RigidBodyDesc.dynamic());
      world.createCollider(R2.ColliderDesc.ball(0.5), body);
      return body;
    });
    const handles = new Map(bodies.map((body, key) => [key, body.handle]));
    const state: State = { bytes: null, world: null, handles, t: 0 };
    const w = world as unknown as RapierWorld;
    const push = { at: 10, seq: 1, pushes: { 0: [2, 0, 1], 1: [0, 3, 1] }, holds: {}, goals: {} };
    const take = (to: number) => {
      if (state.t < to) step(state, w, [], push, to, 10, 0, dimsOf(R2 as never));
    };
    const [body] = bodies as [R2.RigidBody, R2.RigidBody];
    const force = body.addForce.bind(body);
    const torque = body.addTorque.bind(body);
    let fail = true;
    const refuse = () => {
      if (!fail) return;
      fail = false;
      throw new Error('inverse refused');
    };
    if (method === 'addForce')
      body.addForce = (value, wake) => {
        if (value.x < 0) refuse();
        force(value, wake);
      };
    else
      body.addTorque = (value, wake) => {
        if (value < 0) refuse();
        torque(value, wake);
      };

    expect(() => take(10)).toThrow('inverse refused');
    expect.soft(bodies[1]?.userForce()).toEqual({ x: 0, y: 0 });
    expect.soft(bodies[1]?.userTorque()).toBe(0);
    expect.soft(state.t).toBe(10);
    const speed = body.linvel().x;
    take(10);
    expect(body.linvel().x).toBe(speed);
    take(20);
    for (const pushed of bodies) {
      expect(pushed.userForce()).toEqual({ x: 0, y: 0 });
      expect(pushed.userTorque()).toBe(0);
    }
    world.free();
  },
);
