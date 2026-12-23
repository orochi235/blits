import R2 from '@dimforge/rapier2d-compat';
import { type HistoryStore, kit, type Paged, patch } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FrameLog } from '../src/frames.js';
import { channels2, type Pose2, physics } from '../src/index.js';

await R2.init();

/** The log of the physics made in the test. */
let log: FrameLog;
/** The numbers of the frames up to `seq` whose holds it has in memory. */
const inMemory = (seq: number) =>
  Array.from({ length: seq + 1 }, (_, n) => n).filter((n) => log.holdsAt(n) !== undefined);
beforeEach(() => {
  const hold = FrameLog.prototype.hold;
  vi.spyOn(FrameLog.prototype, 'hold').mockImplementation(function (this: FrameLog, ...args) {
    log = this;
    hold.apply(this, args);
  });
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** A store in memory, which gives back everything it has. */
function memory(): HistoryStore {
  const held = new Map<string, Paged>();
  return {
    page(out) {
      for (const r of out)
        held.set(JSON.stringify([r.mix, r.stream, r.voice, r.subject, r.seq]), r);
    },
    load: async () => [...held.values()],
    cut(seq) {
      for (const [k, r] of held) if (r.seq > seq) held.delete(k);
    },
  };
}

/** A ball shown and held at `[x, 0]`, as an authored voice reads `x` each frame. */
function posed(ms: number, store?: HistoryStore) {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    gravity: [0, 0],
    stepMs: 10,
    name: 'held',
    history: { ms, every: 50, tape, ...(store ? { store } : {}) },
  });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  const read = { x: 0 };
  ball.simulated.weight = 0;
  ball.cue({
    patch: patch<object, Pose2>(0, () => ({ position: [read.x, 0] }), { writes: ['position'] }),
    role: sim.role,
  });
  return { sim, ball, read };
}

it.each([false, true])(
  'lets go of the holds of a future left by a seek back, with a branch cut %s',
  (cuts) => {
    const { sim } = posed(1000);
    let host = 0;
    for (; host <= 100; host += 10) sim.sync(host);
    for (let n = 0; n < 20; n++) {
      sim.mix.seek(50);
      if (cuts) sim.mix.announce('cut');
      for (let f = 0; f < 5; f++, host += 10) sim.sync(host);
    }
    // One for each frame from 0 to 100, and the frame of the last seek.
    expect(inMemory(sim.mix.seq).length).toBeLessThanOrEqual(12);
  },
);

it('keeps the holds a prepare loaded for the seek, then ages them out while still paused', async () => {
  const { sim, ball, read } = posed(200, memory());
  let host = 0;
  const step = () => {
    sim.sync(host);
    host += 10;
  };
  const pause = (frames: number, from: number) => {
    sim.mix.rate = 0;
    const seqs: number[] = [];
    for (let n = 0; n < frames; n++) {
      read.x = from + n;
      step();
      seqs.push(sim.mix.seq);
    }
    return seqs;
  };
  for (let n = 0; n < 3; n++) step();
  const early = pause(10, 100)[5] as number;
  sim.mix.rate = 1;
  for (let n = 0; n < 60; n++) step();
  const later = pause(60, 200)[5] as number;
  const now = sim.mix.seq;
  const held = inMemory(now);
  expect(held).not.toContain(early);
  expect(held).not.toContain(later);

  await sim.mix.prepare({ frame: early });
  expect(inMemory(now)).toEqual(expect.arrayContaining([early, later]));
  // The host syncs again at the time the load landed at, then moves on.
  host -= 10;
  step();
  step();
  expect(inMemory(now)).toEqual(expect.arrayContaining([early, later]));
  for (let n = 0; n < 40; n++) step();
  // Down to those within the memory's length, as before the load.
  expect(inMemory(now)).toEqual(held.filter((seq) => seq < later));

  await sim.mix.prepare({ frame: early });
  step();
  sim.mix.seek({ frame: early });
  ball.simulated.weight = 1;
  sim.mix.rate = 1;
  step();
  const x = (sim.world() as unknown as R2.World).getRigidBody(0).translation().x;
  expect(x).toBe(105);
});

it('replays the pushes a prepare loaded when the host syncs on before the seek', async () => {
  const { sim, ball } = posed(100, memory());
  ball.simulated.weight = 1;
  let force = 1;
  ball.drive({
    patch: patch<object, Pose2>(0, () => ({ force: [force, 0] }), { writes: ['force'] }),
  });
  const vx = () => (sim.world() as unknown as R2.World).getRigidBody(0).linvel().x;
  let want = 0;
  for (let t = 0; t <= 1000; t += 10) {
    if (t === 100) force = 50;
    sim.sync(t);
    if (t === 70) want = vx();
  }
  expect(want).toBeGreaterThan(0);
  await sim.mix.prepare(70);
  sim.sync(1010);
  sim.sync(1020);
  sim.mix.seek(70);
  expect(vx()).toBeCloseTo(want, 5);
});
