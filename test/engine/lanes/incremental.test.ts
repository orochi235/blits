import { expect, it } from 'vitest';
import { kit, sum, vec } from '../../../src/engine/fold/channels.js';
import { markBounds } from '../../../src/engine/lanes/off.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

it.each(['keys', 'calls'] as const)('requalifies array calls when a %s voice retires', (kind) => {
  type Pose = { vector: number[] };
  const parts = [{}, {}];
  const m = mix<object, Pose>(kit({ vector: vec(2, sum()) }), { lanes: true }) as Mixer<
    object,
    Pose
  >;
  const writes = patch<object, Pose>(1000, () => ({ vector: [1, 2] }), { writes: ['vector'] });
  m.sync(0);
  m.cue({ patch: writes });
  const companion = m.cue({
    patch:
      kind === 'keys' ? keys<object, Pose>(1000, [{ at: 0, delta: { vector: [0, 1] } }]) : writes,
  });
  const vector = new Float64Array(4);
  m.pull(parts, { vector });
  expect(m.lanes?.bySlot[0]?.name).toBe('vector');
  companion.fade({ over: 0 });
  m.sync(20);
  m.pull(parts, { vector });
  expect([...vector]).toEqual([1, 2, 1, 2]);
  expect(m.lanes?.bySlot[0]).toBeUndefined();
  expect(m.cued.find((v) => v.state === 'live')?.offLane).toBe('calls');
});

it.each([false, true])('releases a retired ball shared with a laned column, named %s', (named) => {
  type Pose = { x: number };
  const parts = [{}, {}];
  const m = mix<object, Pose>(kit({ x: sum() }), { lanes: true }) as Mixer<object, Pose>;
  m.plot(parts, new Float64Array(4));
  m.sync(0);
  const k = keys<object, Pose>(1000, [{ at: 0, delta: { x: 1 } }]);
  m.cue({ patch: k });
  const x = new Float64Array(2);
  m.pull(parts, { x });
  const ball = { x: 0, r: 1 };
  const h = m.cue({
    patch: k,
    weight: m.around(ball),
    ...(named ? { subjects: [parts[0] as object] } : {}),
  });
  m.sync(10);
  m.pull(parts, { x });
  expect(m.lanes?.balls.map((input) => input.ball)).toEqual([ball]);
  expect(m.lanes?.balls[0]?.mix).toBe(m);
  h.fade({ over: 0 });
  m.sync(20);
  m.pull(parts, { x });
  expect(m.lanes?.balls).toEqual([]);
  expect(m.lanes?.bySlot[0]?.name).toBe('x');
});

interface Pose {
  x: number;
  y: number;
}
const K = kit<Pose>({ x: sum(), y: sum() });
const stateful = patch<object, Pose>(1000, () => ({ y: 3 }), {
  writes: ['y'],
  state: () => ({ count: 0 }),
});

function scene() {
  const m = mix<object, Pose>(K, { lanes: true }) as Mixer<object, Pose>;
  const parts = [{}, {}, {}];
  m.plot(parts, new Float64Array(6).fill(10));
  m.cue({ patch: keys<object, Pose>(1000, [{ at: 0, delta: { x: 2 } }]) });
  return { m, parts, y: new Float64Array(3) };
}

it('retries a finder that threw while marking off-lane subjects', () => {
  const { m, parts, y } = scene();
  let failing = false;
  let inside = false;
  m.cue({
    patch: stateful,
    weight: () => Number(inside),
    within: {
      find(out) {
        if (failing) {
          failing = false;
          throw new Error('finder failed');
        }
        out[0] = 0;
        out[1] = 1;
        out[2] = 2;
        return inside ? 3 : 0;
      },
    },
  });
  for (const t of [0, 10, 20]) {
    m.sync(t);
    m.pull(parts, { y });
  }
  m.sync(30);
  inside = failing = true;
  const lanes = m.lanes;
  if (lanes === null) throw new Error('missing lanes');
  expect(() => markBounds(lanes)).toThrow('finder failed');
  expect(lanes.boundsAt).toBeNaN();
  m.pull(parts, { y });
  expect([...y]).toEqual([3, 3, 3]);
});

it('updates the off-lane mask when a subject enters a bound in the same frame', () => {
  const { m, parts, y } = scene();
  m.cue({ patch: stateful, weight: m.around({ x: 0, r: 1 }) });
  for (const t of [0, 10, 20, 30]) {
    m.sync(t);
    m.pull(parts, { y });
  }
  expect([...y]).toEqual([0, 0, 0]);
  const lanes = m.lanes;
  if (lanes === null) throw new Error('missing lanes');
  markBounds(lanes);
  expect(lanes.boundsAt).toBe(m.frame);
  m.put(parts[0] as object, 0, 0);
  expect(lanes.boundsAt).toBeNaN();
  m.pull(parts, { y });
  expect([...y]).toEqual([3, 0, 0]);
});

it('prunes dropped bound records while a wide off-lane voice is active', () => {
  const { m, parts, y } = scene();
  m.cue({
    patch: stateful,
    weight: m.around({ x: 10, y: 10, r: 1 }),
  });
  m.cue({ patch: stateful });
  m.sync(0);
  m.pull(parts, { y });
  const bound = m.cued.find((v) => v.bound !== null)?.bound;
  expect(bound?.reads?.size).toBe(3);
  const dropped = parts.shift() as object;
  m.drop(dropped);
  m.sync(10);
  m.pull(parts, { y });
  expect(bound?.reads?.size).toBe(2);
});

it.each([false, true])('clears compacted event reach, named %s', (named) => {
  const { m, parts } = scene();
  const subject = parts[0] as object;
  m.sync(0);
  const event = patch<object, Pose>(20, () => ({}), { writes: [] });
  for (let i = 0; i < 300; i++)
    m.cue({ patch: event, loop: false, ...(named ? { subjects: [subject] } : {}) });
  m.probe(subject);
  expect(m.lanes?.whole).toBe(false);
  m.sync(100);
  m.cue({ patch: keys(1000, [{ at: 0, delta: { x: 1 } }]) });
  m.probe(subject);
  expect(m.lanes?.offAll).toBe(false);
  expect(m.lanes?.offNamed).toHaveLength(0);
  expect(m.lanes?.whole).toBe(true);
});

it.each([false, true])('queries a future finder only when linked, frozen %s', (frozen) => {
  const { m, parts } = scene();
  const subject = parts[0] as object;
  let ready = frozen;
  let calls = 0;
  m.cue({
    patch: stateful,
    weight: () => 1,
    start: 50,
    ...(frozen ? { freeze: 'before' } : {}),
    within: {
      find(out) {
        calls++;
        if (!ready) throw new Error('finder not ready');
        out[0] = 0;
        return 1;
      },
    },
  });
  m.sync(10);
  expect(m.probe(subject).y).toBe(frozen ? 3 : 0);
  expect(calls > 0).toBe(frozen);
  ready = true;
  m.sync(50);
  expect(m.probe(subject).y).toBe(3);
  expect(calls).toBeGreaterThan(0);
});

it.each(['closed', 'open'] as const)(
  'qualifies a joining callback consistently on a %s channel',
  (kind) => {
    type Vectors = { x: number[]; y: number[] };
    const subject = {};
    const other = {};
    const decisions = [false, true].map((between) => {
      const m = mix<object, Vectors>(kit({ x: vec(2, sum()), y: vec(2, sum()) }), {
        lanes: true,
      }) as Mixer<object, Vectors>;
      m.sync(0);
      if (kind === 'closed') {
        m.cue({ patch: keys(100, [{ at: 0, delta: { x: [1, 0] } }]) });
        m.cue({
          patch: patch<object, Vectors>(100, () => ({ x: [1, 0] }), {
            writes: ['x'],
            state: () => 0,
          }),
        });
      } else {
        m.cue({ patch: keys(100, [{ at: 0, delta: { y: [1, 0] } }]) });
        m.cue({
          patch: patch<object, Vectors>(100, () => ({ x: [1, 0], y: [1, 0] }), {
            writes: ['x', 'y'],
          }),
          subjects: [subject],
        });
      }
      if (between) m.probe(subject);
      m.cue({
        patch: patch<object, Vectors>(100, () => ({ x: [1, 0] }), { writes: ['x'] }),
        subjects: [other],
      });
      m.sync(1);
      m.probe(other);
      return m.cued.map((voice) => voice.laneDecision);
    });
    expect(decisions[1]).toEqual(decisions[0]);
    expect(decisions[0]?.at(-1)).toBe(kind === 'closed' ? 'shared' : 'calls');
  },
);
