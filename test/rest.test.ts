import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { kit, mul, sum, vec } from '../src/engine/fold/channels.js';
import { near } from '../src/engine/fold/rest-equality.js';
import { type Mixer, mix } from '../src/engine/mix/mixer.js';
import type { Channel, Mix } from '../src/types.js';
import { angle, quat } from '../src/values/geometry/rotation.js';
import { keys, patch } from '../src/values/motion/patch.js';

interface Pose {
  gain: number;
  crawl: number;
}
const PART = kit<Pose>({ gain: mul(), crawl: sum() });
interface Part {
  id: string;
}
const part = { id: 'a' };

const counted = () => {
  const calls = { n: 0 };
  const p = patch<Part, Pose>(
    100,
    (phase) => {
      calls.n++;
      return { crawl: 10 * phase };
    },
    { writes: ['crawl'] },
  );
  return { p, calls };
};

describe.each([true, false])('atRest after a probe, lanes %s', (lanes) => {
  it("answers from the frame's probe without calling the patch again", () => {
    const { p, calls } = counted();
    const m = mix<Part, Pose>(PART, { lanes });
    m.cue({ patch: p, loop: true });
    m.sync(0);
    m.atRest(part);
    for (const t of [20, 40, 60]) {
      m.sync(t);
      m.probe(part, {} as Pose);
      const before = calls.n;
      expect(m.atRest(part)).toBe(false);
      expect(calls.n).toBe(before);
    }
  });

  it('answers for the pose the probe gave, though a weight reading host input moved since', () => {
    const input = { w: 1 };
    const { p } = counted();
    const m = mix<Part, Pose>(PART, { lanes });
    m.cue({ patch: p, loop: true, weight: () => input.w });
    m.sync(0);
    m.atRest(part);
    m.sync(50);
    m.probe(part);
    input.w = 0;
    expect(m.atRest(part)).toBe(false);
    m.sync(60);
    expect(m.atRest(part)).toBe(true);
  });

  it('folds again once a voice is cued after the probe', () => {
    const { p } = counted();
    const m = mix<Part, Pose>(PART, { lanes });
    m.atRest(part);
    m.sync(0);
    m.probe(part);
    expect(m.atRest(part)).toBe(true);
    m.cue({ patch: p, loop: true, start: 0 });
    m.sync(0);
    expect(m.atRest(part)).toBe(true);
    m.sync(50);
    m.probe(part);
    m.cue({ patch: p, loop: true, start: 50 });
    expect(m.atRest(part)).toBe(false);
  });

  it('folds again once a voice is stopped, muted or reweighted after the probe', () => {
    const { p } = counted();
    const m = mix<Part, Pose>(PART, { lanes });
    const changes: ((h: ReturnType<typeof m.cue>) => void)[] = [
      (h) => h.fade({ over: 0 }),
      () => m.mute({ over: 0 }),
      (h) => {
        h.weight = 0;
      },
    ];
    m.atRest(part);
    let t = 0;
    for (const change of changes) {
      const h = m.cue({ patch: p, loop: true });
      t += 50;
      m.sync(t);
      m.probe(part);
      expect(m.atRest(part)).toBe(false);
      change(h);
      expect(m.atRest(part)).toBe(true);
      h.fade({ over: 0 });
    }
  });
});

describe("a channel's rest", () => {
  type V = { a: number };
  class Box {
    constructor(public a: number) {}
  }
  const plain = (): Channel<V> => ({
    rest: { a: 0 },
    merge: (x, y) => ({ a: x.a + y.a }),
    scale: (v, w) => ({ a: v.a * w }),
    fold: (into, v, w) => {
      into.a += v.a * w;
      return into;
    },
    lerp: (x, y, u) => ({ a: x.a + (y.a - x.a) * u }),
  });
  const typed = (): Channel<Float32Array> => ({
    rest: new Float32Array(2),
    merge: (x, y) => x.map((v, i) => v + (y[i] as number)) as Float32Array,
    scale: (v, w) => v.map((x) => x * w) as Float32Array,
    fold: (into, v, w) => {
      for (let i = 0; i < 2; i++) into[i] = (into[i] as number) + (v[i] as number) * w;
      return into;
    },
    lerp: (x, y, u) => x.map((v, i) => v + ((y[i] as number) - v) * u) as Float32Array,
  });

  it('is never written into by a fold, across frames or subjects', () => {
    const o = plain();
    const f = typed();
    type P = { o: V; f: Float32Array };
    const m = mix<Part, P>(kit<P>({ o, f }), { lanes: false });
    m.cue({
      patch: patch<Part, P>(0, () => ({ o: { a: 1 }, f: new Float32Array([1, 1]) }), {
        writes: ['o', 'f'],
      }),
    });
    const poses: P[] = [];
    for (let t = 0; t < 3; t++) {
      m.sync(t * 16);
      poses.push(m.probe({ id: 'a' }), m.probe({ id: 'b' }));
    }
    expect(o.rest).toEqual({ a: 0 });
    expect([...(f.rest as Float32Array)]).toEqual([0, 0]);
    for (const p of poses) {
      expect(p.o).toEqual({ a: 1 });
      expect([...p.f]).toEqual([1, 1]);
    }
    expect(poses[0]?.o).not.toBe(poses[1]?.o);
  });

  it('finds a typed-array value at its rest, so a fade at rest ends', () => {
    type P = { f: Float32Array };
    const m = mix<Part, P>(kit<P>({ f: typed() }));
    const settling = patch<Part, P>(
      0,
      (_phase, _p, setting) => ({
        f: new Float32Array(setting.timestamp >= 100 ? [0, 0] : [1, 2]),
      }),
      { writes: ['f'] },
    );
    const h = m.cue({ patch: settling });
    m.sync(0);
    m.probe(part);
    h.fade({ at: 'rest' });
    m.sync(100);
    expect([...m.probe(part).f]).toEqual([0, 0]);
    m.sync(116);
    expect(m.live).toBe(false);
  });

  it('clamps a typed-array value to its channel bounds', () => {
    type P = { f: Float32Array };
    const m = mix<Part, P>(kit<P>({ f: { ...typed(), bounds: [0, 1] } }));
    m.cue({
      patch: patch<Part, P>(0, () => ({ f: new Float32Array([2, -1]) }), { writes: ['f'] }),
    });
    m.sync(0);
    expect([...m.probe(part).f]).toEqual([1, 0]);
  });

  it('copies through the channel when it says how', () => {
    const copies: Box[] = [];
    const box: Channel<Box> = {
      rest: new Box(0),
      copy: (v) => {
        const b = new Box(v.a);
        copies.push(b);
        return b;
      },
      merge: (x, y) => new Box(x.a + y.a),
      scale: (v, w) => new Box(v.a * w),
      fold: (into, v, w) => {
        into.a += v.a * w;
        return into;
      },
      lerp: (x, y, u) => new Box(x.a + (y.a - x.a) * u),
    };
    type P = { b: Box };
    const m = mix<Part, P>(kit<P>({ b: box }), { lanes: false });
    m.cue({ patch: patch<Part, P>(0, () => ({ b: new Box(2) }), { writes: ['b'] }) });
    m.sync(0);
    const p = m.probe(part);
    expect(p.b).toBeInstanceOf(Box);
    expect(p.b.a).toBe(2);
    expect((box.rest as Box).a).toBe(0);
    expect(copies.length).toBeGreaterThan(0);
  });

  it('refuses a cue when fold would write into an object it cannot copy', () => {
    const box: Channel<Box> = {
      rest: new Box(0),
      merge: (x, y) => new Box(x.a + y.a),
      scale: (v, w) => new Box(v.a * w),
      fold: (into) => into,
      lerp: (x) => x,
    };
    type P = { b: Box };
    const m = mix<Part, P>(kit<P>({ b: box }));
    expect(() =>
      m.cue({ patch: patch<Part, P>(0, () => ({ b: new Box(2) }), { writes: ['b'] }) }),
    ).toThrow(/copy/);
  });
});

describe.each([true, false])('a rotation at its rest a different way, lanes %s', (lanes) => {
  type P = { a: number; q: number[] };
  const K = kit<P>({ a: angle(), q: quat() });
  const mixOf = () => mix<Part, P>(K, { lanes });

  it.each([
    ['an angle a whole turn from 0', { a: 180 }, { a: 360 }],
    ['a quaternion at minus the identity', { q: [0, 0, 1, 0] }, { q: [0, 0, 0, -1] }],
  ])('ends a fade at rest on %s', (_, mid: Partial<P>, end: Partial<P>) => {
    const m = mixOf();
    const h = m.cue({
      patch: keys<Part, P>(200, [
        { at: 0.5, delta: mid },
        { at: 1, delta: end },
      ]),
      freeze: 'after',
    });
    for (let t = 0; t <= 300; t += 16) {
      m.sync(t);
      m.probe(part);
    }
    h.fade({ at: 'rest' });
    for (let t = 316; t <= 400; t += 16) {
      m.sync(t);
      m.probe(part);
    }
    expect(h.state).toBe('done');
  });

  // Moving voices and a crowd of subjects, so the lanes fill and answer `atRest` themselves.
  const atLoopStart = <O>(m: Mix<Part, O>): boolean[] => {
    const parts = Array.from({ length: 8 }, (_, i) => ({ id: String(i) }));
    for (let t = 0; t < 400; t += 16) {
      m.sync(t);
      for (const p of parts) m.probe(p);
    }
    m.sync(400);
    return parts.map((p) => m.atRest(p));
  };

  it('finds an angle a whole turn from 0 at rest', () => {
    type A = { a: number };
    const m = mix<Part, A>(kit<A>({ a: angle() }), { lanes });
    m.cue({
      patch: keys<Part, A>(100, [
        { at: 0, delta: { a: 360 } },
        { at: 0.5, delta: { a: 200 } },
        { at: 1, delta: { a: 360 } },
      ]),
      loop: true,
    });
    expect(atLoopStart(m)).toEqual(Array(8).fill(true));
  });

  it('finds quaternions composing to minus the identity at rest', () => {
    type Q = { q: number[] };
    const m = mix<Part, Q>(kit<Q>({ q: quat() }), { lanes });
    const half = Math.SQRT1_2;
    for (let i = 0; i < 2; i++)
      m.cue({
        patch: keys<Part, Q>(100, [
          { at: 0, delta: { q: [0, 0, 1, 0] } },
          { at: 0.5, delta: { q: [0, 0, half, half] } },
          { at: 1, delta: { q: [0, 0, 1, 0] } },
        ]),
        loop: true,
      });
    expect(atLoopStart(m)).toEqual(Array(8).fill(true));
    expect(m.probe({ id: '0' }).q[3]).toBeCloseTo(-1, 12);
  });
});

it('starts new poses with independent copies of nested channel rests', () => {
  const rest = [[0]];
  const channel: Channel<number[][]> = {
    rest,
    merge: (a, b) => [[(a[0]?.[0] ?? 0) + (b[0]?.[0] ?? 0)]],
    scale: (v, w) => [[(v[0]?.[0] ?? 0) * w]],
    lerp: (a) => a,
    fold(into, v, w) {
      const row = into[0] as number[];
      row[0] = (row[0] ?? 0) + (v[0]?.[0] ?? 0) * w;
      return into;
    },
  };
  type RestPose = { xy: number[][] };
  const m = mix<Part, RestPose>(kit({ xy: channel }));
  const pose = m.pose();
  expect(pose.xy[0]?.[0]).toBe(0);
  m.cue({
    patch: patch<Part, RestPose>(0, () => ({ xy: [[3]] }), { writes: ['xy'] }),
  });
  m.sync(0);
  expect(m.probe(part, pose).xy).toEqual([[3]]);
  expect(m.probe({ id: 'b' }).xy).toEqual([[3]]);
  expect(m.pose().xy).toEqual([[0]]);
  expect(rest).toEqual([[0]]);
});

it('rejects a channel with a rest and no scaling operation', () => {
  const m = mix<Part, { n: number }>(
    kit({ n: { rest: 0, merge: (a, b) => a + b, lerp: (a, b, u) => a + (b - a) * u } }),
  );
  expect(() => m.cue({ patch: patch(0, () => ({ n: 2 }), { writes: ['n'] }) })).toThrow(
    /channel n has a rest but no scale/,
  );
});

it('rejects symbol channels', () => {
  const symbol = Symbol('hidden');
  // @ts-expect-error Symbol channels are unsupported.
  expect(() => mix<object, { [symbol]: number }>({ [symbol]: sum() })).toThrow(
    /symbol channel names/,
  );
});

it('types subject callbacks from the mix subject', () => {
  const m = mix<Part, Pose>(PART, {
    keyOf: (subject) => subject.id,
    labelOf: (subject) => subject.id.toUpperCase(),
  });
  expect(m.pose()).toEqual({ gain: 1, crawl: 0 });
  // @ts-expect-error Subject callbacks cannot require an unrelated subject.
  mix<Part, Pose>(PART, { keyOf: (subject: { key: number }) => subject.key });
});

it('reports the same rest result for repeated gap-dependent reads', () => {
  const m = mix<Part, Pose>(PART, { lanes: false });
  m.cue({
    patch: patch(100, () => ({ crawl: 1 }), { writes: ['crawl'] }),
    weight: (_owner, setting) => (setting.dt > 0 ? 1 : 0),
  });
  m.sync(0);
  m.probe(part);
  m.sync(10);
  expect(m.atRest(part)).toBe(false);
  expect(m.atRest(part)).toBe(false);
});

it('reads a function patch at its new weight when checking rest', () => {
  const m = mix<Part, Pose>(PART, { lanes: false });
  const h = m.cue({
    patch: patch<Part, Pose>(
      100,
      (_phase, _part, setting) => ({
        crawl: setting.weight === 1 ? 1 : 0,
      }),
      { writes: ['crawl'] },
    ),
  });
  m.sync(0);
  expect(m.probe(part).crawl).toBe(1);
  h.weight = 0.5;
  expect(m.atRest(part)).toBe(true);
  expect(m.probe(part).crawl).toBe(0);
});

it('reads the current subject’s historical host when checking rest', () => {
  const m = mix<Part, Pose>(PART, { lanes: false }) as Mixer<Part, Pose>;
  const other = { id: 'b' };
  m.hostFor = (subject) => ({ active: subject === part });
  m.cue({
    patch: patch<Part, Pose>(100, () => ({ crawl: 1 }), { writes: ['crawl'] }),
    weight: (_subject, setting) => ((setting.host as { active: boolean }).active ? 1 : 0),
  });
  m.sync(0);
  expect(m.probe(part).crawl).toBe(1);
  expect(m.probe(other).crawl).toBe(0);
  expect(m.atRest(part)).toBe(false);
});

it('ignores a settled role member on the first rest check after probing', () => {
  const m = mix<Part, Pose>(PART, { lanes: false });
  const a = m.cue({
    patch: patch(100, (u) => ({ crawl: u ? 0 : 10 }), { writes: ['crawl'] }),
    role: 'pair',
  });
  m.cue({ patch: patch(100, () => ({ crawl: 10 }), { writes: ['crawl'] }), role: 'pair' });
  m.cue({ patch: patch(100, () => ({ crawl: -10 }), { writes: ['crawl'] }) });
  m.sync(0);
  m.probe(part);
  a.fade({ at: 'rest' });
  m.sync(10);
  expect(m.probe(part).crawl).toBe(0);
  expect(m.atRest(part)).toBe(true);
});

it('allows a settling voice to return an undeclared diagnostic property', () => {
  const m = mix<Part, Pose>(PART, { lanes: false });
  const patchWithExtra = patch<Part, Pose>(100, (u) => ({ crawl: u ? 0 : 1, diagnostic: 2 }), {
    writes: ['crawl'],
  });
  const h = m.cue({ patch: patchWithExtra });
  m.sync(0);
  m.probe(part);
  h.fade({ at: 'rest' });
  m.sync(10);
  expect(m.probe(part).crawl).toBe(0);
});

const customRest = <T>(rest: T): Channel<T> => ({
  rest,
  scale: (v) => v,
  merge: (_a, b) => b,
  lerp: (_a, b) => b,
});

it('reports an unchanged copy of a structured object rest', () => {
  const rest = { gain: 0, nested: { cutoff: 1 } };
  const m = mix<Part, { value: typeof rest }>(kit({ value: customRest(rest) }));
  m.sync(0);
  expect(m.probe(part).value).not.toBe(rest);
  expect(m.atRest(part)).toBe(true);
});

it('reports an unchanged copy of a circular array rest', () => {
  const rest: unknown[] = [];
  rest.push(rest, 2);
  const m = mix<Part, { value: unknown[] }>(kit({ value: customRest(rest) }));
  m.sync(0);
  expect(m.probe(part).value).not.toBe(rest);
  expect(m.atRest(part)).toBe(true);
});

it('reports an infinite rest unchanged', () => {
  const rest = Number.POSITIVE_INFINITY;
  const m = mix<Part, { value: number }>(
    kit({
      value: { rest, merge: Math.min, lerp: (_a, b) => b },
    }),
  );
  m.sync(0);
  expect(m.probe(part).value).toBe(rest);
  expect(m.atRest(part)).toBe(true);
});

it('reports the weight of the last probe after a dry rest check', () => {
  const m = mix<Part, Pose>(PART, { lanes: false });
  const h = m.cue({
    patch: patch(0, () => ({ crawl: 4 }), { writes: ['crawl'] }),
    weight: (_subject, setting) => (setting.dt > 0 ? 1 : 0),
  });
  m.sync(0);
  m.probe(part);
  m.sync(16);
  expect(m.probe(part).crawl).toBe(4);
  expect(h.weightOf(part)).toBe(1);
  expect(m.atRest(part)).toBe(false);
  expect(h.weightOf(part)).toBe(1);
});

it('regards a copied Date nested in a rest as equal', () => {
  const rest = { time: new Date(0), offset: 0 };
  const channel: Channel<typeof rest> = { rest, lerp: (a) => a, merge: (a) => a, scale: (a) => a };
  const m = mix<null, { x: typeof rest }>(kit({ x: channel }));
  m.sync(0);
  expect(m.probe(null).x.time).not.toBe(rest.time);
  expect(m.atRest(null)).toBe(true);
});

it('includes enumerable symbol properties in rest equality', () => {
  const amount = Symbol('amount');
  expect(near({ [amount]: 0 }, { [amount]: 0 })).toBe(true);
  expect(near({ [amount]: 1 }, { [amount]: 0 })).toBe(false);
  const rest = { [amount]: 0 };
  const channel: Channel<typeof rest> = {
    rest,
    lerp: (a) => a,
    merge: (_a, b) => b,
    scale: (a) => a,
  };
  const m = mix<null, { x: typeof rest }>(kit({ x: channel }));
  m.sync(0);
  expect(m.atRest(null)).toBe(true);
  m.cue({ patch: patch(0, () => ({ x: { [amount]: 1 } }), { writes: ['x'] }) });
  m.probe(null);
  expect(m.atRest(null)).toBe(false);
});

it('does not treat foreign DataViews as empty indexed arrays', () => {
  const [a, b] = runInNewContext(
    '[new DataView(Uint8Array.of(0).buffer), new DataView(Uint8Array.of(1).buffer)]',
  ) as [DataView, DataView];
  expect(near(a, a)).toBe(true);
  expect(near(a, b)).toBe(false);
});

it('clamps foreign Float32 rests to an in-range fractional value', () => {
  const Foreign = runInNewContext('Float32Array') as typeof Float32Array;
  const channel: Channel<Float32Array> = {
    rest: new Foreign([1]),
    bounds: [0.2, 0.8],
    copy: (value) => new Foreign(value),
    merge: (a) => a,
    lerp: (a) => a,
    scale: (a) => a,
  };
  const m = mix<null, { f: Float32Array }>(kit({ f: channel }));
  m.sync(0);
  const x = m.probe(null).f[0] as number;
  expect(x).toBeLessThanOrEqual(0.8);
  expect(x).toBeGreaterThan(0.79);
  expect(m.atRest(null)).toBe(true);
});

it.each([true, false])('reports a bounded delivered identity as at rest, lanes %s', (lanes) => {
  const m = mix(kit({ gain: mul({ bounds: [0, 0.8] }), position: sum({ bounds: [10, 100] }) }), {
    lanes,
  });
  m.sync(0);
  expect(m.probe(null)).toEqual({ gain: 0.8, position: 10 });
  expect(m.atRest(null)).toBe(true);
});

it('uses the raw additive rest when a bounded voice fades', () => {
  const m = mix<object, { x: number }>(kit({ x: sum({ bounds: [1, 10] }) }), { lanes: false });
  const cell = {};
  let x = 2;
  m.sync(0);
  m.cue({ patch: patch<object, { x: number }>(1000, () => ({ x: 3 }), { writes: ['x'] }) });
  const leaving = m.cue({
    patch: patch<object, { x: number }>(1000, () => ({ x }), { writes: ['x'] }),
  });
  expect(m.probe(cell).x).toBe(5);
  leaving.fade({ at: 'rest' });
  x = 1;
  m.sync(20);
  expect(m.probe(cell).x).toBe(4);
  x = 0;
  m.sync(40);
  expect(m.probe(cell).x).toBe(3);
});

it('recognizes whole turns in a vector with a custom arithmetic member', () => {
  const axis: Channel<number> = {
    rest: 0,
    merge: (a, b) => a + b,
    scale: (a, w) => a * w,
    lerp: (a, b, u) => a + (b - a) * u,
  };
  type P = { v: number[] };
  const m = mix<object, P>(kit({ v: vec([angle(), axis]) }));
  m.sync(0);
  for (let i = 0; i < 2; i++)
    m.cue({ patch: patch<object, P>(1000, () => ({ v: [180, 0] }), { writes: ['v'] }) });
  expect(m.atRest({})).toBe(true);
});

it('uses custom equality for a copied class-valued rest', () => {
  class Point {
    constructor(readonly x: number) {}
  }
  const channel: Channel<Point> = {
    ...customRest(new Point(0)),
    copy: (v) => new Point(v.x),
    equals: (a, b) => a.x === b.x,
  };
  const m = mix<null, { value: Point }>(kit({ value: channel }));
  m.sync(0);
  expect(m.probe(null).value).not.toBe(channel.rest);
  expect(m.atRest(null)).toBe(true);
  m.cue({ patch: patch(0, () => ({ value: new Point(1) }), { writes: ['value'] }) });
  m.sync(1);
  expect(m.atRest(null)).toBe(false);
});

it('reports equal copied Dates from another realm, including invalid Dates', () => {
  const Foreign = runInNewContext('Date') as DateConstructor;
  const m = mix<null, { value: Date }>(
    kit({ value: { ...customRest(new Foreign(0)), copy: (v) => new Foreign(v.getTime()) } }),
  );
  m.sync(0);
  expect(m.atRest(null)).toBe(true);
  expect(near(new Foreign(0), new Date(1))).toBe(false);
  expect(near(new Foreign(NaN), new Date(NaN))).toBe(true);
});

it('compares the order and contents of cloned collections, including cycles', () => {
  const a = { overrides: new Map<unknown, unknown>(), options: new Set<unknown>() };
  a.overrides.set({ key: 1 }, a.options);
  a.options.add(a);
  const m = mix<null, { value: typeof a }>(kit({ value: customRest(a) }));
  m.sync(0);
  expect(m.probe(null).value.overrides).not.toBe(a.overrides);
  expect(m.atRest(null)).toBe(true);
  expect(near(a, { ...a, overrides: new Map() })).toBe(false);
  expect(near(new Set([1, 2]), new Set([2, 1]))).toBe(false);
});

it('compares the visible bytes of copied DataViews and nested buffers', () => {
  const v = new DataView(Uint8Array.of(7, 0, 1, 7).buffer, 1, 2);
  const m = mix<null, { value: DataView }>(kit({ value: customRest<DataView>(v) }));
  m.sync(0);
  expect(m.probe(null).value).not.toBe(v);
  expect(m.atRest(null)).toBe(true);
  expect(near(v, new DataView(Uint8Array.of(0, 1).buffer))).toBe(true);
  expect(near(v, new DataView(Uint8Array.of(1, 0).buffer))).toBe(false);
  expect(near({ data: v.buffer }, { data: Uint8Array.of(7, 0, 1, 7).buffer })).toBe(true);
  expect(near({ data: v.buffer }, { data: Uint8Array.of(7, 1, 0, 7).buffer })).toBe(false);
});

it('includes named and symbol array fields in rest equality', () => {
  const mark = Symbol('mark');
  const rest = Object.assign([0, 1], { unit: 'px', [mark]: 1 });
  const m = mix<null, { value: typeof rest }>(kit({ value: customRest(rest) }));
  m.sync(0);
  expect(m.atRest(null)).toBe(true);
  expect(near(rest, Object.assign([0, 1], { unit: 'px', [mark]: 2 }))).toBe(false);
  m.cue({
    patch: patch(0, () => ({ value: Object.assign([0, 1], { unit: '%', [mark]: 1 }) }), {
      writes: ['value'],
    }),
  });
  m.sync(1);
  expect(m.atRest(null)).toBe(false);
});

describe.each([true, false])('atRest after an aside, lanes %s', (lanes) => {
  it.each(['probe', 'pull'] as const)(
    "folds afresh rather than answer from a %s inside a patch's read of its own subject",
    (read) => {
      let inner = false;
      let w = 1;
      let throwing = true;
      const m = mix<Part, Pose>(PART, { lanes });
      const p = patch<Part, Pose>(
        1000,
        () => {
          if (inner) return { crawl: 1 };
          inner = true;
          try {
            if (read === 'probe') m.probe(part);
            else m.pull([part], { gain: new Float64Array(1), crawl: new Float64Array(1) });
          } finally {
            inner = false;
          }
          if (throwing) throw new Error('outer');
          return { crawl: 1 };
        },
        { writes: ['crawl'] },
      );
      m.sync(0);
      m.atRest(part);
      m.cue({ patch: p, weight: () => w, subjects: [part] });
      m.sync(16);
      expect(() => m.probe(part)).toThrow('outer');
      w = 0;
      throwing = false;
      expect(m.atRest(part)).toBe(true);
    },
  );
});

it.each([true, false])('compares nothing with rest in a pull made aside, lanes %s', (lanes) => {
  type P = { x: number; y: number; tag: number };
  let compared = 0;
  const tag: Channel<number> = {
    ...customRest(0),
    equals: (a, b) => {
      compared++;
      return a === b;
    },
  };
  const [a, b] = [{ id: 'a' }, { id: 'b' }];
  const m = mix<Part, P>(kit<P>({ tag, x: sum(), y: sum() }), { lanes });
  let inner = false;
  let asides = 0;
  const out = () => ({ x: new Float64Array(2), y: new Float64Array(2) });
  const list = [b, a];
  // A patch that steps plays off lanes.
  const pulls = patch<Part, P, object>(
    1000,
    () => {
      if (!inner) {
        inner = true;
        const before = compared;
        m.pull(list, out());
        expect(compared).toBe(before);
        asides++;
        inner = false;
      }
      return { y: 1 };
    },
    { writes: ['y'], state: () => ({}), step: () => {} },
  );
  m.sync(0);
  m.atRest(a);
  m.cue({ patch: keys(1000, [{ at: 0, delta: { x: 1 } }]), subjects: [a, b], loop: true });
  m.cue({ patch: pulls, subjects: [a], loop: true });
  for (const t of [16, 32, 48, 64]) {
    m.sync(t);
    m.probe(b);
    m.probe(a);
  }
  expect(asides).toBeGreaterThan(3);
  expect(compared).toBeGreaterThan(0);
});

it.each([false, true])('keeps a host rest stamp across nested reads, lanes %s', (lanes) => {
  const a = { id: 'a' };
  const b = { id: 'b' };
  const m = mix<Part, Pose>(PART, { lanes });
  const other = mix<Part, Pose>(PART, { lanes });
  let weight = 0;
  m.sync(0);
  other.sync(0);
  m.cue({
    patch: patch(1000, () => ({ crawl: 1 }), { writes: ['crawl'] }),
    subjects: [b],
    weight: () => weight,
  });
  const readPull = { id: 'pull' };
  for (const reader of [m, other]) {
    reader.cue({
      patch: patch(1000, () => ({ crawl: m.probe(b).crawl }), { writes: ['crawl'] }),
      subjects: [a],
    });
    reader.cue({
      patch: patch(
        1000,
        () => {
          const crawl = new Float64Array(1);
          m.pull([b], { gain: new Float64Array(1), crawl });
          return { crawl: crawl[0] as number };
        },
        { writes: ['crawl'] },
      ),
      subjects: [readPull],
    });
  }
  m.sync(16);
  other.sync(16);
  for (const [reader, subject] of [
    [m, a],
    [other, a],
    [m, readPull],
    [other, readPull],
  ] as const) {
    weight = 0;
    expect(m.atRest(b)).toBe(true);
    expect(m.probe(b).crawl).toBe(0);
    weight = 1;
    expect(reader.probe(subject).crawl).toBe(1);
    expect(m.atRest(b)).toBe(true);
  }
});
