import R2 from '@dimforge/rapier2d-compat';
import { type HistoryOptions, kit, patch } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { channels2, type Pose2, physics } from '../src/index.js';
import { memory } from './scenes.js';

await R2.init();
const at = (f: number) => 1000 + (f * 1000) / 60;

/** Where the world has the ball and how fast it goes. */
function state(sim: ReturnType<typeof physics<Pose2>>) {
  const b = (sim.world() as unknown as R2.World).getRigidBody(0);
  const [t, v] = [b.translation(), b.linvel()];
  return { x: t.x, y: t.y, r: b.rotation(), vx: v.x, vy: v.y, vr: b.angvel() };
}

/** A ball held by a 500 ms authored voice at `[4, 0]` for `upto` frames, sought back to 1250 ms if `seek`. */
function still(seek: boolean, upto = 60) {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    history: { ms: 10_000, every: 250, tape },
  });
  const ball = sim.body(
    R2.RigidBodyDesc.dynamic().setTranslation(0, 10),
    R2.ColliderDesc.ball(0.5),
  );
  sim.sync(at(0));
  ball.simulated.weight = 0;
  ball.cue({
    patch: patch<object, Pose2>(500, () => ({ position: [4, 0] }), { writes: ['position'] }),
    role: sim.role,
  });
  for (let f = 1; f <= upto; f++) sim.sync(at(f));
  let host = upto;
  if (seek) {
    sim.mix.seek(1250);
    for (let f = 1; f <= 45; f++) sim.sync(at(++host));
  }
  return { now: sim.mix.now, ...state(sim) };
}

it('replays an authored hold whose voices had finished before a seek back into it', () => {
  expect(still(true)).toEqual(still(false));
});

it('replays an authored hold sought back while its voice still plays', () => {
  expect(still(true, 24)).toEqual(still(false));
});

/**
 * With no gravity, a ball carried from x 0 to 2 every 480 ms by an authored voice in the role and
 * let go at frame 61; given `back`, played to frame 90, sought back to frame `back` and played on.
 * Each frame from `back` on, as the world has the ball.
 */
function carried(back?: number) {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    gravity: [0, 0],
    history: { ms: 10_000, every: 250, tape },
  });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  let shift = 0;
  const frame = (f: number) => {
    sim.sync(at(f) + shift);
    return state(sim);
  };
  const out = [];
  for (let f = 0; f <= 90; f++) {
    out.push(frame(f));
    if (f === 0) {
      ball.simulated.weight = 0;
      ball.cue({
        patch: patch<object, Pose2>(480, (u) => ({ position: [u * 2, 0] }), {
          writes: ['position'],
        }),
        role: sim.role,
        loop: true,
      });
    }
    if (f === 60) ball.simulated.weight = 1;
  }
  if (back === undefined) return out;
  sim.mix.seek(at(back));
  shift += at(90) - at(back);
  const replayed = [];
  for (let f = back + 1; f <= 90; f++) replayed.push(frame(f));
  return replayed;
}

it('carries the speed of a hold sought back into through every frame of the replay', () => {
  const want = carried();
  expect(want[90]?.vx).toBeGreaterThan(0);
  expect(carried(28)).toEqual(want.slice(29));
});

it('hands a body back where its role showed it, leaving out a voice outside the role, as the README says', () => {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    gravity: [0, 0],
    history: { ms: 10_000, every: 250, tape },
  });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  sim.sync(at(0));
  ball.simulated.weight = 0;
  const hold = ball.cue({
    patch: patch<object, Pose2>(0, () => ({ position: [4, 0] }), { writes: ['position'] }),
    role: sim.role,
  });
  ball.cue({
    patch: patch<object, Pose2>(0, () => ({ position: [0, 1] }), { writes: ['position'] }),
  });
  for (let f = 1; f <= 10; f++) sim.sync(at(f));
  const shown = () => [...(sim.mix.probe(ball) as unknown as Pose2).position];
  expect(shown()).toEqual([4, 1]);
  ball.simulated.weight = 1;
  hold.weight = 0;
  for (let f = 11; f <= 30; f++) sim.sync(at(f));
  expect(shown()).toEqual([4, 1]);
});

it('holds a body for a voice a tag puts in the role', () => {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    gravity: [0, 0],
    roles: ['physics'],
    history: { ms: 10_000, every: 250, tape },
  });
  const ball = sim.body(
    R2.RigidBodyDesc.dynamic().setTranslation(0, 10),
    R2.ColliderDesc.ball(0.5),
  );
  sim.sync(at(0));
  ball.simulated.weight = 0;
  ball.cue({
    patch: patch<object, Pose2>(10_000, () => ({ position: [4, 0] }), { writes: ['position'] }),
    tags: [sim.role],
  });
  for (let f = 1; f <= 20; f++) sim.sync(at(f));
  // Without the hold, the ball would stay at x 0.
  expect(state(sim).x).toBeCloseTo(4, 6);
});

/**
 * A ball carried by an authored voice and handed back to the simulation at frame 60, as the world
 * has it each frame from there; given `pause`, synced once more at frame 59's mix time, paused.
 */
function handed(pause: boolean) {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    gravity: [0, 0],
    history: { ms: 10_000, every: 250, tape },
  });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  let shift = 0;
  const out = [];
  for (let f = 0; f <= 70; f++) {
    if (pause && f === 60) {
      sim.mix.rate = 0;
      shift += 1000 / 60;
      sim.sync(at(f) + shift - 1000 / 60);
      sim.mix.rate = 1;
    }
    sim.sync(at(f) + shift);
    if (f === 0) {
      ball.simulated.weight = 0;
      ball.cue({
        patch: patch<object, Pose2>(480, (u) => ({ position: [u * 2, 0] }), {
          writes: ['position'],
        }),
        role: sim.role,
        loop: true,
      });
    }
    if (f === 60) ball.simulated.weight = 1;
    if (f >= 60) out.push(state(sim));
  }
  return out;
}

it('keeps the speed of a hold through a paused frame', () => {
  const want = handed(false);
  expect(want[0]?.vx).toBeGreaterThan(0);
  const got = handed(true);
  got.forEach((s, i) => {
    expect(s.vx).toBeCloseTo(want[i]?.vx as number, 6);
    expect(s.x).toBeCloseTo(want[i]?.x as number, 6);
  });
});

/** A ball carried by an authored voice, as the world has it from frame 30 to 50; given `seek`, sought to where it stands at frame 30. */
function carriedFrom30(seek: boolean) {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    gravity: [0, 0],
    history: { ms: 10_000, every: 250, tape },
  });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  const out = [];
  for (let f = 0; f <= 50; f++) {
    sim.sync(at(f));
    if (f === 0) {
      ball.simulated.weight = 0;
      ball.cue({
        patch: patch<object, Pose2>(480, (u) => ({ position: [u * 2, 0] }), {
          writes: ['position'],
        }),
        role: sim.role,
        loop: true,
      });
    }
    if (f === 30 && seek) sim.mix.seek(sim.mix.now);
    if (f >= 30) out.push(state(sim));
  }
  return out;
}

it('keeps holding a body through a seek to the frame the mix stands on', () => {
  expect(carriedFrom30(true)).toEqual(carriedFrom30(false));
});

it('keeps the speed of a hold when its pose changes at the same mix time', () => {
  const sim = physics<Pose2>(kit<Pose2>(channels2), { rapier: R2, gravity: [0, 0], stepMs: 16 });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  ball.simulated.weight = 0;
  const authored = ball.cue({
    patch: patch<object, Pose2>(160, (u) => ({ position: [u * 10, 0], rotation: u }), {
      writes: ['position', 'rotation'],
    }),
    role: sim.role,
  });
  sim.sync(0);
  sim.sync(16);
  sim.mix.rate = 0;
  authored.seek(160 - 1e-6);
  sim.sync(32);
  expect(sim.mix.probe(ball).position[0]).toBeCloseTo(10, 5);
  ball.simulated.weight = 1;
  sim.mix.rate = 1;
  sim.sync(48);
  const got = state(sim);
  expect(got.x).toBeCloseTo(11, 5);
  expect(got.vx).toBeCloseTo(62.5, 5);
  expect(got.vr).toBeCloseTo(6.25, 5);
});

it('samples authored velocity from every positive advance, however short', () => {
  const sim = physics<Pose2>(kit<Pose2>(channels2), { rapier: R2, gravity: [0, 0], stepMs: 16 });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  ball.simulated.weight = 0;
  ball.cue({
    patch: patch<object, Pose2>(1000, (u) => ({ position: [u, 0] }), { writes: ['position'] }),
    role: sim.role,
  });
  sim.sync(0);
  sim.mix.rate = 1e-10; // 1.6e-9 mix ms per host frame, below the replay tolerance.
  for (let n = 1; n <= 10; n++) sim.sync(n * 16);
  ball.simulated.weight = 1;
  sim.mix.rate = 1;
  sim.sync(176);
  expect(state(sim).vx).toBeCloseTo(1, 6);
});

it('follows the selected branch when a seek parks an authored cue', () => {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    history: { ms: 10_000, tape },
  });
  try {
    const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
    sim.sync(0);
    sim.sync(16);
    const h = ball.cue({
      patch: patch<object, Pose2>(500, () => ({ position: [4, 0] }), { writes: ['position'] }),
      role: sim.role,
    });
    sim.sync(32);
    sim.mix.seek(0);
    expect(h.state).toBe('pending');
    const log = sim.mix.tape;
    if (log === undefined) throw new Error('missing tape');
    const fork = log.undoDepth();
    sim.mix.announce('other future');
    expect(h.state).toBe('done');
    log.goto(fork);
    const branch = log.branches().find((candidate) => !candidate.current);
    if (branch === undefined) throw new Error('missing original branch');
    log.switchBranch(branch.id);
    expect(h.state).toBe('pending');
  } finally {
    sim.close();
  }
});

/** A falling ball with its simulation weighted out, over 100 ms of memory and a store. */
function fallen(make: NonNullable<HistoryOptions['tape']> = tape) {
  // Named by `as`, a finished cue leaves memory for the store.
  const pinned = {
    patch: patch<object, Pose2>(60, () => ({ position: [4, 0] }), { writes: ['position'] }),
    role: 'physics',
    as: { kind: 'pin', data: null },
  };
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    stepMs: 10,
    name: 'fallen',
    history: { ms: 100, every: 50, tape: make, store: memory(), revive: () => pinned },
  });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  ball.simulated.weight = 0;
  let host = -10;
  const play = (frames: number) => {
    for (let n = 0; n < frames; n++) {
      host += 10;
      sim.sync(host);
    }
  };
  const pin = () => ball.cue(pinned);
  return { sim, play, pin };
}

const collected = async () => {
  await new Promise((resolve) => setTimeout(resolve, 0));
  (globalThis as { gc?: () => void }).gc?.();
  await new Promise((resolve) => setTimeout(resolve, 0));
};

it('holds a body again for a finished cue the mix plays again after a seek to before it', async () => {
  const { sim, play, pin } = fallen();
  play(11);
  const cue = pin();
  play(3);
  const want = state(sim);
  expect(want.x).toBe(4);
  play(100);
  expect(cue.state).toBe('done');
  await sim.mix.prepare(50);
  sim.mix.seek(50);
  play(8);
  expect(sim.mix.now).toBe(130);
  expect(state(sim)).toEqual(want);
});

it('lets go of the handles a replayed host call cued before', async () => {
  const { sim, play, pin } = fallen();
  const handles: WeakRef<object>[] = [];
  play(11);
  sim.mix.call('pin', () => {
    handles.push(new WeakRef(pin()));
  });
  play(50);
  for (let n = 0; n < 5; n++) {
    await sim.mix.prepare(50);
    sim.mix.seek(50);
    play(56);
  }
  expect(handles).toHaveLength(6);
  await collected();
  expect(handles.filter((h) => h.deref() !== undefined).length).toBeLessThanOrEqual(1);
});

it('lets go of the handles of finished cues a store has, once the tape has let go of the calls', async () => {
  const { play, pin } = fallen((target, options) => tape(target, { ...options, historyLimit: 2 }));
  const handles: WeakRef<object>[] = [];
  for (let n = 0; n < 5; n++) {
    handles.push(new WeakRef(pin()));
    play(20);
  }
  pin();
  pin();
  play(50);
  await collected();
  expect(handles.filter((h) => h.deref() !== undefined)).toEqual([]);
});
