import { expect, expectTypeOf, it, vi } from 'vitest';
import { kit, last, mul, sum, vec, vouch } from '../../../../src/engine/fold/channels.js';
import { Probes } from '../../../../src/engine/lanes/pull/probes.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import type { Subject } from '../../../../src/engine/subject/subject.js';
import type { Channel, Resting } from '../../../../src/types.js';
import { color, oklab } from '../../../../src/values/color/color.js';
import { overlay } from '../../../../src/values/color/stack-rules.js';
import { angle, quat } from '../../../../src/values/geometry/rotation.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';

const subject = {};
const other = {};
const subjects = [subject, other];
const head = () => ({ probeEpoch: -1, probeRow: -1, probeOther: null }) as Subject<unknown>;
const channel = <T>(value: Channel<T>) => value as Channel<unknown>;

it.each([false, true])('counts repeated angle writes in a role, lanes %s', (lanes) => {
  const m = mix<object, { heading: number }>(kit({ heading: angle({ turn: 360 }) }), { lanes });
  m.sync(0);
  m.cue({
    patch: patch(1000, () => ({ heading: 0 }), { writes: ['heading', 'heading'] }),
    subjects,
    role: 'heading',
    weight: 0.25,
  });
  m.cue({
    patch: patch(1000, () => ({ heading: 90 }), { writes: ['heading'] }),
    subjects,
    role: 'heading',
    weight: 0.25,
  });
  m.sync(10);
  m.probe(subject);
  m.probe(other);
  m.sync(20);
  expect(m.probe(subject).heading).toBeCloseTo(22.5);
  if (lanes)
    expect((m as Mixer<object, { heading: number }>).lanes?.bySlot[0]?.name).toBe('heading');
});

it.each([false, true])(
  'folds angle means through the arithmetic of mixed vectors, lanes %s',
  (lanes) => {
    type Pose = { bearing: [number, number] };
    const m = mix<object, Pose>(kit({ bearing: vec([mul(), angle({ turn: 360 })]) }), { lanes });
    m.sync(0);
    for (const [gain, heading] of [
      [2, 0],
      [3, 200],
      [4, 150],
    ] as const)
      m.cue({
        patch: keys<object, Pose>(1000, [{ at: 1, delta: { bearing: [gain, heading] } }]),
        subjects,
        role: 'bearing',
      });
    m.sync(10);
    const q = m.probe(subject).bearing;
    expect(q[0]).toBeCloseTo(3);
    expect(q[1]).toBeCloseTo(350 / 3);
    if (lanes) expect((m as Mixer<object, Pose>).lanes?.bySlot[0]?.name).toBe('bearing');
  },
);

it.each([false, true])(
  'folds every layer of a first color stack into the one layer of its role, lanes %s',
  (lanes) => {
    type Pose = { tint: number[]; scalar: number };
    const source = color(overlay({ layers: 4 }));
    const colors = [0xf04020, 0x40e020, 0x2030e0].map((c) => oklab(c));
    const tint = colors.reduce((acc, value) => source.merge(acc, value), source.rest as number[]);
    const dest = color(overlay({ layers: 2 }));
    // All three layers average into the one, though the destination has room for two.
    const mean = [0, 1, 2, 3].map((i) => colors.reduce((sum, c) => sum + (c[i] as number), 0) / 3);
    const expected = dest.merge(dest.rest as number[], mean);
    expect(expected[1]).toBe(1);
    const m = mix<object, Pose>(kit({ tint: dest, scalar: sum() }), { lanes });
    m.sync(0);
    m.cue({
      patch: patch<object, Pose>(1000, () => ({ tint, scalar: 0 }), { writes: ['tint', 'scalar'] }),
      subjects,
      role: 'tint',
    });
    m.sync(10);
    m.probe(subject);
    m.probe(other);
    m.sync(20);
    const alone = m.probe(subject).tint;
    expect(alone).toHaveLength(expected.length);
    for (const [i, x] of expected.entries()) expect(alone[i]).toBeCloseTo(x, 6);
    if (lanes) expect((m as Mixer<object, Pose>).lanes?.bySlot[0]?.name).toBe('tint');
    const second = colors[1] as number[];
    m.cue({
      patch: patch<object, Pose>(1000, () => ({ tint: second, scalar: 0 }), {
        writes: ['tint', 'scalar'],
      }),
      subjects,
      role: 'tint',
    });
    m.sync(30);
    expect(m.probe(subject).tint).toEqual(
      dest.merge(dest.rest as number[], dest.lerp(tint, second, 0.5)),
    );
  },
);

it.each([false, true])('returns a one-axis replacement vector as an array, lanes %s', (lanes) => {
  type Pose = { x?: number[] };
  const replacement = last<number>();
  vouch(channel(replacement), { op: 'last', axes: 1 });
  const m = mix<object, Pose>(kit<Pose>({ x: vec(1, replacement) }), { lanes });
  m.sync(0);
  m.cue({
    patch: keys<object, Pose>(1000, [{ at: 1, delta: { x: [7] } }]),
    subjects,
  });
  m.sync(10);
  m.probe(subject);
  m.probe(other);
  m.sync(20);
  expect(m.probe(subject).x).toEqual([7]);
  if (lanes) expect((m as Mixer<object, Pose>).lanes?.bySlot[0]?.name).toBe('x');
});

it.each([false, true])('detaches aliased array output fields, lanes %s', (lanes) => {
  type Pose = { a: number[]; b: number[] };
  const m = mix<object, Pose>(kit({ a: vec(2, sum()), b: vec(2, sum()) }), { lanes });
  m.sync(0);
  m.cue({
    patch: keys<object, Pose>(1000, [{ at: 1, delta: { a: [1, 2], b: [3, 4] } }]),
    subjects: [subject],
  });
  const shared = [0, 0];
  const out = { a: shared, b: shared };
  m.sync(10);
  expect(m.probe(subject, out)).toBe(out);
  expect(out).toEqual({ a: [1, 2], b: [3, 4] });
  expect(out.a).not.toBe(out.b);
});

it.each([false, true])('keeps an out-of-bound leader’s role position, lanes %s', (lanes) => {
  const rotation = quat();
  const c = Math.SQRT1_2;
  type Q = [number, number, number, number];
  type Pose = { q: Q };
  const x: Q = [c, 0, 0, c];
  const y: Q = [0, c, 0, c];
  const z: Q = [0, 0, c, c];
  const m = mix<object, Pose>(kit({ q: rotation }), { lanes });
  m.plot(subjects, new Float64Array([10, 0, 0, 0]));
  m.sync(0);
  const turn = (q: Q) => keys<object, Pose>(1000, [{ at: 1, delta: { q } }]);
  m.cue({ patch: turn(z), subjects, role: 'turn', weight: m.around({ x: 0, r: 1 }) });
  m.cue({ patch: turn(x), subjects });
  m.cue({ patch: turn(y), subjects, role: 'turn' });
  m.sync(10);
  m.probe(subject);
  m.probe(other);
  m.sync(20);
  const expected = rotation.merge(y, x);
  expect(m.probe(subject).q).toEqual(expected);
  if (lanes) expect((m as Mixer<object, Pose>).lanes?.bySlot[0]?.name).toBe('q');
});

it.each([false, true])(
  'records callback-valued poses without sharing mutable probe maps, lanes %s',
  (lanes) => {
    const callback = () => 1;
    const entries = new Map([['count', 1]]);
    type Pose = { data?: { entries: Map<string, number>; activate: () => number } };
    const m = mix<object, Pose>(kit<Pose>({ data: last<NonNullable<Pose['data']>>() }), {
      lanes,
    }) as Mixer<object, Pose>;
    m.sync(0);
    m.cue({
      patch: patch<object, Pose>(1000, () => ({ data: { entries, activate: callback } }), {
        writes: ['data'],
      }),
      subjects: [subject],
    });
    m.sync(10);
    const posed = m.probe(subject);
    expect(posed.data?.activate).toBe(callback);
    entries.set('count', 2);
    const samples: Parameters<Probes['samples']>[1] = [];
    m.probes?.samples(m.chains.get(subject), samples);
    const stored = samples[0]?.pose.data as Pose['data'];
    expect(stored?.entries.get('count')).toBe(1);
    stored?.entries.set('count', 3);
    samples.length = 0;
    m.probes?.samples(m.chains.get(subject), samples);
    expect((samples[0]?.pose.data as Pose['data'] | undefined)?.entries.get('count')).toBe(1);
  },
);

it('keeps present NaNs and distinguishes absent from empty channels in adjacent probe rows', () => {
  const probes = new Probes(
    ['x', 'v', 'empty'],
    [channel(last<number>()), channel(vec(2, last<number>())), channel(vec(0, last<number>()))],
  );
  const a = head();
  const b = head();
  probes.note(a, { x: 1, v: [1, 2], empty: [] }, { sampled: 10 });
  probes.note(b, { x: 2, v: [2, 3] }, { sampled: 10 });
  probes.note(a, { x: NaN, v: [NaN, 7] }, { sampled: 20 });
  const first: Parameters<Probes['samples']>[1] = [];
  const second: Parameters<Probes['samples']>[1] = [];
  probes.samples(a, first);
  probes.samples(b, second);
  expect(first[0]?.pose).toEqual({ x: NaN, v: [NaN, 7] });
  expect(first[1]?.pose).toEqual({ x: 1, v: [1, 2], empty: [] });
  expect(second[0]?.at).toBe(10);
  expect(second[0]?.pose).toEqual({ x: 2, v: [2, 3] });
});

it.each([true, false])(
  'writes array fields and refuses readonly ones, generated %s',
  (generated) => {
    const stub = generated
      ? undefined
      : vi.spyOn(globalThis, 'Function').mockImplementation(() => {
          throw new Error('CSP');
        });
    try {
      type Pose = { v: number[]; a: number; b: number };
      const digit = generated ? 'a' : 'b';
      const channels = generated
        ? kit<Pose>({ v: vec(2, sum()), a: sum(), b: sum() })
        : kit<Pose>({ b: sum(), a: sum(), v: vec(2, sum()) });
      const m = mix<object, Pose>(channels, { lanes: true }) as Mixer<object, Pose>;
      m.sync(0);
      m.cue({
        patch: patch<object, Pose>(1000, () => ({ v: [1, 2], a: 5, b: 5 }), {
          writes: ['v', 'a', 'b'],
        }),
        subjects: [subject],
      });
      m.sync(10);
      m.probe(subject);
      m.sync(20);
      m.probe(subject);
      const lanes = m.lanes;
      const head = m.chains.get(subject);
      if (lanes === null || head === undefined) throw new Error('missing lane pose');
      expect(lanes.bySlot.filter(Boolean)).toHaveLength(3);
      const pose = {};
      lanes.copy(head.slot, pose);
      expect.soft(Object.getPrototypeOf(pose)).toBe(Object.prototype);
      expect.soft((pose as { v?: number[] }).v).toEqual([1, 2]);
      const fixed = Object.defineProperty({}, digit, { value: 0 });
      expect(() => lanes.copy(head.slot, fixed)).toThrow(TypeError);
    } finally {
      stub?.mockRestore();
    }
  },
);

it('allows an optional pose field for a rest-less channel', () => {
  type Pose = { label?: string };
  const m = mix<object, Pose>(kit<Pose>({ label: last<string>() }));
  m.sync(0);
  const current = m.probe(subject);
  const projected = m.project(0).probe(subject);
  expectTypeOf(current.label).toEqualTypeOf<string | undefined>();
  expectTypeOf(projected.label).toEqualTypeOf<string | undefined>();
  expect(current).toEqual({});
  expect(projected).toEqual({});
});

it('calls a channel copy method with its channel as receiver when making a pose', () => {
  const field: Resting<number[]> = {
    ...last<number[]>(),
    rest: [1, 2],
    copy(value) {
      return value.slice(0, this.rest?.length ?? 0);
    },
  };
  const m = mix<object, { value: number[] }>(kit({ value: field }));
  expect(m.pose().value).toEqual([1, 2]);
});

it('detaches two aliased rest-less colors on lanes', () => {
  type Pose = { a?: number[]; b?: number[] };
  const m = mix<object, Pose>(kit({ a: color(last()), b: color(last()) }), { lanes: true });
  const a = oklab(0xff0000);
  const b = oklab(0x0000ff);
  m.cue({ patch: patch(0, () => ({ a, b }), { writes: ['a', 'b'] }) });
  m.sync(0);
  m.probe(subject);
  m.probe(other);
  m.sync(10);
  const array = new Array<number>(4).fill(0);
  const out = { a: array, b: array };
  expect(m.probe(subject, out)).toEqual({ a, b });
  expect(out.a).not.toBe(out.b);
  expect((m as Mixer<object, Pose>).linkedLaned).toBe(true);
  expect((m as Mixer<object, Pose>).lanes?.laned.map((l) => l.name)).toEqual(['a', 'b']);
});

it.each([false, true])(
  'never fills an output array backed by another channel rest, lanes %s',
  (lanes) => {
    type Pose = { a: number[]; b: number[] };
    const channels = kit<Pose>({ a: vec(2, sum()), b: vec(2, mul()) });
    const m = mix<object, Pose>(channels, { lanes });
    m.cue({ patch: keys(100, [{ at: 0, delta: { a: [2, 3], b: [4, 5] } }]), subjects: [subject] });
    m.sync(0);
    m.probe(subject);
    m.sync(10);
    const rest = channels.b.rest as number[];
    const out = { a: rest, b: [0, 0] };
    expect(m.probe(subject, out)).toEqual({ a: [2, 3], b: [4, 5] });
    expect(rest).toEqual([1, 1]);
    expect(m.pose()).toEqual({ a: [0, 0], b: [1, 1] });
  },
);

it.each([false, true])(
  'folds into a new array where the out array is frozen, lanes %s',
  (lanes) => {
    type Pose = { a: number[] };
    const m = mix<object, Pose>(kit<Pose>({ a: vec(2, sum()) }), { lanes });
    m.cue({ patch: keys(100, [{ at: 0, delta: { a: [2, 3] } }]), subjects: [subject] });
    m.sync(0);
    m.probe(subject);
    m.sync(10);
    const frozen = Object.freeze([7, 7]) as number[];
    const out = { a: frozen };
    expect(m.probe(subject, out)).toEqual({ a: [2, 3] });
    expect(out.a).not.toBe(frozen);
    expect(frozen).toEqual([7, 7]);
  },
);

it.each([false, true])(
  'gives a role no place from an out-of-bound member whose stagger has yet to start, lanes %s',
  (lanes) => {
    const rotation = quat();
    const c = Math.SQRT1_2;
    type Q = [number, number, number, number];
    type Pose = { q: Q };
    const x: Q = [c, 0, 0, c];
    const y: Q = [0, c, 0, c];
    const m = mix<object, Pose>(kit({ q: rotation }), { lanes });
    m.plot(subjects, new Float64Array([10, 0, 0, 0]));
    m.sync(0);
    const turn = (q: Q) => keys<object, Pose>(1000, [{ at: 1, delta: { q } }]);
    m.cue({
      patch: turn([0, 0, c, c]),
      subjects,
      role: 'turn',
      weight: m.around({ x: 0, r: 1 }),
      stagger: (s) => (s === subject ? 50 : 0),
    });
    m.cue({ patch: turn(x), subjects });
    m.cue({ patch: turn(y), subjects, role: 'turn' });
    for (const [t, expected] of [
      [10, rotation.merge(x, y)],
      [20, rotation.merge(x, y)],
      [60, rotation.merge(y, x)],
      [70, rotation.merge(y, x)],
    ] as const) {
      m.sync(t);
      expect(m.probe(subject).q).toEqual(expected);
      m.probe(other);
    }
    if (lanes) expect((m as Mixer<object, Pose>).lanes?.bySlot[0]?.name).toBe('q');
  },
);

it.each([false, true])(
  'switches a channel written twice off its band in both places, lanes %s',
  (lanes) => {
    type Pose = { tint?: number[] };
    const m = mix<object, Pose>(kit<Pose>({ tint: color(last()) }), {
      lanes,
      band: { on: 0.8, off: 0.2 },
    });
    const tint = oklab(0x40e020);
    m.sync(0);
    const voice = m.cue({
      patch: patch<object, Pose>(1000, () => ({ tint }), { writes: ['tint', 'tint'] }),
      subjects,
      loop: true,
    });
    /** A patch that steps plays off lanes, and holds every voice of its channel there with it. */
    const block = () =>
      m.cue({
        patch: patch<object, Pose, object>(1000, () => ({}), {
          writes: ['tint'],
          state: () => ({}),
          step: () => {},
        }),
        subjects,
        loop: true,
      });
    let t = 0;
    const read = (weight: number) => {
      voice.weight = weight;
      t += 10;
      m.sync(t);
      m.probe(other);
      return m.probe(subject).tint;
    };
    const first = block();
    expect(read(1)).toEqual(tint);
    first.fade({ over: 0 });
    expect(read(1)).toEqual(tint);
    expect(read(0.1)).toBeUndefined();
    if (lanes) expect((m as Mixer<object, Pose>).lanes?.bySlot[0]?.name).toBe('tint');
    block();
    expect(read(0.5)).toBeUndefined();
  },
);

for (const order of ['probe then probe', 'probe then pull', 'pull then probe'] as const) {
  for (const grid of [false, true]) {
    it(`uses the pre-step signal weight for ${order}, grid ${grid}`, () => {
      type Pose = { x: number };
      const m = mix<object, Pose>(kit({ x: sum() }), {
        lanes: false,
        grid: grid ? 100 : undefined,
      });
      const p = patch<object, Pose, { steps: number }>(1000, () => ({ x: 10 }), {
        writes: ['x'],
        state: () => ({ steps: 0 }),
        step: (state) => {
          state.steps++;
        },
      });
      m.cue({
        patch: p,
        weight: (_subject, setting) => ((setting.state as { steps: number }).steps === 0 ? 1 : 0.5),
      });
      m.sync(0);
      m.sync(100);
      if (!grid) m.rate = 0;
      const x = new Float64Array(1);
      const pull = () => {
        m.pull([subject], { x });
        return x[0];
      };
      const probe = () => m.probe(subject).x;
      expect(order.startsWith('pull') ? pull() : probe()).toBe(10);
      m.sync(150);
      expect(order.endsWith('pull') ? pull() : probe()).toBe(10);
    });
  }
}

it.each([false, true])(
  'does not interpolate an angle member of a mixed role, lanes %s',
  (lanes) => {
    type Pose = { bearing: [number, number] };
    const heading = angle({ turn: 360 });
    const bearing = vec([mul(), heading]);
    const m = mix<object, Pose>(kit({ bearing }), { lanes });
    m.sync(0);
    for (const [gain, direction] of [
      [2, 350],
      [6, 10],
    ] as const)
      m.cue({
        patch: keys<object, Pose>(1000, [{ at: 0, delta: { bearing: [gain, direction] } }]),
        subjects,
        role: 'bearing',
      });
    for (const t of [10, 20, 30]) {
      m.sync(t);
      m.probe(subject);
      m.probe(other);
    }
    heading.lerp = () => {
      throw new Error('interpolated a heading');
    };
    m.sync(40);
    const result = m.probe(subject).bearing;
    expect(result[0]).toBeCloseTo(4);
    expect(result[1]).toBeCloseTo(0);
    if (lanes) expect((m as Mixer<object, Pose>).lanes?.bySlot[0]?.name).toBe('bearing');
  },
);
