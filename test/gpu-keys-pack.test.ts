import { describe, expect, it } from 'vitest';
import { Answers } from '../src/gpu/answers.js';
import { eligibility } from '../src/gpu/eligible.js';
import { mixerOf } from '../src/gpu/engine.js';
import { packOf } from '../src/gpu/runner.js';
import { codeFor } from '../src/gpu/wgsl/channels.js';
import {
  angle,
  type Channel,
  type Easing,
  ink,
  keys,
  kit,
  last,
  min,
  mix,
  overlay,
  spring,
  sum,
  tween,
  vec,
  wave,
} from '../src/index.js';
import { named } from '../src/values/motion/easing/easing.js';
import { penner } from '../src/values/motion/easing/penner.js';

type O = { v: number; p: number[]; s: string };
const v = sum();
const p = vec(2, sum());
const codeOf = (c: Channel<unknown>) => {
  const code = codeFor(c);
  if (code === undefined || 'why' in code) throw new Error('no WGSL');
  return code;
};
const lookup = new Map([
  ['v', codeOf(v as Channel<unknown>)],
  ['p', codeOf(p as Channel<unknown>)],
  // A channel whose rule has WGSL to fold by but none to interpolate by.
  ['s', { axes: 1, rest: [0], fold: 'acc[0] = v[0];' }],
]);
const pack = (patch: object) => packOf(patch, lookup);

describe('packing a keys patch', () => {
  it('packs the phase floor, stop count, and each stop per track', () => {
    const k = keys<unknown, O>(1000, [
      { at: 0, delta: { v: 0 } },
      { at: 0.5, delta: { v: 2 }, ease: 'ease-in' },
      { at: 1, delta: { v: 1 } },
    ]);
    const got = pack(k);
    if (got === undefined || !('values' in got))
      throw new Error(`not packed: ${JSON.stringify(got)}`);
    expect(got.values).toEqual(
      Float32Array.from([0, 3, 0, 0, 0, 0, 0, 0, 0, 0.5, 1, 0.42, 0, 1, 1, 2, 1, 0, 0, 0, 0, 0, 1]),
    );
    expect(got.runner.writes).toEqual(['v']);
  });
  it('packs a patch-kit lerp as the receiving GPU channel without an explicit override', () => {
    const k = keys<unknown, O>(
      1000,
      [
        { at: 0, delta: { v: 0 } },
        { at: 1, delta: { v: 1 } },
      ],
      { kit: { v: { ...v, lerp: (a, b, u) => a + (b - a) * u * u } } },
    );
    expect(pack(k)).toMatchObject({ runner: { writes: ['v'] } });
  });

  it('packs tracks in channel order, each with its phase floor and its axes', () => {
    const k = keys<unknown, O>(
      500,
      [
        { at: 0, delta: { p: [1, 2] } },
        { at: 1, delta: { p: [3, 4], v: 5 } },
      ],
      { delayBy: (c) => (c === 'v' ? 100 : 0) },
    );
    const got = pack(k);
    if (got === undefined || !('values' in got)) throw new Error('not packed');
    expect([...got.values]).toEqual([
      0,
      2,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      2,
      1,
      0,
      0,
      0,
      0,
      0,
      3,
      4,
      Math.fround(0.2),
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      5,
    ]);
  });
  it('moves the points of a linear easing after every track, its head pointing to them', () => {
    const k = keys<unknown, O>(1000, [
      { at: 0, delta: { v: 0 } },
      { at: 1, delta: { v: 1 }, ease: { linear: [0, [0.5, 0.25], 1] } },
    ]);
    const got = pack(k);
    if (got === undefined || !('values' in got)) throw new Error('not packed');
    const values = [...got.values];
    const head = 2 + 7 + 1;
    expect(values.slice(head, head + 5)).toEqual([3, values.length - 6 - head, 3, 0, 0]);
    expect(values.slice(-6)).toEqual([0, 0, 0.25, 0.5, 1, 1]);
  });
  it('refuses a stop eased by a function', () => {
    const k = keys<unknown, O>(1000, [
      { at: 0, delta: { v: 0 } },
      { at: 1, delta: { v: 1 }, ease: (u: number) => u * u },
    ]);
    expect(pack(k)).toEqual({ why: 'its easing is a function, which the GPU cannot run' });
  });
  it('leaves a linear easing on the CPU where rounding its points to f32 bends a segment', () => {
    // 0.5 and 0.50000002 are one f32, so the packed curve would jump at 0.5 where the CPU's ramps.
    const blurred = {
      linear: [
        [0, 0],
        [0, 0.5],
        [1, 0.50000002],
        [1, 1],
      ],
    } as const;
    // Both inputs stay distinct, but the ramp between them starts and ends a third of its width off.
    const bent = {
      linear: [
        [0, 0],
        [0, 0.5],
        [1, 0.50001],
        [1, 1],
      ],
    } as const;
    // Its first segment is held to no input at 0, so it runs on from 0.3 at the slope it packs with.
    const run = {
      linear: [
        [0, 0.3],
        [0.001, 0.30001],
        [1, 1],
      ],
    } as const;
    const doubled = {
      linear: [
        [0, 0],
        [0, 0.5],
        [1, 0.5],
        [1, 1],
      ],
    } as const;
    const why = 'its linear easing rounds to a different curve in f32';
    const eased = (ease: Easing) =>
      keys<unknown, O>(1000, [
        { at: 0, delta: { v: 0 } },
        { at: 1, delta: { v: 1 }, ease },
      ]);
    const tweened = (ease: Easing) => tween<unknown, O>('v', { from: 0, to: 1, ms: 1000, ease });
    for (const ease of [blurred, bent, run]) {
      expect(pack(eased(ease))).toEqual({ why });
      expect(pack(tweened(ease))).toEqual({ why });
    }
    expect(pack(eased(doubled))).toHaveProperty('values');
    expect(pack(tweened(doubled))).toHaveProperty('values');
  });
  it('keeps linear ramps on the CPU when packed progress skips their slope', () => {
    const ramp = (width: number) =>
      pack(
        tween<unknown, O>('v', {
          from: 0,
          to: 1,
          ms: 1000,
          ease: {
            linear: [
              [0, 0],
              [0, 0.5],
              [1, 0.5 + width],
              [1, 1],
            ],
          },
        }),
      );
    for (const steps of [1, 8]) {
      expect(ramp(steps * 2 ** -24)).toEqual({
        why: 'its linear easing rounds to a different curve in f32',
      });
    }
    expect(ramp(0.25)).toHaveProperty('values');
  });
  it('packs a linear easing whose inputs round together where its outputs there agree', () => {
    const why = 'its linear easing rounds to a different curve in f32';
    const tweened = (linear: readonly (readonly [number, number])[]) =>
      pack(tween<unknown, O>('v', { from: 0, to: 1, ms: 1000, ease: { linear } }));
    const near = 0.50000001;
    const flat = [
      [0, 0],
      [0, 0.5],
      [0, near],
      [1, 1],
    ] as const;
    expect(tweened(flat)).toHaveProperty('values');
    expect(tweened([...flat.slice(0, 3), [0, 0.50000002], [1, 1]])).toHaveProperty('values');
    // A steep ramp becomes a jump, and three points lose the one between.
    expect(
      tweened([
        [0, 0],
        [0, 0.5],
        [1, near],
        [1, 1],
      ]),
    ).toEqual({ why });
    expect(
      tweened([
        [0, 0],
        [0, 0.5],
        [1, near],
        [0, 0.50000002],
        [1, 1],
      ]),
    ).toEqual({ why });
    // The first and last segments run on to 0 and 1, where a slight slope over so little is large.
    expect(
      tweened([
        [0, 0.5],
        [1e-6, near],
      ]),
    ).toEqual({ why });
    expect(
      tweened([
        [0, 0.5],
        [0, near],
      ]),
    ).toHaveProperty('values');
  });
  it('leaves a bezier on the CPU where rounding its control points to f32 bends the curve', () => {
    const why = 'its bezier easing rounds to a different curve in f32';
    const eased = (ease: Easing) =>
      keys<unknown, O>(1000, [
        { at: 0, delta: { v: 0 } },
        { at: 1, delta: { v: 1 }, ease },
      ]);
    const tweened = (ease: Easing) => tween<unknown, O>('v', { from: 0, to: 1, ms: 1000, ease });
    const bent: Easing = { bezier: [0.99999999, 0, 0, 1] };
    expect(pack(eased(bent))).toEqual({ why });
    expect(pack(tweened(bent))).toEqual({ why });
    // f32 holds its control points exactly, but not the progress it is read at, and it is as flat.
    expect(pack(tweened({ bezier: [1, 0, 0, 1] }))).toEqual({ why });
    expect(pack(tweened({ bezier: [0.87, 0, 0.13, 1] }))).toHaveProperty('values');
    for (const ease of [...Object.keys(named), ...Object.keys(penner)] as Easing[])
      expect(pack(tweened(ease)), String(ease)).toHaveProperty('values');
  });
  it('packs a first stop eased by a function, since no segment reads its easing', () => {
    const k = keys<unknown, O>(1000, [
      { at: 0, delta: { v: 0 }, ease: (u: number) => u * u },
      { at: 1, delta: { v: 1 } },
    ]);
    const plain = keys<unknown, O>(1000, [
      { at: 0, delta: { v: 0 } },
      { at: 1, delta: { v: 1 } },
    ]);
    const got = pack(k);
    if (got === undefined || !('values' in got)) throw new Error('not packed');
    expect([...got.values]).toEqual([...((pack(plain) as { values: Float32Array }).values ?? [])]);
  });
  it('refuses a stop it cannot read', () => {
    const k = keys<unknown, O>(1000, [
      { at: 0, delta: { v: 'up' as never } },
      { at: 1, delta: { v: 1 } },
    ]);
    expect(pack(k)).toEqual({ why: 'a stop holds a value the GPU cannot read' });
    const short = keys<unknown, O>(1000, [{ at: 0, delta: { p: [1] } }]);
    expect(pack(short)).toEqual({ why: 'a stop holds a value the GPU cannot read' });
  });
  it('refuses a channel the GPU cannot interpolate', () => {
    const k = keys<unknown, O>(1000, [{ at: 0, delta: { s: 1 as never } }]);
    expect(pack(k)).toEqual({ why: 'the GPU cannot interpolate s' });
  });
  it("refuses a track lerping other than by its channel's lerp", () => {
    const own = (a: number, b: number, u: number) => (u < 0.5 ? a : b);
    const k = keys<unknown, O>(1000, [{ at: 0, delta: { v: 1 } }], {
      lerpBy: () => own as never,
    });
    expect(pack(k)).toEqual({ why: 'v interpolates by its own lerp' });
    const same = keys<unknown, O>(1000, [{ at: 0, delta: { v: 1 } }], {
      lerpBy: () => v.lerp as never,
    });
    expect(pack(same)).not.toHaveProperty('why');
    const kitted = keys<unknown, O>(1000, [{ at: 0, delta: { v: 1 } }], {
      kit: { v: last() as never },
    });
    expect(pack(kitted)).toHaveProperty('values');
  });
});

describe('a keys voice from the current pose', () => {
  it('stays on the CPU, saying why', () => {
    const k = kit<{ v: number }>({ v: sum() });
    const m = mix<object, { v: number }>(k);
    const cells = [{}];
    m.cue({
      patch: keys(1000, [{ at: 1, delta: { v: 1 } }], { kit: k }),
      subjects: cells,
      from: 'current',
    });
    m.sync(0);
    m.sync(10);
    const answers = new Answers<object>(mixerOf(m) as never);
    answers.register(cells);
    expect(eligibility(mixerOf(m), answers).reasons.map((r) => r.why)).toEqual([
      "it starts from the subject's current pose",
    ]);
  });
});

it('packs independently constructed stock vector lerps but refuses an overridden lerp', () => {
  const local = vec(2, sum());
  const specs = [
    { at: 0, delta: { p: [1, 2] } },
    { at: 1, delta: { p: [3, 4] } },
  ];
  expect(pack(keys<unknown, O>(1000, specs, { kit: { p: local } }))).toHaveProperty('values');
  const override = keys<unknown, O>(1000, specs, {
    lerpBy: () => ((a: unknown) => a) as never,
  });
  expect(pack(override)).toEqual({
    why: 'p interpolates by its own lerp',
  });
});

it.each([
  [0.49999999, 0.50000001],
  [0.50000001, 0.50000002],
])('refuses a track whose distinct stop phases collapse (%s, %s)', (a, b) => {
  const k = keys<unknown, O>(1000, [
    { at: 0, delta: { v: 0 } },
    { at: a, delta: { v: 0 } },
    { at: b, delta: { v: 100 } },
    { at: 1, delta: { v: 100 } },
  ]);
  expect(pack(k)).toEqual({ why: 'distinct stop phases round to the same f32' });
});

it('keeps stops and wave depths that exceed f32 on the CPU', () => {
  expect(pack(keys<unknown, O>(1000, [{ at: 0, delta: { v: 1e40 } }]))).toEqual({
    why: 'a stop holds a value outside the finite f32 range',
  });
  expect(pack(wave<unknown, O>(1000, { shape: 'square', depth: { v: 1e40 } }))).toEqual({
    why: 'its wave values exceed the finite f32 range',
  });
});

it('refuses a square wave whose initial phase rounds across its discontinuity', () => {
  const p = wave<unknown, O>(1000, { shape: 'square', phase: 0.499999999, depth: { v: 1 } });
  expect(pack(p)).toEqual({ why: 'its initial phase rounds across a wave discontinuity' });
});

it('declines the overdamped spring whose packed roots coincide', () => {
  const p = spring<unknown, O>('v', {
    from: 1,
    to: 0,
    stiffness: 1,
    mass: 1,
    damping: 2.0000000000000004,
  });
  expect(pack(p)).toEqual({ why: 'its overdamped roots round to the same f32' });
});

it('packs a tween eased by a stock curve from another module instance', async () => {
  const path = '../src/values/motion/easing/easing.js?copy';
  const other = (await import(
    /* @vite-ignore */ path
  )) as typeof import('../src/values/motion/easing/easing.js');
  const p = tween<unknown, O>('v', { from: 0, to: 1, ms: 200, ease: other.curve('ease') });
  expect(pack(p)).toHaveProperty('values');
});

it('reuses runners and packs identical values after reordering key and wave channels', () => {
  type Axes = { y: number; v: number };
  const channels = new Map([
    ['v', codeOf(v as Channel<unknown>)],
    ['y', codeOf(v as Channel<unknown>)],
  ]);
  const pairs = [
    [
      keys<unknown, Axes>(500, [{ at: 0, delta: { y: 4, v: 3 } }]),
      keys<unknown, Axes>(500, [{ at: 0, delta: { v: 3, y: 4 } }]),
    ],
    [
      wave<unknown, Axes>(500, { depth: { y: 4, v: 3 } }),
      wave<unknown, Axes>(500, { depth: { v: 3, y: 4 } }),
    ],
  ];
  for (const [first, second] of pairs) {
    const a = packOf(first as object, channels);
    const b = packOf(second as object, channels);
    if (a === undefined || b === undefined || !('runner' in a) || !('runner' in b))
      throw new Error('not packed');
    expect(a.runner).toBe(b.runner);
    expect(a.runner.writes).toEqual(['v', 'y']);
    expect(a.values).toEqual(b.values);
  }
});

it.each([false, true])(
  'keeps a receiving minimum with a custom lerp on the CPU (explicit=%s)',
  (explicit) => {
    const c = min();
    const stock = codeOf(c as Channel<unknown>);
    c.lerp = (a, b, u) => a + (b - a) * u * u;
    expect(codeFor(c as Channel<unknown>)).toBeUndefined();
    const lookup = new Map([['v', { ...stock, source: c.lerp as never, stockLerp: false }]]);
    const k = kit({ v: c });
    const m = mix<object, { v: number }>(k);
    const cell = {};
    const patch = keys<object, { v: number }>(
      100,
      [
        { at: 0, delta: { v: 0 } },
        { at: 1, delta: { v: 1 } },
      ],
      explicit ? { lerpBy: () => c.lerp as never } : {},
    );
    expect(packOf(patch, lookup)).toEqual({ why: 'v interpolates by its own lerp' });
    m.sync(0);
    m.cue({ patch, subjects: [cell] });
    m.sync(50);
    const mixer = mixerOf(m);
    const answers = new Answers<object>(mixer as never);
    answers.register([cell]);
    const fit = eligibility(mixer, answers);
    expect(fit.channels.has('v')).toBe(false);
    expect(fit.reasons[0]?.why).toBe('it writes v, whose rule the GPU has no WGSL for');
    expect(m.probe(cell).v).toBe(0.25);
    m.close();
  },
);

it('uses the same motion runner for different linear easing lengths', () => {
  const a = pack(tween<unknown, O>('v', { from: 0, to: 1, ms: 100, ease: { linear: [0, 1] } }));
  const b = pack(
    tween<unknown, O>('v', { from: 0, to: 1, ms: 100, ease: { linear: [0, 0.4, 1] } }),
  );
  if (a === undefined || b === undefined || !('runner' in a) || !('runner' in b))
    throw new Error('expected two GPU tween packs');
  expect(a.runner).toBe(b.runner);
  expect(a.values.length).not.toBe(b.values.length);
  expect(a.values[5]).toBe(0);
  expect(b.values[5]).toBe(0);
});

it('does not produce a GPU rule for a zero-width vector', () => {
  expect(codeFor(vec(0, sum()) as Channel<unknown>)).toBeUndefined();
});

it('keeps a proven vector on the CPU after its member gains a custom lerp', () => {
  const axis = sum();
  const ch = vec(2, axis);
  expect(codeFor(ch as Channel<unknown>)).toBeDefined();
  axis.lerp = (a, b, u) => a + (b - a) * u * u;
  expect(codeFor(ch as Channel<unknown>)).toBeUndefined();
});

it.each([false, true])('packs which ink stop lends its hue (reverse %s)', (reverse) => {
  const inkCode = codeOf(ink(overlay()) as Channel<unknown>);
  const gray = [0.6, 0.000099999999, 0, 1];
  const colored = [0.6, 0, 0.1, 1];
  const p = keys<unknown, { c: number[] }>(1000, [
    { at: 0, delta: { c: reverse ? colored : gray } },
    { at: 1, delta: { c: reverse ? gray : colored } },
  ]);
  const got = packOf(p, new Map([['c', inkCode]]));
  if (got === undefined || !('values' in got)) throw new Error('not packed');
  expect(got.values.at(-1)).toBe(reverse ? 8 : 4);
});

it.each([360, 2 * Math.PI])('packs held key levels relative to the half-turn cut (%s)', (turn) => {
  const code = codeOf(angle({ turn }) as Channel<unknown>);
  for (const ease of [{ steps: 2 }, { linear: [0, [0.5, 0.25, 0.75], 1] }] as const) {
    const p = keys<unknown, { a: number }>(1000, [
      { at: 0, delta: { a: turn / 2 - turn * 1e-9 } },
      { at: 1, delta: { a: turn / 2 + turn * 1e-9 }, ease },
    ]);
    expect(packOf(p, new Map([['a', code]]))).toHaveProperty('values');
  }
});

it.each([
  [0.9, 0.9001, 0],
  [0, 1, 999],
])(
  'keeps a continuous segment on the CPU when its voice clock strays (%s to %s, delay %s)',
  (a, b, delay) => {
    const p = keys<unknown, O>(
      1000,
      [
        { at: a, delta: { v: 0 } },
        { at: b, delta: { v: 100 } },
      ],
      { delayBy: () => delay },
    );
    expect(pack(p)).toEqual({ why: 'a keys segment rounds to a different line in f32' });
  },
);

it('packs a step edge in the voice phase so its exact midpoint takes the jump', () => {
  const p = keys<unknown, O>(1000, [
    { at: 0.4, delta: { v: 0 } },
    { at: 0.6, delta: { v: 100 }, ease: { steps: 2 } },
  ]);
  const got = pack(p);
  if (got === undefined || !('values' in got)) throw new Error('not packed');
  expect(got.values.at(-1)).toBe(0.5);
  expect(got.runner.wgsl).toContain('blits_keys_ease');
});

it('checks a steep keys segment where its value crosses zero', () => {
  const p = keys<unknown, O>(1000, [
    { at: 0.75, delta: { v: -1000 } },
    { at: 0.7578125, delta: { v: 1000 } },
  ]);
  expect(pack(p)).toEqual({ why: 'a keys segment rounds to a different line in f32' });
});

it.each([
  ['square', 0.4999999],
  ['saw', 0.4999999],
  ['square', 0.9999999],
] as const)('checks the initial %s after the GPU snaps phase %s', (shape, phase) => {
  const p = wave<unknown, O>(1000, { shape, phase, depth: { v: 1 } });
  expect(pack(p)).toEqual({ why: 'its initial phase rounds across a wave discontinuity' });
});

it.each([0, 0.5, 1])('packs an exactly scheduled square wave at phase %s', (phase) => {
  expect(pack(wave<unknown, O>(1000, { shape: 'square', phase, depth: { v: 1 } }))).toHaveProperty(
    'values',
  );
});

it.each([
  {
    to: -170,
    linear: [
      [0, 0.25],
      [0.49999999, 0.25],
    ],
  },
  {
    to: -160,
    linear: [
      [1 / 3 - 1e-9, 0.5],
      [0.7, 0.5],
      [1, 1],
    ],
  },
] as const)('checks an angle held outside the authored easing points ($to)', ({ to, linear }) => {
  const code = codeOf(angle() as Channel<unknown>);
  const p = keys<unknown, { a: number }>(1000, [
    { at: 0, delta: { a: 170 } },
    { at: 1, delta: { a: to }, ease: { linear } },
  ]);
  expect(packOf(p, new Map([['a', code]]))).toHaveProperty('why');
});

it('ignores a held angle past the end of easing progress', () => {
  const code = codeOf(angle() as Channel<unknown>);
  const p = keys<unknown, { a: number }>(1000, [
    { at: 0, delta: { a: 170 } },
    {
      at: 1,
      delta: { a: 190 },
      ease: {
        linear: [
          [0, 0],
          [0, 1],
          [0.49999999, 2, 3],
        ],
      },
    },
  ]);
  expect(packOf(p, new Map([['a', code]]))).toHaveProperty('values');
});

it('ignores a rounded-away ramp before the start of easing progress', () => {
  const p = keys<unknown, O>(1000, [
    { at: 0, delta: { v: 0 } },
    {
      at: 1,
      delta: { v: 1 },
      ease: {
        linear: [
          [0, -0.500000001],
          [1, -0.5],
          [1, 0],
          [1, 1],
        ],
      },
    },
  ]);
  expect(pack(p)).toHaveProperty('values');
});

it.each([
  {
    ease: {
      linear: [
        [0, 0.5],
        [0.01, 0.51],
      ],
    },
    packs: false,
  },
  {
    ease: {
      linear: [
        [0, 0],
        [0, 0.0001],
        [1, 1],
      ],
    },
    packs: true,
  },
  { ease: { bezier: [0.96875, 0, 0.03125, 1] }, packs: false },
] as const)('measures $ease in the delayed key clock', ({ ease, packs }) => {
  const p = keys<unknown, O>(
    1000,
    [
      { at: 0, delta: { v: 0 } },
      { at: 1, delta: { v: 1 }, ease },
    ],
    { delayBy: () => 999.9 },
  );
  expect(pack(p)).toHaveProperty(packs ? 'values' : 'why');
});
