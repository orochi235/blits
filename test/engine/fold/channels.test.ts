import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  foldAxes,
  foldNumber,
  kit,
  last,
  max,
  mul,
  numericOf,
  sum,
  vec,
} from '../../../src/engine/fold/channels.js';
import { mean } from '../../../src/engine/fold/mean.js';
import { fold } from '../../../src/engine/fold/stack.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import type { Channel } from '../../../src/types.js';
import { mixHex } from '../../../src/values/color/color.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

/**
 * A deterministic sampler stands in for a property-testing dependency: the package ships zero
 * runtime deps and this is enough coverage to catch a law that only holds at the origin.
 */
function* numbers(): Generator<number> {
  let seed = 0x2f6e2b1;
  for (let i = 0; i < 200; i++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    yield ((seed / 0x7fffffff) * 8 - 4) as number;
  }
}

const weights = [0, 0.25, 1 / 3, 0.5, 0.75, 1];

const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 9);
const closeAll = (a: readonly number[], b: readonly number[]) => {
  expect(a).toHaveLength(b.length);
  a.forEach((v, i) => {
    close(v, b[i] as number);
  });
};

describe('channel laws', () => {
  const scalars: [string, Channel<number>][] = [
    ['sum', sum()],
    ['mul', mul()],
    ['max', max()],
  ];

  for (const [name, channel] of scalars) {
    it(`${name}: join(v, rest) = v, scale(v, 1) = v, scale(v, 0) = rest`, () => {
      const rest = channel.rest as number;
      const scale = channel.scale as (v: number, w: number) => number;
      // `max` is an identity at 0 only on the values it is for: `dark` and `aperture` are 0..1.
      for (const raw of numbers()) {
        const v = name === 'max' ? Math.abs(raw) : raw;
        close(channel.merge(v, rest), v);
        close(channel.merge(rest, v), v);
        close(scale(v, 1), v);
        close(scale(v, 0), rest);
      }
    });

    it(`${name}: lerp(a, b, 0) = a and lerp(a, b, 1) = b`, () => {
      const it2 = numbers();
      for (const a of numbers()) {
        const b = it2.next().value ?? 0;
        close(channel.lerp(a, b, 0), a);
        close(channel.lerp(a, b, 1), b);
      }
    });

    it(`${name}: scale is monotonic in w between rest and v`, () => {
      const rest = channel.rest as number;
      const scale = channel.scale as (v: number, w: number) => number;
      for (const v of numbers()) {
        for (const w of weights) {
          const got = scale(v, w);
          const lo = Math.min(rest, v);
          const hi = Math.max(rest, v);
          expect(got).toBeGreaterThanOrEqual(lo - 1e-9);
          expect(got).toBeLessThanOrEqual(hi + 1e-9);
        }
      }
    });
  }

  it('last: b wins, and it has no rest to fade toward', () => {
    const channel = last<string>();
    expect(channel.rest).toBeUndefined();
    expect(channel.scale).toBeUndefined();
    expect(channel.merge('a', 'b')).toBe('b');
    expect(channel.lerp('a', 'b', 0)).toBe('a');
    expect(channel.lerp('a', 'b', 1)).toBe('b');
  });

  it('vec: the laws hold down every axis', () => {
    const channel: Channel<number[]> = vec(3, sum());
    const rest = channel.rest as number[];
    const scale = channel.scale as (v: number[], w: number) => number[];
    expect(rest).toEqual([0, 0, 0]);
    const v = [1, -2, 3.5];
    closeAll(channel.merge(v, rest), v);
    closeAll(scale(v, 1), v);
    closeAll(scale(v, 0), rest);
    closeAll(channel.lerp(v, rest, 0.5), [0.5, -1, 1.75]);
  });

  it('fold into an accumulator is merge of scale, on every channel that has one', () => {
    const channels: [string, Channel<number[]>][] = [
      ['vec sum', vec(3, sum())],
      ['vec mul', vec(3, mul())],
      ['vec max', vec(3, max())],
    ];
    const r = numbers();
    const next = () => r.next().value as number;
    for (const [, channel] of channels) {
      expect(channel.fold).toBeDefined();
      for (const w of weights) {
        const a = [next(), next(), next()];
        const v = [next(), next()];
        const want = channel.merge(a, channel.scale?.(v, w) as number[]);
        const into = [...a];
        expect(channel.fold?.(into, v, w)).toBe(into);
        closeAll(into, want);
      }
    }
    expect(vec(3, last<number>()).fold).toBeUndefined();
  });

  it('vec: rest is copied, not shared, so a fold cannot write into it', () => {
    const channel = vec(2, sum());
    const first = channel.rest as number[];
    expect(channel.merge([1, 1], [2, 2])).toEqual([3, 3]);
    expect(first).toEqual([0, 0]);
  });

  it('vec: a missing axis reads as the channel rest, not zero', () => {
    const channel: Channel<number[]> = vec(3, mul());
    expect(channel.merge([2, 2], [1, 1, 1])).toEqual([2, 2, 1]);
    expect(channel.lerp([2, 2], [1, 1, 1], 0.5)).toEqual([1.5, 1.5, 1]);
    expect(channel.scale?.([2, 2], 1)).toEqual([2, 2, 1]);
  });

  it('mixHex: lerps in OKLCH and ends where it was told to', () => {
    expect(mixHex(0x000000, 0xffffff, 0)).toBe(0x000000);
    expect(mixHex(0x000000, 0xffffff, 1)).toBe(0xffffff);
    expect(mixHex(0x000000, 0xffffff, 0.5)).toBe(0x636363);
    expect(mixHex(0xff0000, 0x0000ff, 0.5)).toBe(0xba00c2);
  });

  it('mixHex: a gray end takes the other end’s hue rather than swinging through one of its own', () => {
    expect(mixHex(0x808080, 0xff0000, 0.5)).toBe(0xc66356);
    expect(mixHex(0xff0000, 0x808080, 0.5)).toBe(0xc66356);
  });

  it('hex: hue goes the short way round', () => {
    // red to green passes through orange, not through blue
    expect(mixHex(0xff0000, 0x00ff00, 0.5)).toBe(0xf99500);
  });
});

describe('bounds', () => {
  interface Look {
    opacity: number;
    lift: number;
    at: number[];
  }
  const LOOK = kit<Look>({
    opacity: mul({ bounds: [0, 1] }),
    lift: sum({ bounds: [0, 1] }),
    at: vec(2, sum({ bounds: [-10, 10] })),
  });
  const s = { id: 'a' };

  it('clamps stacked voices into the range, axis by axis for a vector', () => {
    const m = mix<{ id: string }, Look>(LOOK);
    const p = patch<{ id: string }, Look>(0, () => ({ lift: 0.7, at: [8, -3] }), {
      writes: ['lift', 'at'],
    });
    m.cue({ patch: p });
    m.cue({ patch: p });
    m.sync(0);
    expect(m.probe(s)).toMatchObject({ lift: 1, at: [10, -6] });
  });

  it('stops a retarget that carries speed flat at the bound', () => {
    // Rising at 1/300 a ms, retargeted at 0.9 toward 0.95: carried, it would pass 1.
    const peak = (k: typeof LOOK) => {
      const m = mix<{ id: string }, Look>(k);
      const rising = m.cue({
        patch: patch<{ id: string }, Look>(300, (phase) => ({ lift: phase }), { writes: ['lift'] }),
      });
      m.sync(0);
      m.probe(s);
      m.sync(270);
      m.probe(s);
      rising.weight = 0;
      m.cue({
        patch: keys<{ id: string }, Look>(400, [{ at: 1, delta: { lift: 0.95 } }]),
        from: 'current',
        loop: false,
      });
      let top = 0;
      for (let t = 280; t <= 670; t += 10) {
        m.sync(t);
        top = Math.max(top, m.probe(s).lift);
      }
      return top;
    };
    expect(peak(kit<Look>({ opacity: mul(), lift: sum(), at: vec(2, sum()) }))).toBeGreaterThan(1);
    expect(peak(LOOK)).toBe(1);
  });

  it('are part of the kind, so a patch written for one range is refused by another', () => {
    expect(mul({ bounds: [0, 1] }).kind).toBe('mul[0, 1]');
    expect(vec(2, sum({ bounds: [-10, 10] })).kind).toBe('vec(2, sum[-10, 10])');
    const p = patch<{ id: string }, Look>(0, () => ({ opacity: 0.5 }), { kit: { opacity: mul() } });
    expect(() => mix<{ id: string }, Look>(LOOK).cue({ patch: p })).toThrow(/mul\[0, 1\].*mul/);
  });
});

describe('numericOf and foldNumber', () => {
  it('registers the stock numeric channels, and only the objects they return', () => {
    expect(numericOf(sum())).toEqual({ op: 'sum', axes: 1 });
    expect(numericOf(mul({ bounds: [0, 1] }))).toEqual({ op: 'mul', axes: 1 });
    expect(numericOf(max())).toEqual({ op: 'max', axes: 1 });
    expect(numericOf(vec(3, sum()))).toEqual({ op: 'sum', axes: 3 });
    expect(numericOf(last<number>({ lerp: mixHex }))).toBeUndefined();
    expect(numericOf({ ...sum() })).toBeUndefined();
  });

  it('folds exactly as the channel merges a scaled value', () => {
    for (const [make, op] of [
      [sum, 'sum'],
      [mul, 'mul'],
      [max, 'max'],
    ] as const) {
      const c = make();
      for (const [acc, v, w] of [
        [0, 0.1, 1],
        [1, 0.1, 1],
        [0.3, -0.25, 0.7],
        [2, -0, 0.5],
        [-0, -0, 0],
        [0, 0, 0.3],
        [-1.5, 2.5, 0],
        [0.2, -3, 1],
      ] as const) {
        const want = c.merge(acc, (c.scale as (v: number, w: number) => number)(v, w));
        expect(Object.is(foldNumber(op, acc, v, w), want)).toBe(true);
      }
    }
  });

  it('folds each axis in foldAxes as foldNumber does, between the offsets it is given', () => {
    const from = Float64Array.of(9, 0.1, -0.25, -0, 2.5, 9);
    for (const op of ['sum', 'mul', 'max', 'last'] as const) {
      const into = Float64Array.of(7, 0, 0.3, -0, -1.5, 7);
      const want = [...into];
      for (let a = 0; a < 4; a++)
        want[1 + a] = foldNumber(op, into[1 + a] as number, from[1 + a] as number, 0.7);
      foldAxes(op, into, 1, from, 1, 4, 0.7);
      [...into].forEach((v, i) => {
        expect(Object.is(v, want[i]), `${op} axis ${i}`).toBe(true);
      });
    }
  });
});

it('keeps both numeric interpolation endpoints exactly', () => {
  const { lerp } = sum();
  expect(lerp(1e16, 1, 1)).toBe(1);
  expect(lerp(-0, 5, 0)).toBe(-0);
});

it('interpolates across finite stops even when their difference overflows', () => {
  expect(sum().lerp(-1e308, 1e308, 0.5)).toBe(0);
});

it('types vectors of union lengths with a tuple for each possible length', () => {
  const length = 3 as 2 | 3;
  const channel = vec(length, sum());
  expectTypeOf(channel.rest).toEqualTypeOf<
    [number, number] | [number, number, number] | undefined
  >();
  expect(channel.rest).toEqual([0, 0, 0]);
});

it('copies numeric bounds at construction', () => {
  const bounds: [number, number] = [0, 1];
  const channel = sum({ bounds });
  bounds[1] = 2;
  expect(channel.bounds).toEqual([0, 1]);
  expect(channel.kind).toBe('sum[0, 1]');
});

it('discovers non-enumerable own kit channels and their implicit writes', () => {
  const k = { x: sum(), opacity: mul() };
  Object.defineProperty(k, 'opacity', { enumerable: false });
  const m = mix(kit(k));
  expect(m.pose()).toEqual({ x: 0, opacity: 1 });
  expect(patch(0, () => ({ opacity: 0.5 }), { kit: k }).writes).toEqual(['x', 'opacity']);
});

it('uses a changed vector interpolation for interior keys', () => {
  type P = { p: [number, number] };
  const channel = vec(2, sum());
  const lerp = channel.lerp;
  channel.lerp = (a, b, u) => lerp(a, b, u * u);
  const m = mix<null, P>(kit({ p: channel }), { lanes: false });
  m.cue({
    patch: keys(100, [
      { at: 0, delta: { p: [0, 0] } },
      { at: 1, delta: { p: [8, 8] } },
    ]),
  });
  m.sync(0);
  m.sync(50);
  expect(m.probe(null).p).toEqual([2, 2]);
});

it('copies a customized vector rest for each fold of a reused output', () => {
  type P = { p: [number, number] };
  const channel = vec(2, sum());
  const scratch = new WeakMap<P['p'], number>();
  channel.copy = (v) => {
    const out = [...v] as P['p'];
    scratch.set(out, 0);
    return out;
  };
  channel.fold = (out, value) => {
    const prior = scratch.get(out) as number;
    scratch.set(out, prior + 1);
    out[0] = value[0] + prior;
    return out;
  };
  const m = mix<null, P>(kit({ p: channel }), { lanes: false });
  m.cue({ patch: patch(0, () => ({ p: [3, 4] }), { writes: ['p'] }) });
  const out = m.pose();
  m.sync(0);
  expect(m.probe(null, out).p[0]).toBe(3);
  m.sync(20);
  expect(m.probe(null, out).p[0]).toBe(3);
});

it.each([true, false])(
  'uses an axis’s replacement merge after a vector is constructed, lanes %s',
  (lanes) => {
    type P = { p: [number, number] };
    const axis = sum();
    const channel = vec(2, axis);
    axis.merge = Math.max;
    const m = mix<null, P>(kit({ p: channel }), { lanes });
    for (const p of [
      [2, 3],
      [4, 1],
    ] as [number, number][])
      m.cue({ patch: keys(0, [{ at: 0, delta: { p } }]) });
    for (const time of [0, 10, 20, 30]) {
      m.sync(time);
      expect(m.probe(null).p).toEqual([4, 3]);
    }
  },
);

it('allows nullable replacement values and refuses a fold hook without a rest', () => {
  const channel = last<number | null>();
  const K = kit<{ x?: number | null }>({ x: channel });
  const p = patch<string, { x?: number | null }>(0, () => ({ x: null }), { writes: ['x'] });
  const m = mix<string, { x?: number | null }>(K);
  m.cue({ patch: p });
  m.sync(0);
  expect(m.probe('a').x).toBeNull();
  const invalid = kit<{ x?: number | null }>({ x: { ...channel, fold: (_a, b) => b } });
  expect(() => mix<string, { x?: number | null }>(invalid).cue({ patch: p })).toThrow(
    /needs a rest to fold into/,
  );
});

it('keeps a mean interpolation array belonging to its own fold', () => {
  const scratch: [number, number] = [0, 0];
  const channel = mean<[number, number]>({
    lerp(a, b, u) {
      expect(a).not.toBe(scratch);
      scratch[0] = a[0] + (b[0] - a[0]) * u;
      scratch[1] = a[1] + (b[1] - a[1]) * u;
      return scratch;
    },
  });
  const k = kit<{ v?: [number, number] }>({ v: channel });
  const first = fold(k, [{ v: [0, 2] }, { v: [4, 6] }, { v: [8, 10] }]);
  expect(fold(k, [{ v: [10, 12] }, { v: [14, 16] }]).v).toEqual([12, 14]);
  expect(first.v).toEqual([4, 6]);
});

it.each([false, true])('uses the current mean merge and interpolation (roles %s)', (roles) => {
  const channel = mean();
  const original = channel.lerp;
  channel.lerp = (a, b, u) => original(a, b, u);
  type P = { x?: number };
  const k = kit<P>({ x: channel });
  const values = [{ x: 0 }, { x: 8 }];
  const m = mix<number, P>(k, { lanes: false });
  m.sync(0);
  for (const [index, delta] of values.entries())
    m.cue({
      patch: patch<number, P>(100, () => delta, { writes: ['x'] }),
      weight: 0.5,
      ...(roles ? { role: String(index) } : {}),
    });
  expect(m.probe(0).x).toBe(4);
  expect(fold(k, values).x).toBe(4);
  expect(fold(kit<P>({ x: { ...channel } }), values).x).toBe(4);
  const v = vec(1, channel);
  const vk = kit<{ x?: [number] }>({ x: v });
  expect(fold(vk, [{ x: [0] }, { x: [8] }]).x).toEqual([4]);
  channel.merge = Math.max;
  expect(m.probe(0).x).toBe(8);
  expect(fold(k, values).x).toBe(8);
  expect(fold(vk, [{ x: [0] }, { x: [8] }]).x).toEqual([8]);
});

it('folds a bounded maximum toward its negative lower bound', () => {
  const channels = kit<{ db: number; stereo: [number, number] }>({
    db: max({ bounds: [-60, 0] }),
    stereo: vec(2, max({ bounds: [-60, 0] })),
  });
  for (const lanes of [true, false]) {
    const m = mix<null, { db: number; stereo: [number, number] }>(channels, { lanes });
    expect(m.pose()).toEqual({ db: -60, stereo: [-60, -60] });
    m.cue({ patch: keys(100, [{ at: 0, delta: { db: -24, stereo: [-24, -18] } }]) });
    m.cue({ patch: keys(100, [{ at: 0, delta: { db: -12, stereo: [-12, -6] } }]), weight: 0.5 });
    m.sync(0);
    expect(m.probe(null)).toEqual({ db: -24, stereo: [-24, -18] });
  }
});
