import R2 from '@dimforge/rapier2d-compat';
import { type Handle, type HistoryStore, kit, patch } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FrameLog } from '../src/frames.js';
import { Authored } from '../src/holds.js';
import { channels2, type Pose2, physics } from '../src/index.js';
import { memory } from './scenes.js';

await R2.init();

/** The log of the physics made in the test. */
let log: FrameLog;
/** The numbers of the frames up to `seq` whose holds it has in memory. */
const inMemory = (seq: number) =>
  Array.from({ length: seq + 1 }, (_, n) => n).filter((n) => log.holdsAt(n) !== undefined);
/** The engine’s numbered frame lookup, as used by the physics history. */
const numbered = (mix: unknown) =>
  (mix as { transport: { frames: { numbered(seq: number): unknown } } }).transport.frames;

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

it('samples both hold velocities from the last completed frame when a probe throws', () => {
  const bodies = [0, 1].map((key) => ({
    key,
    simulated: { id: key, state: 'playing' } as unknown as Handle<object>,
    voice: { id: key + 2, state: 'playing' } as unknown as Handle<object>,
  }));
  let x = 0;
  let fail = false;
  const authored = new Authored<(typeof bodies)[number]>({
    keep: () => 100,
    paged: false,
    voices: () => bodies.map((body) => body.voice),
    present: () => true,
    shownOf(body) {
      if (fail && body.key === 1) throw new Error('probe failed');
      return { position: [x, 0], rotation: 0 };
    },
    weightOf: (voice) => Number(voice.id >= 2),
  });
  for (const body of bodies) authored.track(body, body.voice, 0);
  authored.hold(0);
  x = 10;
  fail = true;
  expect(() => authored.hold(10)).toThrow('probe failed');
  x = 20;
  fail = false;
  authored.hold(20);
  for (const key of [0, 1]) {
    expect(authored.holding[key]?.before?.position).toEqual([0, 0]);
    expect(authored.holding[key]?.dt).toBe(20);
  }
});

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

it.each([false, true])('keeps exactly the seekable paused holds (reset host %s)', (reset) => {
  const { sim, read } = posed(200);
  sim.sync(10000);
  sim.mix.rate = 0;
  const frames = numbered(sim.mix);
  const paused: number[] = [];
  for (let n = 1; n <= 65; n++) {
    read.x = n;
    sim.sync((reset && n > 10 ? 0 : 10000) + n * 10);
    paused.push(sim.mix.seq);
    if (n === 25 || n === 65) {
      const kept = paused.filter((seq) => frames.numbered(seq) !== undefined);
      expect.soft(inMemory(sim.mix.seq).filter((seq) => paused.includes(seq))).toEqual(kept);
    }
  }
});

it.each([false, true])('expires prepared holds at both pause times (nearby %s)', async (nearby) => {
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
  const early = pause(nearby ? 70 : 10, 100)[5] as number;
  sim.mix.rate = 1;
  for (let n = 0; n < (nearby ? 10 : 60); n++) step();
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
  // Every restored hold expires with the preparation unless its numbered frame is still held.
  expect(inMemory(now)).toEqual(
    held.filter((seq) => numbered(sim.mix).numbered(seq) !== undefined),
  );

  if (nearby) return;
  await sim.mix.prepare({ frame: early });
  step();
  sim.mix.seek({ frame: early });
  ball.simulated.weight = 1;
  sim.mix.rate = 1;
  step();
  const x = (sim.world() as unknown as R2.World).getRigidBody(0).translation().x;
  expect(x).toBe(105);
});

it.each([false, true])('replays prepared pushes after another sync (rebase %s)', async (rebase) => {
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
  if (rebase) sim.mix.rebase();
  sim.sync(rebase ? 2010 : 1010);
  sim.sync(rebase ? 2020 : 1020);
  sim.mix.seek(70);
  expect(vx()).toBeCloseTo(want, 5);
});

it('releases from the last logged hold after seeking back and then forward', () => {
  const { sim, ball, read } = posed(1000);
  for (const at of [0, 100, 200]) {
    read.x = at / 10;
    sim.sync(at);
  }
  sim.mix.announce('end');
  sim.mix.seek(100);
  sim.mix.seek(200);
  ball.simulated.weight = 1;
  sim.sync(210);
  const body = (sim.world() as unknown as R2.World).getRigidBody(0);
  expect(body.translation().x).toBeCloseTo(21);
  expect(body.linvel().x).toBeCloseTo(100);
});

it('keeps the time of a pose sample through two seeks inside a long frame', () => {
  const { sim, ball, read } = posed(1000);
  for (const at of [0, 100, 200]) {
    read.x = at / 10;
    sim.sync(at);
  }
  sim.mix.announce('end');
  sim.mix.seek(100);
  sim.mix.seek(140);
  sim.mix.seek(150);
  read.x = 16;
  sim.sync(210);
  ball.simulated.weight = 1;
  sim.sync(220);
  const body = (sim.world() as unknown as R2.World).getRigidBody(0);
  expect(body.linvel().x).toBeCloseTo(100);
});

it('still tracks a seekable hold after seeking over its whole cue', () => {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    gravity: [0, 0],
    stepMs: 10,
    history: { ms: 1000, every: 50, tape },
  });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  ball.simulated.weight = 0;
  for (let at = 0; at <= 500; at += 10) sim.sync(at);
  ball.cue({
    patch: patch<object, Pose2>(300, () => ({ position: [7, 0] }), { writes: ['position'] }),
    role: sim.role,
  });
  for (let at = 510; at <= 900; at += 10) sim.sync(at);
  sim.mix.announce('past the hold');
  sim.mix.seek(100);
  sim.sync(910);
  sim.mix.seek(900);
  for (let at = 920; at <= 1510; at += 10) sim.sync(at);
  sim.mix.seek(700);
  sim.sync(1520);
  expect(log.holdsAt(sim.mix.seq)?.holds[ball.key]?.now.position).toEqual([7, 0]);
});
