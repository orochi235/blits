import { describe, expect, it } from 'vitest';
import { kit, mul, sum } from '../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { DueQueue, popDue } from '../../../src/engine/voice/due.js';
import type { Handle, Mix } from '../../../src/types.js';
import { spring, tween } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
  gain: number;
}
const K = kit<Pose>({ x: sum(), gain: mul() });
interface Row {
  id: number;
}

/** Deterministic noise, so a failing step can be replayed. */
function noise(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

type Pick = (n: number) => number;
type Act = (m: Mix<Row, Pose>, hs: Handle<Row>[], rs: Row[], pick: Pick) => void;

const acts: Act[] = [
  (m, hs, _rs, pick) =>
    hs.push(
      m.cue({
        patch: keys<Row, Pose>(100 + pick(400), [
          { at: 0, delta: { x: 0 } },
          { at: 1, delta: { x: 1 } },
        ]),
        loop: [true, false, 2, 3][pick(4)] as boolean | number,
        fade: { in: pick(2) * 100, out: pick(2) * 150 },
        stagger: pick(2) === 0 ? undefined : (r) => r.id * 40,
        freeze: ([undefined, 'before', 'after', 'both'] as const)[pick(4)],
        rate: [1, 1, 1, -1, -0.5][pick(5)],
        seek: [undefined, undefined, 60, 900][pick(4)],
      }),
    ),
  (m, hs, rs, pick) =>
    hs.push(
      m.cue({
        patch: patch<Row, Pose>(200 + pick(300), () => ({ gain: 0.5 }), { writes: ['gain'] }),
        loop: 1 + pick(3),
        subjects: [rs[pick(rs.length)] as Row],
        name: `n${hs.length}`,
        anchor:
          hs.length > 0 && pick(2) === 0 ? { start: { after: `n${hs.length - 1}` } } : undefined,
      }),
    ),
  (m, hs, _rs, pick) =>
    hs.push(
      m.cue({ patch: tween<Row, Pose>('x', { from: 0, to: (r) => r.id, ms: 100 + pick(500) }) }),
    ),
  (m, hs) =>
    hs.push(m.cue({ patch: spring<Row, Pose>('x', { to: 1, stiffness: 120, damping: 14 }) })),
  (_m, hs, _rs, pick) => {
    const h = hs[pick(hs.length)];
    if (h) h.rate = [0, 0.5, 1, 2, -1][pick(5)] as number;
  },
  (_m, hs, _rs, pick) =>
    hs[pick(hs.length)]?.ramp([0, 0.5, 2, -1][pick(4)] as number, 50 + pick(400)),
  (_m, hs, _rs, pick) => hs[pick(hs.length)]?.seek(pick(1500)),
  (_m, hs, _rs, pick) => {
    const h = hs[pick(hs.length)];
    if (h) h.fade(pick(3) === 0 ? { at: 'rest', deadline: 400 } : { over: pick(3) * 120 });
  },
  (_m, hs, rs, pick) =>
    hs[pick(hs.length)]?.fade({ subject: rs[pick(rs.length)] as Row, over: pick(2) * 200 }),
  (m, _hs, _rs, pick) => m.announce(`a${pick(3)}`),
  (m, _hs, _rs, pick) => {
    if (pick(4) === 0) m.mute({ over: 200 });
  },
];

/**
 * Builds the same mix twice, one visiting every voice each sync as before the due queue, and plays
 * the same actions at the same uneven timestamps on both, comparing every voice's state, every
 * row's pose and the marks after each sync.
 */
function agree(seed: number, steps: number): void {
  const rows = Array.from({ length: 5 }, (_, id) => ({ id }));
  const runs = [false, true].map((walkAll) => {
    const m = mix<Row, Pose>(K);
    (m as unknown as { walkAll: boolean }).walkAll = walkAll;
    return { m, handles: [] as Handle<Row>[] };
  });
  const rand = noise(seed);
  let t = 0;
  for (let step = 0; step < steps; step++) {
    const act = acts[Math.floor(rand() * acts.length)] as Act;
    const draws = Math.floor(rand() * 2 ** 31);
    // Both runs take the same draws for this action.
    for (const run of runs) {
      const r = noise(draws);
      act(run.m, run.handles, rows, (n) => Math.floor(r() * n));
    }
    t += [0, 1, 16, 16, 33, 120, 500][Math.floor(rand() * 7)] as number;
    for (const run of runs) run.m.sync(t);
    const [a, b] = runs as [(typeof runs)[0], (typeof runs)[0]];
    const where = `seed ${seed} step ${step} t ${t}`;
    expect(
      a.handles.map((h) => h.state),
      `states, ${where}`,
    ).toEqual(b.handles.map((h) => h.state));
    for (const row of rows)
      expect(a.m.probe(row), `pose of ${row.id}, ${where}`).toEqual(b.m.probe(row));
    expect(a.m.marks(t - 2000, t + 2000), `marks, ${where}`).toEqual(b.m.marks(t - 2000, t + 2000));
  }
}

describe('sync by what is due', () => {
  for (let seed = 1; seed <= 40; seed++)
    it(`plays as visiting every voice does, seed ${seed}`, () => agree(seed, 300));
});

describe('the due queue', () => {
  it('lets go of the entries of voices stopped long before they were due', () => {
    const m = mix(K);
    const rows = Array.from({ length: 200 }, (_, id) => ({ id }));
    // A motion patch schedules no end, so a patch of fixed length.
    const long = () => patch<Row, Pose>(1e9, () => ({ x: 1 }), { writes: ['x'] });
    const handles = rows.map((r) => m.cue({ patch: long(), subjects: [r] }));
    let t = 0;
    m.sync(t);
    for (let round = 0; round < 50; round++) {
      for (let k = 0; k < 20; k++) {
        const i = (round * 20 + k) % rows.length;
        handles[i]?.fade({ over: 0 });
        handles[i] = m.cue({ patch: long(), subjects: [rows[i] as Row] });
      }
      t += 16;
      m.sync(t);
    }
    // 1,000 voices stopped, each of which left an entry due at 1e9 ms holding it.
    const due = (m as unknown as { due: { size: number } }).due;
    expect(due.size).toBeLessThan(2 * rows.length + 64);
  });
});

it('does not retain a batch once the scheduled voices have been visited', () => {
  const m = mix<Row, Pose>(K) as unknown as Mixer<Row, Pose>;
  m.sync(0);
  const p = patch<Row, Pose>(100, () => ({ x: 1 }), { writes: ['x'] });
  for (let i = 0; i < 12; i++) m.cue({ patch: p }).fade({ at: 'rest', deadline: 40 });
  m.sync(60);
  expect(Reflect.get(m.due, 'spare')).toHaveLength(0);
});

it('holds no owner or child once they have left, on a mix that is not synced again', async () => {
  const m = mix<Row, Pose>(K) as Mixer<Row, Pose>;
  const p = patch<Row, Pose>(100, () => ({ x: 1 }), { writes: ['x'] });
  m.sync(0);
  // Visited before its child, the owner is filed for the next frame, and then leaves with it.
  const left = (() => {
    const owner = m.owns({});
    m.cue({ patch: p, owner });
    return [...m.cued].map((v) => new WeakRef(v));
  })();
  m.sync(50);
  m.sync(120);
  expect(m.cued).toHaveLength(0);
  expect(Reflect.get(m.due, 'every')).toHaveLength(0);
  // The lanes let go of what left at the next read.
  m.probe({ id: 0 });
  await new Promise((resolve) => setTimeout(resolve, 0));
  (globalThis as unknown as { gc: () => void }).gc();
  expect(left.map((ref) => ref.deref())).toEqual([undefined, undefined]);
  expect(m.inert).toBe(true);
});

it('discards the stale long fade deadlines of regularly replaced voices', () => {
  const m = mix<Row, Pose>(K) as unknown as Mixer<Row, Pose>;
  const subject = { id: 0 };
  m.sync(0);
  let current = m.cue({
    patch: spring<Row, Pose>('x', { to: 1 }),
    subjects: [subject],
    tags: ['active'],
  });
  for (let i = 0; i < 160; i++) {
    current.fade({ over: 30_000 });
    current = m.cue({
      patch: spring<Row, Pose>('x', { to: i + 2 }),
      subjects: [subject],
      tags: ['active'],
      replaces: 'active',
    });
  }
  expect(m.due.size).toBeLessThan(64);
});

it('lets a voice frozen at its end leave the due queue after its rate ramp', () => {
  const m = mix<Row, Pose>(K) as unknown as Mixer<Row, Pose>;
  m.sync(0);
  const h = m.cue({
    patch: patch<Row, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }),
    loop: false,
    freeze: 'after',
  });
  h.ramp(2, 30);
  m.sync(120);
  expect(h.state).toBe('frozen');
  expect(m.due.first()).toBe(Infinity);
});

it('releases canceled future cues from the heap when they form most of it', () => {
  const m = mix<Row, Pose>(K) as Mixer<Row, Pose>;
  m.sync(0);
  const hold = patch<Row, Pose>(100, () => ({ x: 1 }), { writes: ['x'] });
  const kept = m.cue({ patch: hold, start: 10_000 });
  const canceled = [20_000, 30_000, 40_000].map((start) => m.cue({ patch: hold, start }));
  expect(m.due.size).toBe(4);
  for (const h of canceled) h.fade({ over: 0 });
  m.sync(16);
  expect(m.due.size).toBe(1);
  m.sync(10_000);
  expect(kept.state).toBe('live');
  m.close();
});

it('returns the failed visit and the unvisited voices to the queue', () => {
  let check = false;
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const p = patch<Row, Pose>(100, () => ({ x: 1 }), { writes: ['x'] });
  const span = m.span({
    duration: 500,
    fit: (_span, _kids, plan) => {
      if (check) throw new Error('cannot fit');
      return plan;
    },
  });
  const a = m.cue({ patch: p, owner: span });
  const b = m.cue({ patch: p });
  check = true;
  expect(() => m.sync(100)).toThrow('cannot fit');
  check = false;
  m.sync(120);
  expect([a.state, b.state]).toEqual(['done', 'done']);
});

it.each([0, 30])('lets a frozen end leave the due queue after pausing over %i ms', (over) => {
  const m = mix<Row, Pose>(K) as Mixer<Row, Pose>;
  m.sync(0);
  const h = m.cue({
    patch: patch<Row, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }),
    freeze: 'after',
  });
  m.sync(120);
  h.ramp(0, over);
  m.sync(160);
  expect(h.state).toBe('frozen');
  expect(m.due.first()).toBe(Infinity);
  h.rate = -1;
  m.sync(210);
  expect(h.state).toBe('live');
  m.close();
});

it('visits a finite voice when the forward clock reaches its edge before the inverse rounds there', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  m.sync((2 * 1000) / 60);
  const h = m.cue({
    patch: patch<Row, Pose>(10, () => ({ x: 1 }), { writes: ['x'] }),
    rate: 0.2,
    fade: { out: 0 },
  });
  m.sync((5 * 1000) / 60);
  expect(h.state).toBe('done');
  m.close();
});

function populatedQueue() {
  const m = mix<Row, Pose>(K) as Mixer<Row, Pose>;
  const p = patch<Row, Pose>(100, () => ({ x: 1 }), { writes: ['x'] });
  for (let i = 0; i < 200; i++) m.cue({ patch: p, start: i + 1000 });
  return { m, queue: new DueQueue<Row, Pose>() };
}

function rescheduleOne(queue: DueQueue<Row, Pose>, m: Mixer<Row, Pose>) {
  const voice = m.cued[0];
  if (voice === undefined) throw new Error('missing voice');
  for (let i = 0; i < 150; i++) queue.push(1000, voice, ++voice.dueToken);
  expect(queue.size).toBeLessThan(64);
}

it('keeps the timed heap budget independent of the every-frame list', () => {
  const { m, queue } = populatedQueue();
  for (const voice of m.cued) queue.push(-Infinity, voice, ++voice.dueToken);
  queue.takeEvery();
  queue.finishEvery();
  rescheduleOne(queue, m);
  m.close();
});

it('returns a drained timed heap to its small-workload budget', () => {
  const { m, queue } = populatedQueue();
  for (const voice of m.cued) queue.push(1000, voice, ++voice.dueToken);
  while (queue.size > 0) queue.pop();
  queue.finishEvery();
  rescheduleOne(queue, m);
  m.close();
});

it.each(['clear', 'drain', 'retire'])('releases peak heap buffers after a %s', (kind) => {
  const m = mix<Row, Pose>(K) as Mixer<Row, Pose>;
  m.sync(0);
  const p = patch<Row, Pose>(100, () => ({ x: 1 }), { writes: ['x'] });
  for (let i = 0; i < 200; i++) m.cue({ patch: p, start: i + 1000 });
  const queue = m.due;
  const buffers = queue as unknown as { at: Float64Array; tokens: Float64Array; refs: unknown[] };
  expect(buffers.at.length).toBeGreaterThan(64);
  if (kind === 'clear') queue.clear();
  else if (kind === 'retire') {
    m.mute({ over: 0 });
    queue.pruneRetired();
  } else {
    popDue(m, 2000);
    queue.finishEvery();
  }
  expect(queue.size).toBe(0);
  expect([buffers.at.length, buffers.tokens.length]).toEqual([64, 64]);
  expect(buffers.refs.length).toBeLessThanOrEqual(64);
  m.close();
});

it.each([1, -1])('settles played while a timed fade continues at rate %i', async (rate) => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const h = m.cue({ patch: patch<Row, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }), rate });
  m.sync(20);
  h.fade({ over: 500 });
  m.sync(100);
  expect(h.state).toBe('fading');
  expect(await Promise.race([h.played, Promise.resolve('pending')])).toBe(true);
  m.close();
});

it('visits the edge just ahead of a ramp from rest', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const duration = (0.1 + 0.2) * 1000;
  const h = m.cue({
    patch: patch<Row, Pose>(duration, () => ({ x: 1 }), { writes: ['x'] }),
    rate: 0,
    seek: 300,
  });
  m.sync(10);
  h.ramp(1, 100);
  m.sync(30);
  expect(h.state).toBe('done');
  m.close();
});
