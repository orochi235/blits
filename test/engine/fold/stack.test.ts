import { describe, expect, it } from 'vitest';
import { kit, last, max, mul, sum, type Vec, vec } from '../../../src/engine/fold/channels.js';
import { fold } from '../../../src/engine/fold/stack.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import type { Kit } from '../../../src/types.js';
import { ink, oklab } from '../../../src/values/color/color.js';
import { quat } from '../../../src/values/geometry/rotation.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

interface Pose {
  position: Vec<3>;
  scale: number;
  dark: number;
  opacity: number;
  spin: Vec<4>;
  label?: string;
  tint?: number[];
}

const POSE = kit<Pose>({
  position: vec(3, sum()),
  scale: mul(),
  dark: max(),
  opacity: mul({ bounds: [0, 1] }),
  spin: quat(),
  label: last<string>(),
  tint: last<number[]>(),
});

const half = Math.SQRT1_2;
const deltas: Partial<Pose>[] = [
  { position: [1, 2, 3], scale: 2, label: 'a', tint: [1, 0, 0] },
  { position: [-4, 0, 1], dark: 0.5, opacity: 3, spin: [0, 0, half, half] },
  { scale: 0.5, dark: 0.8, label: 'b', spin: [half, 0, 0, half] },
  { opacity: 0.25, tint: [0, 1, 0] },
];

/** What a mix gives for one voice per delta, at these weights. */
function mixed(weights?: readonly number[]): Pose {
  const m = mix<string, Pose>(POSE);
  deltas.forEach((delta, i) => {
    m.cue({
      patch: patch<string, Pose>(0, () => delta, { writes: Object.keys(delta) as (keyof Pose)[] }),
      weight: weights?.[i] ?? 1,
    });
  });
  m.sync(0);
  return m.probe('a');
}

describe('fold', () => {
  it('is the mix with every weight at 1 where none is given', () => {
    expect(fold(POSE, deltas)).toEqual(mixed());
  });

  for (const weights of [
    [1, 0.5, 0.25, 1],
    [0.3, 1, 0.7, 0],
    [0.6, 0.59, 0, 0.61],
    [0, 0, 0, 0],
  ])
    it(`is the mix at weights ${weights.join(', ')}`, () => {
      expect(fold(POSE, deltas, weights)).toEqual(mixed(weights));
    });

  it('omits rest-less fields with no admitted deltas', () => {
    const pose = fold(POSE, [{ label: 'ignored' }], [0]);
    expect(Object.keys(pose)).not.toContain('label');
    expect(Object.keys(fold(POSE, []))).not.toContain('tint');
    expect(pose).toEqual({
      position: [0, 0, 0],
      scale: 1,
      dark: 0,
      opacity: 1,
      spin: [0, 0, 0, 1],
    });
  });

  it('holds a weight to 0..1 and a pose to its bounds', () => {
    expect(fold(POSE, [{ scale: 3 }], [5]).scale).toBe(3);
    expect(fold(POSE, [{ scale: 3 }], [-1]).scale).toBe(1);
    expect(fold(POSE, [{ opacity: 4 }]).opacity).toBe(1);
  });

  it('hands back nothing a delta or the kit still holds', () => {
    const position: Vec<3> = [1, 1, 1];
    const tint = [0.5, 0.5, 0.5];
    const pose = fold(POSE, [{ position, tint }]);
    expect(pose.position).not.toBe(position);
    expect(pose.position).not.toBe(POSE.position.rest);
    expect(pose.tint).not.toBe(tint);
    expect(fold(POSE, []).spin).not.toBe(POSE.spin.rest);
  });
});

it('reads a contribution field a delta inherits in standalone, general, and lane folds', () => {
  type Keys = { own: number; ordinary: number };
  const channels = kit<Keys>({ own: sum(), ordinary: sum() });
  const delta = Object.assign(Object.create({ ordinary: 7 }), { own: 1 });
  expect(fold(channels, [delta])).toEqual({ own: 1, ordinary: 7 });
  for (const lanes of [false, true]) {
    const m = mix<string, Keys>(channels, { lanes });
    m.cue({ patch: patch(0, () => delta, { writes: ['own', 'ordinary'] }) });
    m.sync(0);
    expect(m.probe('a')).toEqual({ own: 1, ordinary: 7 });
  }
});

it('copies the first and later typed-array deltas before clamping', () => {
  const channels = kit<{ x?: Float32Array }>({ x: { ...last<Float32Array>(), bounds: [0, 1] } });
  const first = Float32Array.of(2);
  const next = Float32Array.of(3);
  const pose = fold(channels, [{ x: first }]);
  expect(pose.x).toEqual(Float32Array.of(1));
  expect(first[0]).toBe(2);
  expect(fold(channels, [{ x: first }, { x: next }]).x).toEqual(Float32Array.of(1));
  expect(next[0]).toBe(3);
});

it('clamps typed arrays to representable values on the inside of fractional bounds', () => {
  const channels = kit<{ float?: Float32Array; int?: Int16Array }>({
    float: { ...last<Float32Array>(), bounds: [-0.1, 0.1] },
    int: { ...last<Int16Array>(), bounds: [0.5, 2.5] },
  });
  const pose = fold(channels, [{ float: Float32Array.of(-1, 1), int: Int16Array.of(0, 3) }]);
  expect(pose.float?.[0]).toBeGreaterThanOrEqual(-0.1);
  expect(pose.float?.[0]).toBeCloseTo(-0.1);
  expect(pose.float?.[1]).toBeLessThanOrEqual(0.1);
  expect(pose.float?.[1]).toBeCloseTo(0.1);
  expect(pose.int).toEqual(Int16Array.of(1, 2));
});

it('refuses a mutating fold whose class-instance rest cannot be copied', () => {
  class Value {
    count = 0;
  }
  const rest = new Value();
  const channels = kit<{ x: Value }>({
    x: {
      rest,
      merge: (a) => a,
      lerp: (a) => a,
      scale: (value) => value,
      fold: (a, b) => {
        a.count += b.count;
        return a;
      },
    },
  });
  expect(() => fold(channels, [{ x: Object.assign(new Value(), { count: 1 }) }])).toThrow(
    /give the channel a copy/,
  );
  expect(rest.count).toBe(0);
});

it('preserves a small nonzero factor at full weight, with and without lanes', () => {
  const channels = kit<{ x: number }>({ x: mul() });
  expect(fold(channels, [{ x: 1e-17 }]).x).toBe(1e-17);
  for (const lanes of [false, true]) {
    const m = mix<string, { x: number }>(channels, { lanes });
    m.cue({ patch: patch(0, () => ({ x: 1e-17 }), { writes: ['x'] }) });
    m.sync(0);
    expect(m.probe('a').x).toBe(1e-17);
  }
});

it('refuses fractional bounds with no representable integer value', () => {
  const channels = kit<{ x?: Int16Array }>({
    x: { ...last<Int16Array>(), bounds: [0.25, 0.75] },
  });
  const input = Int16Array.of(0);
  expect(() => fold(channels, [{ x: input }])).toThrow(/no value this typed array can store/);
  expect(input[0]).toBe(0);
});

it.each([false, true])('uses a modified numeric merge in both folds, lanes %s', (lanes) => {
  const channel = sum();
  const channels = kit({ x: channel });
  const m = mix<string, { x: number }>(channels, { lanes });
  channel.merge = Math.max;
  for (const x of [2, 3]) {
    m.cue({ patch: patch(0, () => ({ x }), { writes: ['x'] }) });
  }
  m.sync(0);
  m.probe('a');
  m.sync(10);
  expect(m.probe('a')).toEqual(fold(channels, [{ x: 2 }, { x: 3 }]));
  expect(m.probe('a').x).toBe(3);
});

it('refuses a channel with a rest but no scale in both folds', () => {
  const channels = kit({
    x: { rest: 0, merge: (a: number, b: number) => a + b, lerp: (a, b, u) => a + (b - a) * u },
  });
  expect(() => fold(channels, [{ x: 10 }], [0.25])).toThrow(/x has a rest but no scale/);
  const m = mix<string, { x: number }>(channels);
  expect(() => m.cue({ patch: patch(0, () => ({ x: 10 }), { writes: ['x'] }) })).toThrow(
    /x has a rest but no scale/,
  );
});

it('merges each admitted rest-less vector contribution by axis', () => {
  const channels = kit<{ pair?: [number, number] }>({ pair: vec([sum(), last<number>()]) });
  expect(fold(channels, [{ pair: [2, 10] }, { pair: [3, 20] }])).toEqual({ pair: [5, 20] });
});

it('folds through a canonical merge array without writing into it', () => {
  const zero = [0, 0];
  const channel = last<number[]>();
  channel.merge = (a, b) => (a[0] === 0 && b[0] === 0 ? zero : b);
  const k = kit<{ p?: number[] }>({ p: channel });
  expect(fold(k, [{ p: [0, 0] }, { p: [0, 0] }, { p: [1, 2] }])).toEqual({ p: [1, 2] });
  expect(zero).toEqual([0, 0]);
});

it.each([1, 2])('keeps nested delta arrays independent with %s contribution(s)', (count) => {
  const k = kit<{ points?: number[][] }>({ points: last() });
  const points = [[4, 6]];
  const deltas = Array.from({ length: count }, () => ({ points }));
  const standalone = fold(k, deltas);
  ((standalone.points as number[][])[0] as number[])[0] = -1;
  expect(points).toEqual([[4, 6]]);
  const m = mix<string, { points?: number[][] }>(k, { lanes: false });
  for (const delta of deltas) m.cue({ patch: patch(0, () => delta, { writes: ['points'] }) });
  m.sync(0);
  const pose = m.probe('a');
  ((pose.points as number[][])[0] as number[])[0] = -1;
  expect(points).toEqual([[4, 6]]);
});

it.each([true, false])(
  'omits resting channels entirely on fresh and reused poses, lanes %s',
  (lanes) => {
    const k = kit<{ x?: number }>({ x: { ...last<number>(), bounds: [0, 1] } });
    const m = mix<string, { x?: number }>(k, { lanes });
    m.sync(0);
    expect(Object.hasOwn(m.probe('a'), 'x')).toBe(false);
    const h = m.cue({ patch: patch(0, () => ({ x: 2 }), { writes: ['x'] }) });
    const out = { x: undefined };
    const pose = m.probe('a', out);
    expect(pose).toEqual({ x: 1 });
    h.fade({ over: 0 });
    m.sync(20);
    m.probe('a', out);
    expect(Object.hasOwn(out, 'x')).toBe(false);
  },
);

it('requires a copy for a mutable callable rest', () => {
  const rest = Object.assign(() => {}, { gain: 0 });
  const c = {
    rest,
    merge: () => rest,
    scale: () => rest,
    fold: (into: typeof rest) => into,
    lerp: () => rest,
  };
  expect(() => fold(kit({ c }), [])).toThrow(/give the channel a copy/);
});

it('rejects a folded ink pose on replacement ink', () => {
  const folded = fold(kit({ c: ink() }), [{ c: oklab(0x808080) }]);
  expect(() => fold(kit({ c: ink(last()) }), [folded])).toThrow(/four-number color/);
});

it('ignores an inherited value in a reused rest-less output', () => {
  class Output {
    get pair(): [number, number] {
      return [10, 20];
    }
  }
  type Pose = { pair?: [number, number] };
  const channels = kit<Pose>({ pair: vec([sum(), last<number>()]) });
  const m = mix<string, Pose>(channels, { lanes: false });
  class Absent {
    get pair(): [number, number] | undefined {
      return undefined;
    }
  }
  const outputs = [new Output(), new Absent(), Object.create({ pair: [10, 20] }) as Pose];
  for (const out of outputs) expect(m.probe('a', out).pair).toBeUndefined();
  m.cue({ patch: patch(0, () => ({ pair: [2, 30] }), { writes: ['pair'] }) });
  m.sync(0);
  for (const out of outputs) expect(m.probe('a', out).pair).toEqual([2, 30]);
});

it.each([true, false])('replaces an inherited getter that gives undefined, lanes %s', (lanes) => {
  class Output {
    get aim(): number | undefined {
      return undefined;
    }
  }
  const m = mix<string, { aim?: number }>(kit<{ aim?: number }>({ aim: last<number>() }), {
    lanes,
  });
  m.cue({ patch: keys(100, [{ at: 0, delta: { aim: 3 } }]), loop: true });
  m.sync(0);
  const out = new Output();
  for (let i = 0; i < 2; i++) expect(m.probe('a', out).aim).toBe(3);
});

it('preserves named array fields on a selected merge result', () => {
  const [rest, delta] = [
    Object.assign([0, 1], { unit: 'px' }),
    Object.assign([2, 3], { unit: '%' }),
  ] as const;
  const channels = kit({
    value: {
      rest,
      copy: (v) => Object.assign([...v], { unit: v.unit }),
      merge: (_a, b) => b,
      lerp: (_a, b) => b,
      scale: (b) => b,
    },
  });
  const m = mix<string, { value: typeof delta }>(channels);
  m.cue({ patch: patch(0, () => ({ value: delta }), { writes: ['value'] }) });
  m.sync(0);
  for (const value of [m.probe('a').value, fold(channels, [{ value: delta }]).value]) {
    expect(value.unit).toBe('%');
    expect(value).not.toBe(delta);
  }
});

it('clamps signed and unsigned bigint arrays within storable bounds', () => {
  type Pose = { x?: BigInt64Array; y?: BigUint64Array };
  const channels = kit<Pose>({
    x: { ...last<BigInt64Array>(), bounds: [-2.5, 10.5] },
    y: { ...last<BigUint64Array>(), bounds: [0.25, Infinity] },
  });
  const input = { x: BigInt64Array.of(-10n, 12n, 4n), y: BigUint64Array.of(0n, (1n << 63n) + 1n) };
  const expected = {
    x: BigInt64Array.of(-2n, 10n, 4n),
    y: BigUint64Array.of(1n, (1n << 63n) + 1n),
  };
  expect(fold(channels, [input])).toEqual(expected);
  const m = mix<string, Pose>(channels);
  m.cue({ patch: patch(0, () => input, { writes: ['x', 'y'] }) });
  m.sync(0);
  expect(m.probe('a')).toEqual(expected);
  expect(input.x[0]).toBe(-10n);
  expect(input.y[0]).toBe(0n);
  const unfit = kit<{ x?: BigInt64Array }>({
    x: { ...last<BigInt64Array>(), bounds: [0.25, 0.75] },
  });
  expect(() => fold(unfit, [{ x: BigInt64Array.of(0n) }])).toThrow(
    /no value this typed array can store/,
  );
});

it.each(['standalone', 'mixed'])(
  'holds bigints outside a typed array to bigint bounds, %s',
  (way) => {
    type Pose = { one: bigint; many?: (bigint | number)[] };
    const held = (bounds: readonly [number, number], one: bigint, many: (bigint | number)[]) => {
      const channels = kit<Pose>({
        one: {
          rest: 0n,
          bounds,
          merge: (_a: bigint, b: bigint) => b,
          scale: (v: bigint) => v,
          lerp: (a: bigint) => a,
        },
        many: { ...last<(bigint | number)[]>(), bounds },
      });
      if (way === 'standalone') return fold(channels, [{ one, many }]);
      const m = mix<string, Pose>(channels);
      m.cue({ patch: patch(0, () => ({ one, many }), { writes: ['one', 'many'] }) });
      m.sync(0);
      return m.probe('a');
    };
    expect(held([-2.5, 10.5], 12n, [-12n, 12n, 4n, 12])).toEqual({
      one: 10n,
      many: [-2n, 10n, 4n, 10.5],
    });
    const vast = 1n << 80n;
    expect(held([0, Infinity], vast, [vast, -vast])).toEqual({ one: vast, many: [vast, 0n] });
    expect(held([-Infinity, 0], -vast, [vast])).toEqual({ one: -vast, many: [0n] });
    for (const bounds of [
      [Infinity, Infinity],
      [-Infinity, -Infinity],
      [0.25, 0.75],
    ] as const) {
      expect(() => held(bounds, 1n, [])).toThrow(/contain no bigint/);
      expect(() =>
        fold(kit<{ x?: BigInt64Array }>({ x: { ...last<BigInt64Array>(), bounds } }), [
          { x: BigInt64Array.of(1n) },
        ]),
      ).toThrow(/no value this typed array can store/);
    }
  },
);

it('finds a bounded bigint rest at rest', () => {
  const m = mix<null, { n: bigint }>(
    kit<{ n: bigint }>({
      n: { rest: 0n, bounds: [2, 10], merge: (_a, b) => b, scale: (v) => v, lerp: (a) => a },
    }),
  );
  m.sync(0);
  expect(m.probe(null)).toEqual({ n: 2n });
  expect(m.atRest(null)).toBe(true);
});

it('keeps a replacement object’s nested arrays independent of both input deltas', () => {
  const channels = kit<{ route?: { points: number[] } }>({ route: last() });
  const first = { route: { points: [1, 2] } };
  const lastDelta = { route: { points: [3, 4] } };
  const single = fold(channels, [first]);
  (single.route?.points as number[])[0] = 10;
  const combined = fold(channels, [first, lastDelta]);
  (combined.route?.points as number[])[0] = 20;
  expect(first.route.points).toEqual([1, 2]);
  expect(lastDelta.route.points).toEqual([3, 4]);
});

it('allows last only where its field can be absent', () => {
  // @ts-expect-error: a replacement can omit its value.
  kit<{ title: string }>({ title: last<string>() });
  const optional = kit<{ title?: string }>({ title: last<string>() });
  expect(fold(optional, [{ title: 'ready' }], [0])).toEqual({});
});

it.each([true, false])('writes and omits inherited output fields, lanes %s', (lanes) => {
  class Output {
    get x(): number {
      return 7;
    }
    get label(): string | undefined {
      return 'idle';
    }
  }
  const m = mix<string, { x: number; label?: string }>({ x: sum(), label: last() }, { lanes });
  const out = new Output();
  m.sync(0);
  expect({ ...m.probe('a', out) }).toEqual({ x: 0 });
  expect(out.label).toBeUndefined();
  const h = m.cue({ patch: keys(100, [{ at: 0, delta: { x: 2, label: 'live' } }]) });
  m.sync(10);
  expect({ ...m.probe('a', out) }).toEqual({ x: 2, label: 'live' });
  h.fade({ over: 0 });
  m.sync(20);
  expect({ ...m.probe('a', out) }).toEqual({ x: 0 });
  expect(out.label).toBeUndefined();
});

it.each([false, true])('refreshes lanes after live arithmetic changes, packed %s', (packed) => {
  const channel = sum();
  const merge = channel.merge;
  const play = <V>(channels: Kit<{ x: V }>, inputs: V[], summed: V, merged: V) => {
    const m = mix<string, { x: V }>(channels, { lanes: true }) as Mixer<string, { x: V }>;
    for (const x of inputs) m.cue({ patch: keys(100, [{ at: 0, delta: { x } }]) });
    for (const t of [0, 10, 20]) {
      m.sync(t);
      expect(m.probe('a').x).toEqual(summed);
      m.probe('b');
    }
    channel.merge = Math.max;
    expect(m.probe('a').x).toEqual(merged);
    expect(m.lanes?.laned).toHaveLength(0);
    channel.merge = merge;
    expect(m.probe('a').x).toEqual(summed);
    expect(m.lanes?.laned).toHaveLength(1);
  };
  if (packed)
    play<[number, number]>(
      kit({ x: vec([channel, sum()]) }),
      [
        [2, 2],
        [3, 3],
      ],
      [5, 5],
      [3, 5],
    );
  else play(kit({ x: channel }), [2, 3], 5, 3);
});

it('follows the arithmetic of a channel first written after the lanes were qualified', () => {
  const x = sum();
  const y = sum();
  const { merge } = y;
  const m = mix<string, { x: number; y: number }>(kit({ x, y }), { lanes: true }) as Mixer<
    string,
    { x: number; y: number }
  >;
  const cue = (delta: { x?: number; y?: number }) =>
    m.cue({ patch: keys(1000, [{ at: 0, delta }]) });
  cue({ x: 2 });
  cue({ x: 3 });
  m.sync(0);
  m.probe('a');
  m.sync(10);
  expect(m.probe('a').x).toBe(5);
  // Changed while no voice writes it, then written by voices that join the standing lanes.
  y.merge = Math.max;
  expect(m.probe('a')).toMatchObject({ x: 5, y: 0 });
  cue({ y: 2 });
  cue({ y: 3 });
  m.sync(20);
  expect(m.probe('a')).toMatchObject({ x: 5, y: 3 });
  // Put back, then changed again, each within one frame.
  y.merge = merge;
  expect(m.probe('a')).toMatchObject({ x: 5, y: 5 });
  expect(m.lanes?.laned).toHaveLength(2);
  y.merge = Math.max;
  expect(m.probe('a')).toMatchObject({ x: 5, y: 3 });
  x.merge = Math.max;
  expect(m.probe('a')).toMatchObject({ x: 3, y: 3 });
});

it('follows the arithmetic of a channel whose first voice joins lanes already filled', () => {
  const y = sum();
  const m = mix<string, { x: number; y: number }>(kit({ x: sum(), y }), { lanes: true }) as Mixer<
    string,
    { x: number; y: number }
  >;
  const cue = (delta: { x?: number; y?: number }) =>
    m.cue({ patch: keys(1000, [{ at: 0, delta }]) });
  cue({ x: 1 });
  m.sync(0);
  m.probe('a');
  m.sync(10);
  m.probe('a');
  cue({ y: 2 });
  cue({ y: 3 });
  for (const t of [20, 30]) {
    m.sync(t);
    expect(m.probe('a')).toMatchObject({ x: 1, y: 5 });
  }
  y.merge = Math.max;
  expect(m.probe('a')).toMatchObject({ x: 1, y: 3 });
});
