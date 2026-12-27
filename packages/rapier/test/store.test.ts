import R2 from '@dimforge/rapier2d-compat';
import R3 from '@dimforge/rapier3d-compat';
import { type HistoryStore, kit, mix, type Paged, patch, sum, transport } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import {
  channels2,
  channels3,
  type Physics,
  type Pose2,
  type Pose3,
  physics,
  physicsStore,
} from '../src/index.js';
import { at, FRAME, memory } from './scenes.js';

/** A store that keeps each record only as JSON text, so anything but plain data is lost or throws. */
function jsonStore(): HistoryStore & { size(): number; frames(): Paged[] } {
  const held = new Map<string, string>();
  const id = (p: Paged) => [p.mix, p.stream, p.voice, p.subject, p.seq].join('|');
  return {
    size: () => held.size,
    frames: () =>
      [...held.values()]
        .map((s) => JSON.parse(s) as Paged)
        .filter((p) => p.stream === 'host' && p.subject === 'blits-rapier frames'),
    page(out) {
      for (const p of out) held.set(id(p), JSON.stringify(p));
    },
    async load() {
      return [...held.values()].map((s) => JSON.parse(s) as Paged);
    },
    cut(seq) {
      for (const [k, s] of held) if ((JSON.parse(s) as Paged).seq > seq) held.delete(k);
    },
  };
}

const swing = <O>(force: (u: number) => Partial<O>) =>
  patch<object, O>(2000, (phase) => force(Math.sin(phase * Math.PI * 2)), {
    writes: ['force'] as (keyof O)[],
  });

/**
 * Three boxes on a floor, one swung by a force and one kicked at frame 40, paging past 500 ms.
 * `shared` puts the world on a transport beside a mix of its own, whose store is wrapped by
 * `physicsStore` unless `shared` is `'unwrapped'`.
 */
function scene(dims: 2 | 3, store?: HistoryStore, shared?: true | 'unwrapped') {
  const history = {
    ms: 500,
    every: 250,
    tape,
    ...(store ? { store: shared === true ? physicsStore(store) : store } : {}),
  };
  const t = shared === undefined ? undefined : transport({ history });
  const opts = t === undefined ? { history, name: 'world' } : { transport: t, name: 'world' };
  const sim = (
    dims === 2
      ? physics<Pose2>(kit<Pose2>(channels2), { rapier: R2, ...opts })
      : physics<Pose3>(kit<Pose3>(channels3), { rapier: R3, ...opts })
  ) as Physics<Pose2 | Pose3, Record<string, never>>;
  // A mix beside the world on the transport, so a seek moves both.
  const beside =
    t && mix<object, { x: number }>(kit({ x: sum() }), { transport: t, name: 'beside' });
  const dot = {};
  beside?.cue({
    patch: patch<object, { x: number }>(10_000, (p) => ({ x: p }), { writes: ['x'] }),
    subjects: [dot],
  });
  const R = dims === 2 ? R2 : R3;
  const v = (x: number, y: number) => (dims === 2 ? [x, y] : [x, y, 0]);
  sim.body(
    R.RigidBodyDesc.fixed(),
    dims === 2 ? R2.ColliderDesc.cuboid(10, 0.1) : R3.ColliderDesc.cuboid(10, 0.1, 10),
  );
  const bodies = [0, 1, 2].map((i) => {
    const d = R.RigidBodyDesc.dynamic() as unknown as {
      setTranslation(...xs: number[]): unknown;
    };
    d.setTranslation(...v(i * 0.3, 2 + i * 1.1));
    return sim.body(
      d,
      dims === 2 ? R2.ColliderDesc.cuboid(0.25, 0.25) : R3.ColliderDesc.cuboid(0.25, 0.25, 0.25),
    );
  });
  bodies[0]?.drive({ patch: swing<Pose2 | Pose3>((u) => ({ force: v(u * 4, 0) }) as never) });
  let shift = 0;
  let kicked = false;
  return {
    sim,
    bodies,
    beside: () => (beside?.probe(dot) as { x: number } | undefined)?.x,
    frame(f: number) {
      if (t === undefined) sim.sync(at(f) + shift);
      else {
        t.sync(at(f) + shift);
        sim.step();
      }
      if (f === 40 && !kicked) {
        kicked = true;
        bodies[2]?.impulse(v(0.4, 1));
      }
      return bodies.map((b) => {
        const p = sim.mix.probe(b) as { position: number[]; rotation: unknown };
        return [[...p.position], structuredClone(p.rotation)];
      });
    },
    async seek(from: number, to: number) {
      if (t === undefined) {
        await sim.mix.prepare(at(to));
        sim.mix.seek(at(to));
      } else {
        await t.prepare(at(to));
        t.seek(at(to));
      }
      shift += at(from) - at(to);
    },
  };
}

describe.each([2, 3] as const)('%iD, with a history store', (dims) => {
  it('pages the world as plain data and replays a seek back past memory exactly', async () => {
    const frames = 300;
    const straight = scene(dims);
    const want = [];
    for (let f = 0; f <= frames; f++) want.push(straight.frame(f));

    const store = jsonStore();
    const sought = scene(dims, store);
    for (let f = 0; f <= frames; f++) sought.frame(f);
    expect(store.size()).toBeGreaterThan(0);
    // 20 frames is far past the 500 ms memory reaches, and before the kick at frame 40.
    await sought.seek(frames, 20);
    const got = [];
    for (let f = 21; f <= frames; f++) got.push(sought.frame(f));

    expect(got).toEqual(want.slice(21));
    expect(want[21]).not.toEqual(want[frames]);
    expect(FRAME * (frames - 20)).toBeGreaterThan(500);
  });

  it('pages the log of frames past memory, brings it back for a seek, and cuts its future', async () => {
    const frames = 1200;
    const straight = scene(dims);
    const want = [];
    for (let f = 0; f <= frames; f++) want.push(straight.frame(f));

    const store = jsonStore();
    const sought = scene(dims, store);
    for (let f = 0; f <= frames; f++) sought.frame(f);
    // 500 ms of memory, 250 between copies and two steps' margin keep 47 frames; the rest are paged.
    const paged = store.frames().length;
    expect(paged).toBeGreaterThanOrEqual(frames - 48);
    expect(paged).toBeLessThanOrEqual(frames);

    await sought.seek(frames, 20);
    // What was paged after frame 20 is cut, so the store holds only what comes before it.
    expect(Math.max(...store.frames().map((p) => p.at))).toBeLessThanOrEqual(at(20));
    const got = [];
    for (let f = 21; f <= frames; f++) got.push(sought.frame(f));

    expect(got).toEqual(want.slice(21));
    // Played forward again, the log is paged again, one record a frame.
    const ats = store.frames().map((p) => p.at);
    expect(new Set(ats).size).toBe(ats.length);
    expect(ats.length).toBeGreaterThanOrEqual(frames - 48);
  });
  it("replays from the world's latest copy before the time sought, when the store returns everything", async () => {
    const frames = 1200;
    const straight = scene(dims);
    const want = [];
    for (let f = 0; f <= frames; f++) want.push(straight.frame(f));

    const inner = jsonStore();
    const loads: number[] = [];
    const store: HistoryStore = {
      ...inner,
      load(t) {
        loads.push(t);
        return inner.load(t);
      },
    };
    const sought = scene(dims, store);
    for (let f = 0; f <= frames; f++) sought.frame(f);
    await sought.seek(frames, 600);
    // Copies are 250 ms apart, so the replay starts within one of the time sought, not at the first.
    expect(Math.min(...loads)).toBeGreaterThan(at(600) - 300);
    const got = [];
    for (let f = 601; f <= frames; f++) got.push(sought.frame(f));
    expect(got).toEqual(want.slice(601));
  });
  it('replays a seek back past memory through a store already wrapped by physicsStore', async () => {
    const frames = 1200;
    const straight = scene(dims);
    const want = [];
    for (let f = 0; f <= frames; f++) want.push(straight.frame(f));

    const store = jsonStore();
    const sought = scene(dims, physicsStore(store));
    for (let f = 0; f <= frames; f++) sought.frame(f);
    await sought.seek(frames, 20);
    const got = [];
    for (let f = 21; f <= frames; f++) got.push(sought.frame(f));
    expect(got).toEqual(want.slice(21));
  });

  it('replays a seek forward past what memory reached, after a seek back past memory', async () => {
    const straight = scene(dims);
    const want = [];
    for (let f = 0; f <= 300; f++) want.push(straight.frame(f));

    const sought = scene(dims, jsonStore());
    for (let f = 0; f <= 240; f++) sought.frame(f);
    await sought.seek(240, 38);
    // Forward with no frame between, so the world steps the whole stretch at once, from frames paged.
    await sought.seek(38, 132);
    const got = [];
    for (let f = 133; f <= 300; f++) got.push(sought.frame(f));
    expect(got).toEqual(want.slice(133));
  });
});

describe.each([2, 3] as const)('%iD, on a transport', (dims) => {
  it('steps after the transport syncs, and replays a seek of the transport exactly', async () => {
    const frames = 300;
    const straight = scene(dims);
    const want = [];
    for (let f = 0; f <= frames; f++) want.push(straight.frame(f));

    const sought = scene(dims, undefined, true);
    for (let f = 0; f <= 290; f++) sought.frame(f);
    const besideAt290 = sought.beside();
    for (let f = 291; f <= frames; f++) sought.frame(f);
    // 20 frames back is within the 500 ms memory reaches.
    await sought.seek(frames, 280);
    const got = [];
    for (let f = 281; f <= frames; f++) {
      got.push(sought.frame(f));
      if (f === 290) expect(sought.beside()).toBe(besideAt290);
    }
    expect(got).toEqual(want.slice(281));
  });

  it('shows the time a seek of the transport lands on before the host syncs again', async () => {
    const straight = scene(dims);
    const want = [];
    for (let f = 0; f <= 300; f++) want.push(straight.frame(f));

    const sought = scene(dims, undefined, true);
    for (let f = 0; f <= 300; f++) sought.frame(f);
    await sought.seek(300, 280);
    const shown = sought.bodies.map((b) => {
      const p = sought.sim.mix.probe(b) as { position: number[]; rotation: unknown };
      return [[...p.position], structuredClone(p.rotation)];
    });
    expect(shown).toEqual(want[280]);
  });

  it("pages the log through the transport's store when it is wrapped", async () => {
    const frames = 1200;
    const straight = scene(dims);
    const want = [];
    for (let f = 0; f <= frames; f++) want.push(straight.frame(f));

    const store = jsonStore();
    const sought = scene(dims, store, true);
    for (let f = 0; f <= frames; f++) sought.frame(f);
    expect(store.frames().length).toBeGreaterThanOrEqual(frames - 48);

    await sought.seek(frames, 20);
    const got = [];
    for (let f = 21; f <= frames; f++) got.push(sought.frame(f));
    expect(got).toEqual(want.slice(21));
  });

  it("refuses a transport whose store is not wrapped, and the mix's own sync", () => {
    expect(() => scene(dims, jsonStore(), 'unwrapped')).toThrow(/physicsStore/);
    const s = scene(dims, undefined, true);
    expect(() => s.sim.sync(at(0))).toThrow(/call step/);
  });
});

/** A ball held at [4, 0] for 200 ms from frame 0, then let fall, as the world has it each frame. */
function heldThenLet(store?: HistoryStore) {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    name: 'world',
    history: { ms: 500, every: 250, tape, ...(store ? { store } : {}) },
  });
  const ball = sim.body(
    R2.RigidBodyDesc.dynamic().setTranslation(0, 10),
    R2.ColliderDesc.ball(0.5),
  );
  let shift = 0;
  return {
    frame(f: number) {
      sim.sync(at(f) + shift);
      if (f === 0) {
        ball.simulated.weight = 0;
        ball.cue({
          patch: patch<object, Pose2>(200, () => ({ position: [4, 0] }), { writes: ['position'] }),
          role: sim.role,
        });
      }
      const t = (sim.world() as unknown as R2.World).getRigidBody(0).translation();
      return [t.x, t.y];
    },
    async seek(from: number, to: number) {
      await sim.mix.prepare(at(to));
      sim.mix.seek(at(to));
      shift += at(from) - at(to);
    },
  };
}

it('holds a body again on a seek past memory back into an authored voice that had finished', async () => {
  const straight = heldThenLet();
  const want = [];
  for (let f = 0; f <= 100; f++) want.push(straight.frame(f));

  const sought = heldThenLet(jsonStore());
  for (let f = 0; f <= 200; f++) sought.frame(f);
  await sought.seek(200, 6);
  const got = [];
  for (let f = 7; f <= 100; f++) got.push(sought.frame(f));
  expect(got).toEqual(want.slice(7));
});

it('pages both parts of a long frame sought into and then passed by a seek forward', async () => {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    gravity: [0, 0],
    stepMs: 10,
    name: 'world',
    history: { ms: 100, every: 50, tape, store: jsonStore() },
  });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5).setMass(1));
  let force = 100;
  ball.drive({
    patch: patch<object, Pose2>(0, () => ({ force: [force, 0] }), { writes: ['force'] }),
  });
  const vx = () => (sim.world() as unknown as R2.World).getRigidBody(0).linvel().x;
  sim.sync(1000);
  sim.sync(1060);
  sim.mix.seek(1030);
  force = 200;
  sim.sync(1070);
  sim.mix.seek(1100);
  force = 0;
  for (let t = 1080; t <= 2000; t += 10) sim.sync(t);
  // To 30 at 100, to 40 at 200, and to 60 at 100, as the frame ahead has it.
  for (const [t, v] of [
    [1060, 7],
    [1040, 5],
    [1030, 3],
    [1020, 2],
  ] as const) {
    await sim.mix.prepare(t);
    sim.mix.seek(t);
    expect(vx()).toBeCloseTo(v, 5);
  }
});

it('cuts what a seek forward passed when a seek back plays that stretch anew', async () => {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    gravity: [0, 0],
    stepMs: 10,
    name: 'world',
    history: { ms: 100, every: 50, tape, store: jsonStore() },
  });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5).setMass(1));
  let force = 100;
  ball.drive({
    patch: patch<object, Pose2>(0, () => ({ force: [force, 0] }), { writes: ['force'] }),
  });
  const vx = () => (sim.world() as unknown as R2.World).getRigidBody(0).linvel().x;
  let host = 0;
  const play = (frames: number) => {
    for (let n = 0; n < frames; n++) {
      host += 10;
      sim.sync(host);
    }
  };
  sim.sync(0);
  host = 50;
  play(1);
  sim.mix.seek(30);
  play(1);
  // Past the end of the frame logged to 60, whose push the steps from 40 take.
  sim.mix.seek(100);
  force = 0;
  play(60);
  await sim.mix.prepare(45);
  sim.mix.seek(45);
  force = 1000;
  play(2);
  const want = vx();
  play(60);
  await sim.mix.prepare(65);
  sim.mix.seek(65);
  expect(vx()).toBeCloseTo(want, 5);
});

it('reuses an existing physics store wrapper', () => {
  const wrapped = physicsStore(jsonStore());
  expect(physicsStore(wrapped)).toBe(wrapped);
});

it.each(['blits-rapier frames', 'blits-rapier holds', 'blits-rapier branch'])(
  'pages %s again after a store write that threw',
  async (subject) => {
    let failed = 0;
    const run = async (failing: boolean) => {
      const held = memory();
      const store: HistoryStore = {
        ...held,
        page(out) {
          if (failing && failed === 0 && out.some((r) => String(r.subject).startsWith(subject))) {
            failed++;
            throw new Error('over quota');
          }
          held.page(out);
        },
      };
      const sim = physics<Pose2>(kit<Pose2>(channels2), {
        rapier: R2,
        gravity: [0, 0],
        history: { ms: 200, every: 50, tape, store },
      });
      const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5).setMass(1));
      let force = 0;
      ball.drive({
        patch: patch<object, Pose2>(0, () => ({ force: [force, 0] }), { writes: ['force'] }),
      });
      const hold = () =>
        ball.cue({
          patch: patch<object, Pose2>(100, (p) => ({ position: [p, 1] }), { writes: ['position'] }),
          role: sim.role,
        });
      let shift = 0;
      const play = (from: number, to: number) => {
        for (let f = from; f <= to; f++) {
          force = f % 7;
          try {
            sim.sync(at(f) + shift);
          } catch (e) {
            expect(String(e)).toContain('over quota');
          }
        }
      };
      play(0, 1);
      hold();
      play(2, 6);
      // A call ahead of the seek back makes what it leaves a branch.
      ball.impulse([0, 2]);
      play(7, 8);
      sim.mix.seek(at(4));
      shift += at(8) - at(4);
      ball.impulse([0, 1]);
      play(5, 60);
      const paged = await held.load(0);
      const kinds = paged.filter((r) => String(r.subject).startsWith(subject));
      await sim.mix.prepare(at(20));
      sim.mix.seek(at(20));
      const b = (sim.world() as unknown as R2.World).getRigidBody(0);
      const state = [b.translation().x, b.translation().y, b.linvel().x];
      sim.close();
      return { kinds: kinds.map((r) => [r.subject, r.seq, r.data]), state };
    };
    const want = await run(false);
    expect(want.kinds.length).toBeGreaterThan(0);
    expect(await run(true)).toEqual(want);
    expect(failed).toBe(1);
  },
);
