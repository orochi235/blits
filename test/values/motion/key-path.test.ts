import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum, vec } from '../../../src/engine/fold/channels.js';
import type { Mixer } from '../../../src/engine/mix/mixer.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { keysPack } from '../../../src/gpu/runners/keys-pack.js';
import type { KeysOptions } from '../../../src/index.js';
import { angle, quat } from '../../../src/values/geometry/rotation.js';
import { evalKeys, keys, patch } from '../../../src/values/motion/patch.js';

type Pose = { p: number[] };

/** A quarter circle of radius 100 as one cubic, by the usual 0.5523 handle length. */
const H = 100 * 0.5522847498;
const quarter = [
  { at: 0, delta: { p: [100, 0] }, handles: { p: { out: [0, H] } } },
  { at: 1, delta: { p: [0, 100] }, handles: { p: { in: [H, 0] } } },
];

const at = (u: number, opts = {}) => evalKeys<Pose>(quarter, ['p'], u, 1000, opts).p as number[];
const radius = (v: number[]) => Math.hypot(v[0] as number, v[1] as number);

describe('keys traveling a path', () => {
  it('follows a cubic through its handles rather than the straight line', () => {
    const mid = at(0.5);
    // The straight line's midpoint is (50, 50), radius 70.7; the arc's stays near 100.
    expect(radius(mid)).toBeCloseTo(100, 1);
    expect(mid[0]).toBeCloseTo(mid[1] as number, 9);
    expect(at(0)).toEqual([100, 0]);
    expect(at(1)).toEqual([0, 100]);
  });

  it.each(['stop', 'path'] as const)(
    'extends paced curves along their endpoint tangents under %s pacing',
    (pace) => {
      const line = [
        { at: 0, delta: { p: [0, 0] }, handles: { p: { out: [30, 0] } } },
        { at: 1, delta: { p: [100, 0] }, handles: { p: { in: [-30, 0] } } },
      ];
      const opts = { pace, ease: { linear: [0, -0.2, 1.2, 1] } };
      expect(evalKeys<Pose>(line, ['p'], 1 / 3, 1000, opts).p).toEqual([-20, 0]);
      expect(evalKeys<Pose>(line, ['p'], 2 / 3, 1000, opts).p).toEqual([120, 0]);
    },
  );

  it('runs straight where a segment has no handles', () => {
    const line = evalKeys<Pose>(
      [
        { at: 0, delta: { p: [0, 0] } },
        { at: 0.5, delta: { p: [10, 0] }, handles: { p: { out: [0, 5] } } },
        { at: 1, delta: { p: [10, 10] } },
      ],
      ['p'],
      0.25,
      1000,
      {},
    ).p;
    expect(line).toEqual([5, 0]);
  });

  it("under 'stop' pace covers equal distance in equal time along a curve", () => {
    // Handles of unequal length make the curve's own parameter run fast at one end.
    const lopsided = [
      { at: 0, delta: { p: [0, 0] }, handles: { p: { out: [90, 0] } } },
      { at: 1, delta: { p: [100, 0] }, handles: { p: { in: [-1, 0] } } },
    ];
    const read = (u: number, pace?: 'stop') =>
      (evalKeys<Pose>(lopsided, ['p'], u, 1000, { pace }).p as number[])[0] as number;
    expect(Math.abs(read(0.25) - 25)).toBeGreaterThan(5);
    for (const u of [0.1, 0.25, 0.5, 0.75, 0.9]) expect(read(u, 'stop')).toBeCloseTo(100 * u, 1);
  });

  it("under 'path' pace ignores the inner stops' phases and keeps one speed", () => {
    const stops = [
      { at: 0, delta: { p: [0, 0] } },
      { at: 0.1, delta: { p: [30, 0] } },
      { at: 1, delta: { p: [30, 10] } },
    ];
    const read = (u: number) => evalKeys<Pose>(stops, ['p'], u, 1000, { pace: 'path' }).p;
    // 40 units in all: a quarter of the time covers 10 of them, three quarters 30.
    expect(read(0.25)).toEqual([10, 0]);
    expect(read(0.75)).toEqual([30, 0]);
    expect(read(0.875)).toEqual([30, 5]);
  });

  it('plays the same through a mix, off lanes and off the GPU', () => {
    const p = keys<object, Pose>(1000, quarter);
    expect(keysPack(p, new Map())).toEqual({ why: 'p travels a path' });
    const m = mix<object, Pose>(kit({ p: vec([sum(), sum()]) }), { lanes: true }) as Mixer<
      object,
      Pose
    >;
    m.sync(0);
    m.cue({ patch: p });
    m.sync(500);
    const pose = m.probe({});
    expect(pose.p?.[0]).toBeCloseTo(at(0.5)[0] as number, 9);
    expect(m.cued.find((v) => v.state === 'live')?.offLane).toBe('path');
  });

  it('carries its handles and pace onto a copy of the patch', () => {
    const p = keys<object, Pose>(1000, quarter, { pace: 'stop' });
    expect(p.pace).toBe('stop');
    expect(p.keys?.[0]?.handles).toEqual({ p: { out: [0, H] } });
    const copy = { ...p, duration: 2000 };
    expect(copy.at(0.5, {}, {} as never).p).toEqual(p.at(0.5, {}, {} as never).p);
  });
});

describe('the ends of a paced path', () => {
  it('are the stops as authored, whatever the easing gives there', () => {
    const stops = [
      { at: 0.2, delta: { p: [0, 0] } },
      { at: 0.5, delta: { p: [90, 0] } },
      { at: 0.8, delta: { p: [100, 0] } },
    ];
    const opts = { pace: 'path', ease: { linear: [0.2, 0.8] } } as const;
    const read = (u: number) => evalKeys<Pose>(stops, ['p'], u, 1000, opts).p;
    expect([0, 0.2, 0.8, 1].map(read)).toEqual([
      [0, 0],
      [0, 0],
      [100, 0],
      [100, 0],
    ]);
    expect(read(0.5)).toEqual([50, 0]);
  });
});

describe("a path left from: 'current'", () => {
  type P = { p: number[]; r: number };
  const K = () => kit<P>({ p: vec([sum(), sum()]), r: sum() });
  const s = {};
  type Stops = Parameters<typeof keys<object, P>>[1];
  /** A mix whose subject stands at `at` moving `vx`, `vy` units a ms, then leaves it by `stops` at 100. */
  const leave = (
    stops: Stops,
    opts: KeysOptions<P>,
    at: [number, number],
    [vx, vy] = [0, 0],
    loop: false | number = false,
  ) => {
    const m = mix<object, P>(K(), { history: { ms: 10_000, tape } });
    const mover = m.cue({
      patch: patch<object, P>(
        1e6,
        (u) => ({ p: [at[0] + vx * (u * 1e6 - 100), at[1] + vy * (u * 1e6 - 100)] }),
        { writes: ['p'] },
      ),
      start: 0,
    });
    for (const t of [84, 100]) {
      m.sync(t);
      m.probe(s);
    }
    mover.fade({ over: 0 });
    m.cue({ patch: keys<object, P>(1000, stops, opts), from: 'current', loop, freeze: 'after' });
    const read = (t: number) => {
      m.sync(100 + t);
      return m.probe(s);
    };
    read(0);
    return { m, read };
  };
  const late: Stops = [
    { at: 0, delta: { p: [0, 0] } },
    { at: 0.9, delta: { p: [10, 0] } },
    { at: 1, delta: { p: [10, 10] } },
  ];
  const face = { channel: 'r', along: 'p' } as const;

  it('keeps one speed from the base to the last stop, and faces the way it goes', () => {
    const { read } = leave(late, { pace: 'path', face }, [0, 0]);
    // 20 units in all, so the corner comes halfway whatever the stop's phase.
    expect(read(400)).toEqual({ p: [8, 0], r: 0 });
    expect(read(600).p).toEqual([10, 2]);
    expect(read(600).r).toBeCloseTo(90, 9);
    expect(read(1000).p).toEqual([10, 10]);
    const far = leave(late, { pace: 'path', face }, [-20, 0]).read;
    expect(far(500).p[0]).toBeCloseTo(0, 9);
    expect(far(800).p[1]).toBeCloseTo(2, 9);
  });

  it('faces as its stops have it until it reaches the first, wherever it left from', () => {
    const { read } = leave(late, { face }, [0, 90]);
    expect(read(450)).toEqual({ p: [5, 45], r: 0 });
    expect(read(950).r).toBeCloseTo(90, 9);
  });

  it('arrives by the first stop’s own handle, one stop alone too', () => {
    const arrives = { at: 1, delta: { p: [10, 0] }, handles: { p: { in: [0, 10] } } };
    const authored = [{ at: 0, delta: { p: [0, 0] } }, arrives];
    const want = (u: number) => evalKeys<P>(authored, ['p'], u, 1000, {}).p as number[];
    expect(want(0.5)[1]).toBeGreaterThan(3);
    for (const stops of [authored, [arrives]]) {
      const { read } = leave(stops, {}, [0, 0]);
      for (const u of [0, 0.25, 0.5, 0.75, 1]) expect(read(u * 1000).p).toEqual(want(u));
    }
    expect(keysPack(keys<object, P>(1000, [arrives]), new Map())).toEqual({
      why: 'p travels a path',
    });
  });

  const curve: Stops = [
    { at: 0.5, delta: { p: [100, 0] }, handles: { p: { in: [0, 80], out: [0, -80] } } },
    { at: 1, delta: { p: [200, 0] } },
  ];
  it.each([undefined, 'stop', 'path'] as const)(
    'leaves at the speed the subject had under pace %s, and reads the same sought back and looped',
    (pace) => {
      const { m, read } = leave(curve, { pace, ease: 'ease-out' }, [0, 0], [0.3, -0.2], 2);
      const departure = read(0.001).p;
      expect((departure[0] as number) / 0.001).toBeCloseTo(0.3, 2);
      expect((departure[1] as number) / 0.001).toBeCloseTo(-0.2, 2);
      const near = read(2).p;
      expect(near[0] as number).toBeCloseTo(0.6, 1);
      expect(near[1] as number).toBeCloseTo(-0.4, 1);
      const times = [2, 200, 499, 500, 700, 999, 1200, 1700];
      const played = times.map((t) => read(t).p);
      if (pace !== 'path') expect(played[3]).toEqual([100, 0]);
      for (const i of [6, 1, 4, 0, 3]) {
        m.seek(100 + (times[i] as number));
        expect(m.probe(s).p).toEqual(played[i]);
      }
      // A later pass starts at the base again, on the path’s own start and not the subject’s speed.
      const still = leave(curve, { pace, ease: 'ease-out' }, [0, 0], [0, 0], 2).read(1200).p;
      played[6]?.forEach((x, i) => {
        expect(x).toBeCloseTo(still[i] as number, 9);
      });
    },
  );

  it('keeps its later segments where the base is no point of the path', () => {
    const three = kit<P>({ p: vec([sum(), sum(), sum()]), r: sum() });
    const m = mix<object, P>(three);
    m.sync(0);
    m.probe(s);
    m.cue({ patch: keys<object, P>(1000, curve), from: 'current', loop: false });
    m.sync(0);
    m.probe(s);
    m.sync(750);
    const want = evalKeys<P>(curve, ['p'], 0.75, 1000, {}).p as number[];
    expect(m.probe(s).p.slice(0, 2)).toEqual(want);
  });
});

it.each(['stop', 'path'] as const)('paces a cubic with stationary ends under %s pace', (pace) => {
  const p = keys<null, Pose>(
    1000,
    [
      { at: 0, delta: { p: [0, 0] }, handles: { p: { out: [0, 0] } } },
      { at: 1, delta: { p: [10, 0] }, handles: { p: { in: [0, 0] } } },
    ],
    { pace },
  );
  for (const u of [0.000001, 0.999999]) {
    expect(p.at(u, null, {} as never).p?.[0]).toBeCloseTo(10 * u, 8);
  }
});

it('paces both sides of a cusp between the uniform length samples', () => {
  // The cubic is x(t) = (t - 0.3)², so it travels 0.09 into the cusp and 0.49 back out.
  const p = keys<null, Pose>(
    1000,
    [
      { at: 0, delta: { p: [0.09, 0] }, handles: { p: { out: [-0.2, 0] } } },
      { at: 1, delta: { p: [0.49, 0] }, handles: { p: { in: [1 / 3 - 0.8, 0] } } },
    ],
    { pace: 'stop' },
  );
  for (const distance of [0.089999, 0.09, 0.090001])
    expect(p.at(distance / 0.58, null, {} as never).p?.[0]).toBeCloseTo(
      Math.abs(distance - 0.09),
      8,
    );
});

it('paces a plain vector without overriding quaternion or angle interpolation', () => {
  type P = { p: number[]; q: number[]; packed: number[]; heading: number };
  const K = kit<P>({
    p: vec(2, sum()),
    q: quat(),
    packed: vec([quat(), angle()]),
    heading: angle(),
  });
  const start = { p: [0, 0], q: [0, 0, 0, 1], packed: [0, 0, 0, 1, 350] };
  const end = { p: [10, 10], q: [0, 0, 1, 0], packed: [0, 0, 1, 0, 10] };
  const stops = [
    { at: 0, delta: start },
    { at: 0.9, delta: { p: [10, 0] } },
    { at: 1, delta: end },
  ];
  const face = { channel: 'heading', along: 'p' } as const;
  const standalone = keys<object, P>(1000, stops, { kit: K, pace: 'path', face });
  const sample = standalone.at(0.6, {}, undefined as never);
  expect(sample.q).toEqual(K.q.lerp(start.q, end.q, 0.6));
  expect(sample.packed).toEqual(K.packed.lerp(start.packed, end.packed, 0.6));
  expect(sample.p).toEqual([10, 2]);
  expect(sample.heading).toBeCloseTo(90);
  const m = mix<object, P>(K, { history: { ms: 10_000, tape } });
  const subject = {};
  m.sync(0);
  const prior = m.cue({
    patch: patch<object, P>(0, () => start, { writes: ['p', 'q', 'packed'] }),
    freeze: 'after',
  });
  m.probe(subject);
  prior.fade({ over: 0 });
  m.cue({ patch: keys<object, P>(1000, stops, { pace: 'path', face }), from: 'current' });
  m.probe(subject);
  m.sync(600);
  const read = m.probe(subject);
  expect(Math.hypot(...read.q)).toBeCloseTo(1, 10);
  expect(Math.hypot(...read.packed.slice(0, 4))).toBeCloseTo(1, 10);
  expect(read.p).toEqual([10, 2]);
  expect(read.heading).toBeCloseTo(90);
  m.sync(800);
  m.seek(600);
  expect(m.probe(subject)).toEqual(read);
});

it('faces along a turning vector’s lerp when pace skips that track', () => {
  type P = { p: number[]; heading: number };
  const K = kit<P>({ p: vec([angle(), sum()]), heading: angle() });
  const from = [350, 0];
  const to = [10, 10];
  const p = keys<object, P>(
    1000,
    [
      { at: 0, delta: { p: from } },
      { at: 1, delta: { p: to } },
    ],
    { kit: K, pace: 'path', face: { channel: 'heading', along: 'p' } },
  );
  const at = p.at(0.4, {}, undefined as never);
  expect(at.p).toEqual(K.p.lerp(from, to, 0.4));
  expect(at.heading).toBeCloseTo((Math.atan2(10, 20) * 180) / Math.PI);
});

it('extrapolates a path past repeated boundary stops along the moving spans', () => {
  const p = keys<null, Pose>(
    1000,
    [0, 0, 10, 10].map((x, i) => ({
      at: i / 3,
      delta: { p: [x, 0] },
    })),
    { pace: 'path', ease: { linear: [0, -0.2, 1.2, 1] } },
  );
  expect(p.at(1 / 3, null, {} as never).p?.[0]).toBeCloseTo(-2);
  expect(p.at(2 / 3, null, {} as never).p?.[0]).toBeCloseTo(12);
});
