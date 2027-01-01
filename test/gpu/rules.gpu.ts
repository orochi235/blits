import { gpu, gpuOf } from '../../src/gpu/engine.js';
import { shaderPatch } from '../../src/gpu/shader-patch.js';
import type { GpuDevice } from '../../src/gpu/webgpu.js';
import {
  angle,
  darken,
  keys,
  kit,
  max,
  min,
  mix,
  mixer,
  mul,
  norm,
  type Resting,
  screen,
  sum,
  vec,
} from '../../src/index.js';
import { close, readBack, test } from './harness.js';

interface C {
  x: number;
}
type P = { v: number };
const N = 257;
const cells: C[] = Array.from({ length: N }, (_, i) => ({ x: i / (N - 1) }));

const wave = shaderPatch<C, P, { k: number }>(1000, {
  fields: { x: 'f32' },
  params: { k: 'f32' },
  wgsl: 'out.v = params.k * sin(6.2831853 * phase + subject.x * 3.0) + subject.x;',
  at: (phase, c, _s, p) => ({ v: p.k * Math.sin(6.2831853 * phase + c.x * 3) + c.x }),
  writes: ['v'],
});

type Cue = { k: number; weight?: number; role?: string; fade?: number; loop?: boolean };

/** Plays the same voices on the GPU and the CPU and compares every subject at `times`. */
async function agree(
  device: GpuDevice,
  channel: () => Resting<number>,
  cues: Cue[],
  times: number[],
) {
  const make = (engine: typeof mixer) => {
    const m = mix<C, P>(kit<P>({ v: channel() }), { engine });
    m.sync(0);
    for (const c of cues)
      m.cue({
        patch: wave.with({ k: c.k }),
        subjects: cells,
        weight: c.weight ?? 1,
        loop: c.loop ?? true,
        ...(c.role === undefined ? {} : { role: c.role }),
        ...(c.fade === undefined ? {} : { fade: { in: c.fade } }),
      });
    return m;
  };
  const g = make(gpu({ device }));
  const c = make(mixer);
  const side = gpuOf(g);
  side.subjects(cells, (s) => ({ x: s.x }));
  g.sync(1);
  side.channel('v');
  await side.ready;
  for (const t of times) {
    g.sync(t);
    c.sync(t);
    const ch = side.channel('v');
    if (ch === null) throw new Error('the channel is not on the GPU');
    const got = await readBack(device, ch.buffer, ch.offset, N * 4);
    cells.forEach((s, i) => {
      close(got[i] as number, c.probe(s).v, `t ${t} subject ${i}`);
    });
  }
}

const RULES: [string, () => Resting<number>][] = [
  ['sum', sum],
  ['mul', mul],
  ['max', max],
  ['min', () => min({ bounds: [-5, 5] })],
  ['min resting at 1', min],
  ['norm(2)', norm],
  ['norm(4)', () => norm({ power: 4 })],
  ['screen', screen],
  ['darken', darken],
  ['angle', angle],
  // A turn the wave's values cross, so most of them wrap.
  ['angle({ turn: 1 })', () => angle({ turn: 1 })],
];
for (const [name, ch] of RULES) {
  test(`${name}: one voice at full weight`, (d) => agree(d, ch, [{ k: 1 }], [130, 470]));
  test(`${name}: three voices at weights 1, 0.3, 0`, (d) =>
    agree(d, ch, [{ k: 1 }, { k: 0.5, weight: 0.3 }, { k: 2, weight: 0 }], [130, 470]));
  test(`${name}: two voices in a role with a third outside`, (d) =>
    agree(
      d,
      ch,
      [{ k: 1, role: 'a', weight: 0.6 }, { k: 0.2 }, { k: 2, role: 'a', weight: 0.7 }],
      [130, 470],
    ));
  test(`${name}: a voice fading in`, (d) =>
    agree(d, ch, [{ k: 1, fade: 400 }, { k: 0.5 }], [130, 330]));
  test(`${name}: a voice past its end`, (d) =>
    agree(d, ch, [{ k: 1, loop: false }, { k: 0.5 }], [1300]));
}

test('a channel named with a hyphen leaves the kernel folding the others', async (device) => {
  type Q = { v: number; 'bg-tint': number };
  const make = (engine: typeof mixer) => {
    const m = mix<C, Q>(kit<Q>({ v: sum(), 'bg-tint': sum() }), { engine });
    m.sync(0);
    m.cue({ patch: wave.with({ k: 1 }) as never, subjects: cells, loop: true });
    return m;
  };
  const g = make(gpu({ device }));
  const c = make(mixer);
  const side = gpuOf(g);
  side.subjects(cells, (s) => ({ x: s.x }));
  g.sync(1);
  side.channel('v');
  await side.ready;
  g.sync(130);
  c.sync(130);
  const ch = side.channel('v');
  if (ch === null) throw new Error('v is not on the GPU');
  const got = await readBack(device, ch.buffer, ch.offset, N * 4);
  cells.forEach((s, i) => {
    close(got[i] as number, c.probe(s).v, `subject ${i}`);
  });
});

for (const [name, rule, values, want] of [
  ['large rest', min({ bounds: [0, 1e9] }), [1], 1],
  ['high power', norm({ power: 128 }), [2, 2], 2 * 2 ** (1 / 128)],
  [
    'high power growing past a zero',
    norm({ power: 128 }),
    [0, 1.99, 2],
    2 * (1 + 0.995 ** 128) ** (1 / 128),
  ],
] as const) {
  test(`numeric gpu folds preserve a representable result with a ${name}`, async (device) => {
    const subjects = [{}];
    const m = mix<object, P>(kit({ v: rule }), { engine: gpu({ device }), name });
    const side = gpuOf(m);
    side.subjects(subjects, () => ({}));
    m.sync(0);
    for (const v of values) m.cue({ patch: keys(1000, [{ at: 0, delta: { v } }]), subjects });
    side.channel('v');
    await side.ready;
    m.sync(100);
    const ch = side.channel('v');
    if (!ch) throw new Error('missing gpu value');
    const got = await readBack(device, ch.buffer, ch.offset, 4);
    close(got[0] as number, want, name);
    m.close();
  });
}

test('a full multiplier preserves a small nonzero value beside an empty vector', async (device) => {
  type Pose = { scale: number; empty: [] };
  const m = mix<C, Pose>(kit({ scale: mul(), empty: vec(0, sum()) }), { engine: gpu({ device }) });
  m.sync(0);
  m.cue({ patch: keys(100, [{ at: 0, delta: { scale: 1e-8 } }]) });
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  side.channel('scale');
  await side.ready;
  const out = side.channel('scale');
  if (out === null) throw new Error('an empty channel prevented GPU folding');
  const v = await readBack(device, out.buffer, out.offset, 4);
  if (v[0] !== Math.fround(1e-8)) throw new Error(`full multiplier gave ${v[0]}`);
  side.close();
  m.close();
});

test('keys run on one-axis vectors and vector extrema', async (device) => {
  type Pose = {
    single: [number];
    lows: [number, number];
    power: [number, number];
    lights: [number, number];
  };
  const cell = { x: 0 };
  const make = (engine: typeof mixer) => {
    const k = kit<Pose>({
      single: vec(1, sum()),
      lows: vec(2, min()),
      power: vec(2, norm()),
      lights: vec([screen(), darken()]),
    });
    const m = mix<C, Pose>(k, { engine });
    m.sync(0);
    const makePatch = (by: number) =>
      keys<C, Pose>(
        1000,
        [
          {
            at: 0,
            delta: {
              single: [by],
              lows: [0.1 * by, 0.2 * by],
              power: [by, -by],
              lights: [0.2 * by, 0.3 * by],
            },
          },
          {
            at: 1,
            delta: {
              single: [4 * by],
              lows: [0.2 * by, 0.1 * by],
              power: [by + 1, -by - 2],
              lights: [0.3 * by, 0.2 * by],
            },
          },
        ],
        { kit: k },
      );
    m.cue({ patch: makePatch(1), subjects: [cell] });
    m.cue({ patch: makePatch(2), subjects: [cell], weight: 0.5 });
    return m;
  };
  const g = make(gpu({ device }));
  const c = make(mixer);
  const side = gpuOf(g);
  side.subjects([cell], () => ({}));
  g.sync(500);
  c.sync(500);
  side.channel('single');
  await side.ready;
  const want = c.probe(cell);
  for (const key of ['single', 'lows', 'power', 'lights'] as const) {
    const ch = side.channel(key);
    if (ch === null) throw new Error(`expected ${key} on the GPU`);
    const values = await readBack(device, ch.buffer, ch.offset, ch.stride);
    for (const [i, v] of want[key].entries()) close(values[i] as number, v, `${key} axis ${i}`);
  }
  g.close();
  c.close();
});

test('norm preserves weak scalar and vector contributions across cancellation', async (device) => {
  type Pose = { v: number; axes: number[] };
  const cell = { x: 0 };
  for (const power of [2, 3, 2.5, 7]) {
    const weak = power === 7 ? 0.0625 : 0.2;
    const loud = power === 7 ? 1 : power === 3 ? 128 : 1000;
    for (const values of [
      [weak, loud, -loud],
      [loud, weak, -loud],
      [loud, -loud, weak],
      ...(power === 2
        ? [
            [1e25, -1e25, weak],
            [weak, 1e25, -1e25, weak],
          ]
        : []),
    ]) {
      const rule = norm({ power });
      const channels = kit<Pose>({ v: rule, axes: vec([rule, norm({ power: 1 }), rule]) });
      const m = mix<C, Pose>(channels, { engine: gpu({ device }) });
      const side = gpuOf(m);
      side.subjects([cell], () => ({}));
      m.sync(0);
      for (const value of values) {
        const delta = { v: value, axes: [-value, 0.5, value] };
        m.cue({
          patch: keys<C, Pose>(1000, [
            { at: 0, delta },
            { at: 1, delta },
          ]),
          subjects: [cell],
        });
      }
      side.channel('v');
      await side.ready;
      m.sync(100);
      for (const [name, want] of [
        ['v', [weak]],
        ['axes', [-weak, values.length * 0.5, weak]],
      ] as const) {
        const ch = side.channel(name);
        if (ch === null) throw new Error(`${name} did not fold on the GPU`);
        const got = await readBack(device, ch.buffer, ch.offset, want.length * 4);
        want.forEach((value, i) => {
          close(got[i] as number, value, `power ${power}, ${values}, ${name} axis ${i}`);
        });
      }
      m.close();
    }
  }
});

test('norm keeps weighted product residuals and cancels fractional powers across scales', async (device) => {
  type Pose = { v: number; axes: [number, number] };
  const cell = { x: 0 };
  const near = 2 ** -13;
  const cases = [
    ...[2, 3, 7, 8].map((power) => ({
      power,
      voices: [
        [1 + near, 1 - near],
        [-1, 1],
      ],
      want: -((-Math.expm1(power * Math.log1p(-(near * near)))) ** (1 / power)),
    })),
    ...[1.5, 2.5, 5.5, 7.5].flatMap((power) =>
      [
        [1.25, 2, -2, -1.25],
        [-1.25, 2, 1.25, -2],
        [2, 1.25, -2, -1.25],
      ].map((values) => ({
        power,
        voices: values.map((v) => [v, 1]),
        want: 0,
      })),
    ),
  ];
  for (const { power, voices, want } of cases) {
    const rule = norm({ power });
    const m = mix<C, Pose>(kit({ v: rule, axes: vec([rule, rule]) }), { engine: gpu({ device }) });
    const side = gpuOf(m);
    side.subjects([cell], () => ({}));
    m.sync(0);
    for (const [v = 0, weight = 1] of voices) {
      const delta: Pose = { v, axes: [-v, v] };
      m.cue({ patch: keys<C, Pose>(100, [{ at: 0, delta }]), weight, subjects: [cell] });
    }
    side.channel('v');
    await side.ready;
    for (const [name, expected] of [
      ['v', [want]],
      ['axes', [-want, want]],
    ] as const) {
      const ch = side.channel(name);
      if (ch === null) throw new Error(`${name} did not fold on the GPU`);
      const got = await readBack(device, ch.buffer, ch.offset, expected.length * 4);
      expected.forEach((v, i) => {
        close(got[i] as number, v, `power ${power}, ${name} ${i}`);
      });
    }
    m.close();
  }
});
