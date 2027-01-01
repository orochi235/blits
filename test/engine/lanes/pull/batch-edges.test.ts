import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import type { Mix } from '../../../../src/types.js';
import { glide, spring, tween } from '../../../../src/values/motion/motion.js';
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

it.each([false, true])('writes overlapping views in row order, shared %s', (shared) => {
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
  const output = shared ? new SharedArrayBuffer(8 * (n + 1)) : new ArrayBuffer(8 * (n + 1));
  const other = shared ? structuredClone(output) : output;
  m.pull(subjects, { x: new Float64Array(output, 0, n), y: new Float64Array(other, 8, n) });
  expect([...new Float64Array(output)]).toEqual([...new Array(n).fill(1), 10]);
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

describe('a pull calls the host for a motion only as it reads its row', () => {
  type Part = { id: number };
  type Pose = { x: number; y: number };
  const parts: Part[] = [{ id: 0 }, { id: 1 }, { id: 2 }];
  const [p0, p1] = parts as [Part, Part, Part];
  /** What `play` tells its log, lanes off and then on, where the second is to say no other. */
  const both = (play: (m: Mix<Part, Pose>, tell: (what: unknown) => void) => void) => {
    const [off, on] = [false, true].map((lanes) => {
      const log: unknown[] = [];
      play(mix<Part, Pose>(kit<Pose>({ x: sum(), y: sum() }), { lanes }), (what) => log.push(what));
      return log;
    });
    expect(on).toEqual(off);
    return off as unknown[];
  };
  /** Pulls every part at `t`, telling the numbers and any throw. */
  const pull = (m: Mix<Part, Pose>, tell: (what: unknown) => void, t: number) => {
    m.sync(t);
    const x = new Float64Array(3).fill(-1);
    const y = new Float64Array(3).fill(-1);
    try {
      m.pull(parts, { x, y });
    } catch (err) {
      tell((err as Error).message);
    }
    tell([...x, ...y]);
  };
  /** A voice off lanes over one part, whose patch runs `run` as its row is read. */
  const watch = (m: Mix<Part, Pose>, part: Part, run: () => number) =>
    m.cue({
      patch: patch<Part, Pose, object>(1000, () => ({ y: run() }), {
        writes: ['y'],
        state: () => ({}),
        step: () => {},
      }),
      subjects: [part],
      loop: true,
    });

  it.each([p0, parts[2] as Part])('for one whose `from` reads it, where part $id throws', (bad) => {
    both((m, tell) => {
      let inside = false;
      let broken = false;
      const s = spring<Part, Pose>('x', {
        from: (part) => {
          tell(`from ${part.id}`);
          if (part === p1 && !inside) {
            inside = true;
            tell(m.probe(p1).x);
            inside = false;
          }
          return part.id;
        },
        to: 100,
      });
      const h = m.cue({ patch: s, weight: 0 });
      watch(m, bad, () => {
        if (broken) throw new Error('row');
        return 1;
      });
      for (const t of [0, 16, 32]) pull(m, tell, t);
      h.weight = 1;
      broken = true;
      pull(m, tell, 48);
      tell(parts.map((part) => s.read(part)));
      broken = false;
      pull(m, tell, 48);
      pull(m, tell, 64);
    });
  });

  it('for one an earlier row looks up before it has started', () => {
    const log = both((m, tell) => {
      const s = spring<Part, Pose>('x', { from: 0, to: 100 });
      const h = m.cue({ patch: s, weight: 0 });
      watch(m, p0, () => {
        const read = s.read(p1, 0);
        tell(read);
        return read === undefined ? 1 : 2;
      });
      for (const t of [0, 16, 32]) pull(m, tell, t);
      h.weight = 1;
      pull(m, tell, 48);
      pull(m, tell, 64);
    });
    expect(log.filter((x) => x === undefined)).toHaveLength(4);
  });

  it('for a timed change an earlier row reads at a past time', () => {
    const log = both((m, tell) => {
      let read = false;
      const s = spring<Part, Pose>('x', { from: 0, to: 100 });
      m.cue({ patch: s });
      watch(m, p0, () => {
        if (read) tell(s.read(p1, 100)?.value);
        return 0;
      });
      for (const t of [0, 100, 500, 516]) pull(m, tell, t);
      s.to(p1, 400, 550);
      read = true;
      pull(m, tell, 600);
    });
    expect(log.at(-2)).toEqual(expect.any(Number));
  });

  it.each(['ms', 'bounds'] as const)('for a due change whose release calls `%s`', (what) => {
    const log = both((m, tell) => {
      let broken = false;
      const asked = (part: Part) => {
        tell(`asked ${part.id}`);
        if (part === p1 && broken) throw new Error('asked');
        return 100;
      };
      let change: () => void;
      if (what === 'bounds') {
        const g = glide<Part, Pose>('x', { from: 0, velocity: 10, bounds: (s) => [0, asked(s)] });
        m.cue({ patch: g });
        change = () => g.push(p1, 40, 40);
      } else {
        const t = tween<Part, Pose>('x', { from: 0, to: (s) => s.id, ms: asked });
        m.cue({ patch: t });
        change = () => t.to(p1, 50, 40);
      }
      for (const t of [0, 16, 32]) pull(m, tell, t);
      change();
      broken = true;
      pull(m, tell, 48);
      broken = false;
      pull(m, tell, 48);
      pull(m, tell, 64);
    });
    expect(log).toContain('asked');
  });
});

it('releases the array snapshot when the next pull uses an iterator', () => {
  const m = mix<object, { x: number }>(counter);
  const x = new Float64Array(1);
  m.pull([a], { x });
  expect((m as Mixer<object, { x: number }>).pulling).toEqual([a]);
  m.pull(new Set([b]).values(), { x });
  expect((m as Mixer<object, { x: number }>).pulling).toEqual([]);
});

it('publishes owner weights for rows delivered before a later row throws', () => {
  const m = mix<object, { x: number }>(counter, { lanes: true }) as Mixer<object, { x: number }>;
  const owner = m.owns({ weight: 0.5 });
  const parts = [a, ...Array.from({ length: 150 }, () => ({})), b];
  m.cue({ owner, patch: keys(100, [{ at: 0, delta: { x: 10 } }]) });
  let fails = false;
  m.cue({
    subjects: [b],
    patch: patch(
      100,
      () => {
        if (fails) throw new Error('second row');
        return {};
      },
      { writes: [], state: () => 0 },
    ),
  });
  const x = new Float64Array(parts.length);
  for (const t of [0, 10, 20]) {
    m.sync(t);
    m.pull(parts, { x });
  }
  expect(owner.weightOf(a)).toBe(0.5);
  owner.weight = 0.25;
  fails = true;
  m.sync(30);
  expect(() => m.pull(parts, { x })).toThrow('second row');
  expect(x[0]).toBe(2.5);
  const lanes = m.lanes;
  expect(lanes?.servedLast(lanes.host.slotOf(a))).toBe(true);
  expect(owner.weightOf(a)).toBe(0.25);
});

it.each([false, true])(
  'keeps the outer pull’s samples when another pull reuses its output, cross-mix %s',
  (cross) => {
    for (const fails of [false, true]) {
      const m = mix<object, { x: number }>(counter, { lanes: false }) as Mixer<
        object,
        { x: number }
      >;
      const nested: Mix<object, { x: number }> = cross
        ? mix<object, { x: number }>(counter, { lanes: false })
        : m;
      const extra = {};
      const x = new Float64Array(2);
      m.cue({
        patch: patch(
          100,
          (_phase, subject) => {
            if (subject === b) {
              nested.pull([extra], { x: x.subarray(0, 1) });
              if (fails) throw new Error('after nested pull');
            }
            return { x: subject === extra ? 99 : 8 };
          },
          { writes: ['x'] },
        ),
      });
      if (cross) nested.cue({ patch: keys(100, [{ at: 0, delta: { x: 99 } }]) });
      m.sync(0);
      if (cross) nested.sync(0);
      const read = () => m.pull([a, b], { x });
      if (fails) expect(read).toThrow('after nested pull');
      else read();
      expect(x[0]).toBe(99);
      expect(m.pullTrail?.frames(a)[0]?.pose.x).toBe(8);
    }
  },
);
