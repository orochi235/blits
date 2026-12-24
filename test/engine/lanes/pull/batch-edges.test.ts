import { expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';

const counter = kit({ x: sum() });
const a = {};
const b = {};

it.each([false, true])('bounds a pull to the validated row count, lanes %s', (lanes) => {
  const subjects = [a];
  const m = mix<object, { x: number }>(counter, { lanes });
  m.cue({
    patch: patch(
      100,
      () => {
        subjects.push(b);
        return { x: 7 };
      },
      { writes: ['x'] },
    ),
  });
  m.sync(0);
  const x = new Float64Array(1);
  expect(() => m.pull(subjects, { x })).not.toThrow();
  expect([...x]).toEqual([7]);
});

it.each([false, true])(
  'reads the subjects it was handed though a patch changes the array, lanes %s',
  (lanes) => {
    type Part = { id: number };
    const parts: Part[] = [{ id: 1 }, { id: 2 }, { id: 3 }];
    let subjects = parts;
    let change = false;
    const m = mix<Part, { x: number }>(counter, { lanes });
    m.cue({
      patch: patch(
        100,
        (_p, subject) => {
          if (change && subject === parts[0]) {
            subjects.pop();
            subjects[1] = { id: 9 };
          }
          return { x: subject.id };
        },
        { writes: ['x'], state: () => undefined },
      ),
    });
    const x = new Float64Array(3);
    for (const t of [0, 16, 32]) {
      m.sync(t);
      subjects = [...parts];
      m.pull(subjects, { x });
      expect([...x]).toEqual([1, 2, 3]);
      x.fill(0);
      if (t === 16) change = true;
    }
    expect(subjects).toEqual([{ id: 1 }, { id: 9 }]);
  },
);

it.each([false, true])(
  'keeps a nested pull out of the outer pose and chain cache, lanes %s',
  (lanes) => {
    type Part = object | undefined;
    type Pose = { x: number };
    const m = mix<Part, Pose>(counter, { lanes });
    const nested = new Float64Array(1);
    let readNested = false;
    m.cue({
      patch: patch(100, (_p, subject) => ({ x: subject === b ? 20 : 2 }), { writes: ['x'] }),
    });
    m.cue({
      patch: patch<Part, Pose>(
        100,
        (_p, subject) => {
          if (subject === a && readNested) m.pull([b], { x: nested });
          return { x: subject === a ? 3 : 0 };
        },
        { writes: ['x'], state: () => undefined },
      ),
    });
    m.sync(0);
    const list = [a, undefined];
    const x = new Float64Array(2);
    m.pull(list, { x });
    m.sync(10);
    readNested = true;
    m.pull(list, { x });
    expect([...nested]).toEqual([20]);
    expect([...x]).toEqual([5, 2]);
  },
);

it.each([false, true])(
  'writes inherited getters in overlapping rows in row order, lanes %s',
  (lanes) => {
    type Pose = { x: number; y: number };
    const m = mix<number, Pose>(kit({ x: sum(), y: sum() }), { lanes });
    m.cue({
      patch: patch<number, Pose>(1000, (_p, subject) => ({ x: subject, y: 10 * subject }), {
        writes: ['x', 'y'],
      }),
    });
    const space = new Float64Array(3);
    const x = space.subarray(0, 2);
    class Output {
      readonly x = x;
      get y() {
        return space.subarray(1);
      }
    }
    const columns = new Output();
    for (const t of [0, 10, 20, 30]) {
      m.sync(t);
      m.pull([1, 2], { x, y: columns.y });
      expect([...space]).toEqual([1, 2, 20]);
      space.fill(0);
      m.pull([1, 2], columns);
      expect([...space]).toEqual([1, 2, 20]);
    }
  },
);

it('keeps the most recent occurrence of a repeated subject in the retarget trail', () => {
  type Pose = { x: number };
  const m = mix<object, Pose>(counter, { lanes: false }) as Mixer<object, Pose>;
  let weight = 0.25;
  m.cue({
    patch: patch<object, Pose>(
      100,
      (_p, subject) => {
        if (subject === b) weight = 0.75;
        return { x: 8 };
      },
      { writes: ['x'] },
    ),
    weight: (subject) => (subject === a ? weight : 1),
  });
  m.sync(0);
  const x = new Float64Array(3);
  m.pull([a, b, a], { x });
  expect([...x]).toEqual([2, 8, 6]);
  expect(m.pullTrail?.frames(a)[0]?.pose.x).toBe(6);
});

it('refuses a patch that drops an earlier row mid-pull', () => {
  type Pose = { x: number };
  const m = mix<object, Pose>(counter, { lanes: false }) as Mixer<object, Pose>;
  m.cue({
    patch: patch<object, Pose>(
      100,
      (_p, subject) => {
        if (subject === b) m.drop(a);
        return { x: 8 };
      },
      { writes: ['x'] },
    ),
  });
  m.sync(0);
  const x = new Float64Array(2);
  expect(() => m.pull([a, b], { x })).toThrow(
    'blits: cannot drop inside a patch, easing or signal',
  );
});

it('writes overlapping ordinary views in row order after warming the lane copy path', () => {
  type Pose = { x: number; y: number };
  const m = mix<number, Pose>(kit({ x: sum(), y: sum() }), { lanes: true });
  const subjects = Array.from({ length: 150 }, (_, i) => i);
  const n = subjects.length;
  m.cue({ patch: keys<number, Pose>(1000, [{ at: 0, delta: { x: 1, y: 10 } }]) });
  const separate = { x: new Float64Array(n), y: new Float64Array(n) };
  for (const t of [0, 10, 20]) {
    m.sync(t);
    m.pull(subjects, separate);
  }
  const shared = new Float64Array(n + 1);
  m.pull(subjects, { x: shared.subarray(0, n), y: shared.subarray(1) });
  expect([...shared]).toEqual([...new Array(n).fill(1), 10]);
});

it('sees directly owned hidden columns and checks their capacity', () => {
  const m = mix<object, { x: number }>(counter);
  m.cue({ patch: keys(100, [{ at: 0, delta: { x: 7 } }]) });
  m.sync(0);
  const x = new Float64Array(1);
  const columns = Object.defineProperty({}, 'x', { value: x });
  m.pull([a], columns);
  expect(x[0]).toBe(7);
  expect(() => m.pull([a, b], columns)).toThrow(/has room for 1 subjects/);
});
