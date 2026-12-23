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
