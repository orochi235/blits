import { gpu, gpuOf } from '../../src/gpu/engine.js';
import { shaderPatch } from '../../src/gpu/shader-patch.js';
import type { GpuDevice } from '../../src/gpu/webgpu.js';
import { OVER_WGSL } from '../../src/gpu/wgsl/over.js';
import {
  add,
  type Channel,
  color,
  colorBurn,
  colorDodge,
  colorMode,
  darken,
  darkerColor,
  difference,
  divide,
  exclusion,
  hardLight,
  hardMix,
  hue,
  ink,
  type Keyframe,
  keys,
  kit,
  lighten,
  lighterColor,
  linearBurn,
  linearLight,
  luminosity,
  type Mix,
  mix,
  mixer,
  multiply,
  oklab,
  overlay,
  pinLight,
  saturation,
  screen,
  softLight,
  spring,
  subtract,
  toHex,
  tween,
  vividLight,
} from '../../src/index.js';
import type { Resting } from '../../src/types.js';
import { close, readBack, test } from './harness.js';

interface C {
  x: number;
}
type P = { c: number[] };
const N = 129;
const cells: C[] = Array.from({ length: N }, (_, i) => ({ x: i / (N - 1) }));

/** A disc of one OKLab color moving across the row, its coverage soft at the edge. */
const disc = shaderPatch<C, P, { L: number; a: number; b: number; r: number }>(1000, {
  fields: { x: 'f32' },
  params: { L: 'f32', a: 'f32', b: 'f32', r: 'f32' },
  wgsl: 'let cov = clamp(0.5 + (params.r - abs(subject.x - phase)) * 20.0, 0.0, 1.0); out.c = array<f32, 4>(params.L * cov, params.a * cov, params.b * cov, cov);',
  at: (phase, s, _st, p) => {
    const cov = Math.min(1, Math.max(0, 0.5 + (p.r - Math.abs(s.x - phase)) * 20));
    return { c: [p.L * cov, p.a * cov, p.b * cov, cov] };
  },
  writes: ['c'],
});

type Cue = { L: number; a: number; b: number; r: number; weight?: number; role?: string };

/** Cues a disc per cue, each a voice on `m`. */
const discs = (cues: Cue[]) => (m: Mix<C, P>) => {
  for (const q of cues)
    m.cue({
      patch: disc.with({ L: q.L, a: q.a, b: q.b, r: q.r }),
      subjects: cells,
      weight: q.weight ?? 1,
      loop: true,
      ...(q.role === undefined ? {} : { role: q.role }),
    });
};

async function agreeArrays(
  device: GpuDevice,
  channel: () => Resting<number[]>,
  cue: Cue[] | ((m: Mix<C, P>, k: { c: Channel<number[]> }) => void),
  times: number[],
  axes: number,
): Promise<void> {
  const make = (engine: typeof mixer) => {
    const k = kit<P>({ c: channel() });
    const m = mix<C, P>(k, { engine, name: 'color' });
    m.sync(0);
    if (Array.isArray(cue)) discs(cue)(m);
    else cue(m, k);
    return m;
  };
  const g = make(gpu({ device }));
  const c = make(mixer);
  const side = gpuOf(g);
  side.subjects(cells, (s) => ({ x: s.x }));
  side.channel('c');
  await side.ready;
  for (const t of times) {
    g.sync(t);
    c.sync(t);
    const ch = side.channel('c');
    if (ch === null) throw new Error('the channel is not on the GPU');
    const got = await readBack(device, ch.buffer, ch.offset, N * axes * 4);
    cells.forEach((s, i) => {
      const want = c.probe(s).c;
      for (let a = 0; a < axes; a++)
        close(
          got[i * axes + a] as number,
          (want[a] ?? 0) as number,
          `t ${t} subject ${i} axis ${a}`,
          COLOR,
        );
    });
  }
}

/** A tenth of one 8-bit step: what f32 leaves after the trip through linear sRGB and back. */
const COLOR = 1e-3;

const RED = { L: 0.63, a: 0.22, b: 0.13 };
const BLUE = { L: 0.45, a: -0.03, b: -0.19 };
test('color(): two discs overlapping', (d) =>
  agreeArrays(
    d,
    () => color(),
    [
      { ...RED, r: 0.2037 },
      { ...BLUE, r: 0.3013, weight: 0.6 },
    ],
    [200, 450],
    4,
  ));
test('color(): two discs in a role', (d) =>
  agreeArrays(
    d,
    () => color(),
    [
      { ...RED, r: 0.2037, role: 'a' },
      { ...BLUE, r: 0.3013, role: 'a', weight: 0.5 },
    ],
    [200, 450],
    4,
  ));

const MODES = {
  multiply,
  screen,
  add,
  lighten,
  darken,
  overlay,
  softLight,
  hardLight,
  difference,
  colorDodge,
  colorBurn,
  exclusion,
  subtract,
  divide,
  linearBurn,
  vividLight,
  linearLight,
  pinLight,
  hardMix,
  hue,
  saturation,
  colorMode,
  luminosity,
  darkerColor,
  lighterColor,
};
for (const [name, mode] of Object.entries(MODES)) {
  const make = () => color((mode as () => Resting<number>)());
  const axes = make().rest.length;
  test(`color(${name}()): two discs`, (d) =>
    agreeArrays(
      d,
      make,
      [
        { ...RED, r: 0.2037 },
        { ...BLUE, r: 0.3013, weight: 0.6 },
      ],
      [200, 450],
      axes,
    ));
  test(`color(${name}()): a role and a third disc`, (d) =>
    agreeArrays(
      d,
      make,
      [
        { ...RED, r: 0.2037, role: 'a' },
        { ...BLUE, r: 0.2551 },
        { L: 0.8, a: 0.0, b: 0.1, r: 0.3013, role: 'a', weight: 0.5 },
      ],
      [200, 450],
      axes,
    ));
}
test('color(overlay({ layers: 2 })): a third layer is left off', (d) =>
  agreeArrays(
    d,
    () => color(overlay({ layers: 2 })),
    [
      { ...RED, r: 0.4019 },
      { ...BLUE, r: 0.4019 },
      { L: 0.8, a: 0, b: 0.1, r: 0.4019 },
    ],
    [200],
    10,
  ));

/** Premultiplied OKLab: `[L, a, b]` at coverage `w`. */
const lab = (L: number, a: number, b: number, w = 1) => [L * w, a * w, b * w, w];
type Keyed = { stops: Keyframe<P>[]; weight?: number; role?: string };
const keyed = (voices: Keyed[]) => (m: Mix<C, P>, k: { c: Channel<number[]> }) => {
  for (const v of voices)
    m.cue({
      patch: keys<C, P>(1000, v.stops, { kit: k }),
      subjects: cells,
      weight: v.weight ?? 1,
      loop: true,
      ...(v.role === undefined ? {} : { role: v.role }),
    });
};
const KEY_TIMES = [0, 130, 499, 500, 501, 870, 2300];
/** From a hue below 0 to one above it, the short way across 0, then on to blue. */
const ACROSS: Keyframe<P>[] = [
  { at: 0, delta: { c: lab(0.6, 0.12, -0.06) } },
  { at: 0.5, delta: { c: lab(0.7, 0.1, 0.08, 0.6) }, ease: 'ease-in' },
  { at: 1, delta: { c: lab(0.45, -0.03, -0.19) } },
];
const GRAYED: Keyframe<P>[] = [
  { at: 0, delta: { c: lab(0.63, 0.22, 0.13) } },
  { at: 0.5, delta: { c: lab(0.5, 0, 0) } },
  { at: 1, delta: { c: lab(0.45, -0.03, -0.19, 0.8) }, ease: 'ease-out' },
];
const KEYED = {
  'color(multiply())': () => color(multiply()),
  'ink(screen())': () => ink(screen()),
  'color(overlay())': () => color(overlay()),
  'ink(overlay())': () => ink(overlay()),
};
for (const [name, make] of Object.entries(KEYED)) {
  const axes = make().rest?.length ?? 4;
  test(`${name}: keys crossing hue 0`, (d) =>
    agreeArrays(d, make, keyed([{ stops: ACROSS }]), KEY_TIMES, axes));
  test(`${name}: keys through gray`, (d) =>
    agreeArrays(d, make, keyed([{ stops: GRAYED }]), KEY_TIMES, axes));
  test(`${name}: a role of two keys voices`, (d) =>
    agreeArrays(
      d,
      make,
      keyed([
        { stops: ACROSS, role: 'a' },
        { stops: GRAYED, role: 'a', weight: 0.5 },
      ]),
      KEY_TIMES,
      axes,
    ));
}

const HELD_LAYER = color(multiply()).scale?.(oklab(0x4080c0), 1) as number[];
const dips = { bezier: [1 / 3, -5 / 3, 2 / 3, -5 / 3] } as const;
for (const [name, channel, axes] of [
  ['color()', () => color(), 4],
  ['color(multiply())', () => color(multiply()), 4],
  ['color(overlay())', () => color(overlay()), 18],
] as const)
  test(`${name}: a motion short of coverage contributes nothing`, (d) =>
    agreeArrays(
      d,
      channel,
      (m) => {
        const blue = lab(0.45, -0.03, -0.19);
        const none = [0, 0, 0, 0];
        const cue = (patch: object) => m.cue({ patch: patch as never, subjects: cells });
        cue(
          spring<C, P, number[]>('c', {
            from: blue,
            to: blue,
          }),
        );
        cue(
          tween<C, P, number[]>('c', {
            from: none,
            to: lab(0.6, 0.2, 0),
            ms: 1000,
            ease: dips,
          }),
        );
        cue(
          spring<C, P, number[]>('c', {
            from: lab(0.6, 0, 0.1),
            to: none,
            stiffness: 100,
            damping: 2,
          }),
        );
        if (name !== 'color()')
          cue(spring<C, P, number[]>('c', { from: HELD_LAYER, to: HELD_LAYER }));
      },
      [0, 200, 235, 500, 750, 999, 1200],
      axes,
    ));

for (const [name, channel] of [
  ['color()', () => color()],
  ['color(add())', () => color(add())],
  ['ink(add())', () => ink(add())],
] as const)
  test(`${name} clamps a key easing’s coverage undershoot`, (d) =>
    agreeArrays(
      d,
      channel,
      keyed([
        {
          stops: [
            { at: 0, delta: { c: [0, 0, 0, 0] } },
            {
              at: 1,
              delta: { c: [0.6, 0.2, 0, 1] },
              ease: { bezier: [1 / 3, -5 / 3, 2 / 3, -5 / 3] },
            },
          ],
        },
      ]),
      [0, 250, 500, 750, 999],
      4,
    ));

test('color(): a key an ease takes to exactly no coverage leaves the voice under it alone', (d) =>
  agreeArrays(
    d,
    () => color(),
    keyed([
      { stops: [{ at: 0, delta: { c: lab(0.45, -0.03, -0.19) } }] },
      {
        stops: [
          { at: 0, delta: { c: lab(0.63, 0.22, 0.13, 0.5) } },
          {
            at: 1,
            delta: { c: lab(0.45, -0.03, -0.19) },
            ease: { linear: [0, [-1, 0.4], [-1, 0.6], 1] },
          },
        ],
      },
    ]),
    [0, 200, 500, 999],
    4,
  ));

test('a layered hue key preserves a near-neutral stop at zero easing progress', (d) =>
  agreeArrays(
    d,
    () => ink(screen()),
    keyed([
      {
        stops: [
          { at: 0, delta: { c: lab(0.5, 0.00009, 0) } },
          { at: 1, delta: { c: lab(0.5, 0, 0.15) }, ease: { steps: 1 } },
        ],
      },
    ]),
    [0, 500, 999],
    4,
  ));

test('a held folded color is reusable as a GPU layer', (d) =>
  agreeArrays(
    d,
    () => color(add()),
    (m, k) => {
      m.cue({
        patch: keys(1000, [{ at: 0, delta: { c: [0.2, 0.4, 0.1, -3] } }], { kit: k }),
        subjects: cells,
      });
    },
    [0, 400],
    4,
  ));

for (const [name, channel] of [
  ['color', () => color(add())],
  ['ink', () => ink(add())],
] as const)
  test(`${name}: interpolate between a folded pose and an OKLab value`, (d) =>
    agreeArrays(
      d,
      channel,
      (m, k) => {
        m.cue({
          patch: keys(
            1000,
            [
              { at: 0, delta: { c: [0.2, 0.4, 0.1, -3] } },
              { at: 1, delta: { c: [0.6, 0.1, 0.1, 1] } },
            ],
            { kit: k },
          ),
          subjects: cells,
        });
      },
      [500],
      4,
    ));

for (const [name, tag] of [
  ['no coverage', -3.5],
  ['half coverage', -3.25],
] as const)
  test(`an additive layer with ${name} interpolates to an OKLab value`, (d) =>
    agreeArrays(
      d,
      () => color(add()),
      keyed([
        {
          stops: [
            { at: 0, delta: { c: tag === -3.5 ? [0, 0, 0, tag] : [0.1, 0.2, 0.05, tag] } },
            { at: 1, delta: { c: [0.6, 0.1, 0.1, 1] } },
          ],
        },
      ]),
      [0, 250, 500],
      4,
    ));

for (const [name, channel, axes] of [
  ['free', () => ink(add()), 4],
  ['ordered', () => ink(difference()), 18],
] as const) {
  test(`${name} hue interpolation retains the f64 side of an antipodal key`, (d) =>
    agreeArrays(
      d,
      channel,
      (m, k) => {
        m.cue({
          patch: keys(
            1000,
            [
              { at: 0, delta: { c: [0.6, 0.1, 0.1, 1] } },
              { at: 0.5, delta: { c: [0.6, -0.1, -0.0999999999, 1] } },
              { at: 1, delta: { c: [0.6, 0.1, 0.1000000001, 1] } },
            ],
            { kit: k },
          ),
          subjects: cells,
        });
      },
      [250, 500, 750],
      axes,
    ));
}

test('the exported compositing helpers coexist with a free blend kernel', (d) =>
  agreeArrays(
    d,
    () => color(add()),
    (m) => {
      const p = shaderPatch<C, P>(1000, {
        helpers: OVER_WGSL,
        wgsl: 'let rgb = blits_over_color(vec4f(0.5, 0.0, 0.0, 1.0), vec3f(0.0)); let lab = blits_lab(rgb); out.c = array<f32, 4>(lab.x, lab.y, lab.z, 1.0);',
        at: () => ({ c: [0.5, 0, 0, 1] }),
        writes: ['c'],
      });
      m.cue({ patch: p, subjects: cells });
    },
    [100],
    4,
  ));

test('screening two additive layers with headroom keeps white', (d) =>
  agreeArrays(
    d,
    () => color(screen()),
    keyed([1, 2].map(() => ({ stops: [{ at: 0, delta: { c: [2, 2, 2, -3] } }] }))),
    [0, 400],
    4,
  ));

test('difference takes a commuting red layer at an exact stop', (d) =>
  agreeArrays(
    d,
    () => color(difference()),
    keyed([{ stops: [{ at: 0, delta: { c: [1, 0, 0, -2] } }] }]),
    [0, 400],
    18,
  ));

test('multiply takes an opaque ordered black layer at an exact stop', (d) =>
  agreeArrays(
    d,
    () => color(multiply()),
    keyed([{ stops: [{ at: 0, delta: { c: color(difference()).scale?.(oklab(0), 1) ?? [] } }] }]),
    [0, 400],
    4,
  ));

test('a multiply pose keeps its represented color when screened', (d) =>
  agreeArrays(
    d,
    () => color(screen()),
    keyed([{ stops: [{ at: 0, delta: { c: [1, 1, 1, -1] } }] }]),
    [0, 400],
    4,
  ));

for (const [name, make] of [
  ['color', () => color(add())],
  ['ink', () => ink(add())],
] as const)
  test(`${name}: weighted key interpolation keeps an additive layer's headroom`, (d) =>
    agreeArrays(
      d,
      make,
      keyed([
        {
          stops: [
            { at: 0, delta: { c: [2, 2, 2, -3] } },
            { at: 1, delta: { c: [2, 2, 2, -3] } },
          ],
          weight: 0.25,
        },
      ]),
      [0, 250, 500],
      4,
    ));

test('ordered ink roles clip their color after blending every member', (d) =>
  agreeArrays(
    d,
    () => ink(overlay()),
    keyed(
      [0xff0000, 0x0000ff, 0x00ff00].map((value) => ({
        role: 'paint',
        stops: [{ at: 0, delta: { c: oklab(value) } }],
      })),
    ),
    [100],
    18,
  ));

const foldedBlack = shaderPatch<C, P>(1000, {
  wgsl: 'out.c = array<f32, 4>(0.0, 0.0, 0.0, -3.0);',
  at: () => ({ c: [0, 0, 0, -3] }),
  writes: ['c'],
});

test('ordered color roles turn a folded color into coverage before interpolating', (device) =>
  agreeArrays(
    device,
    () => color(overlay({ layers: 2 })),
    (m) => {
      m.cue({ patch: foldedBlack, subjects: cells, role: 'paint' });
      m.cue({ patch: disc.with({ L: 1, a: 0, b: 0, r: 10 }), subjects: cells, role: 'paint' });
    },
    [1, 100],
    10,
  ));

test('an ordered GPU stack warns once when a folded color overflows', async (device) => {
  const m = mix<C, P>(kit({ c: color(overlay({ layers: 2 })) }), { engine: gpu({ device }) });
  const side = gpuOf(m);
  const patch = disc.with({ ...RED, r: 0.4 });
  m.sync(0);
  side.subjects(cells, (s) => ({ x: s.x }));
  m.cue({ patch, subjects: cells, loop: true });
  m.cue({ patch, subjects: cells, loop: true });
  side.channel('c');
  await side.ready;
  const draw = async (t: number) => {
    m.sync(t);
    const channel = side.channel('c');
    if (channel === null) throw new Error('expected GPU color channel');
    await readBack(device, channel.buffer, channel.offset, N * channel.stride);
  };
  await draw(200);
  let count = 0;
  const warn = console.warn;
  try {
    console.warn = (message: string) => {
      if (message.includes('a stack of 2 layers left one off')) count++;
      else warn(message);
    };
    m.cue({ patch: foldedBlack, subjects: cells, loop: true });
    side.channel('c');
    await side.ready;
    await draw(201);
    await draw(202);
    if (count !== 1) throw new Error(`expected one GPU overflow diagnostic; got ${count}`);
  } finally {
    console.warn = warn;
    side.close();
    m.close();
  }
});

test('ordered hue keys enter roles as the clipped interpolated layer', (device) =>
  agreeArrays(
    device,
    () => ink(overlay()),
    keyed([
      {
        role: 'paint',
        stops: [
          { at: 0, delta: { c: oklab(0xff0000) } },
          { at: 1, delta: { c: oklab(0x0000ff) } },
        ],
      },
      { role: 'paint', stops: [{ at: 0, delta: { c: oklab(0x00ff00) } }] },
    ]),
    [200, 500, 800],
    18,
  ));

test('ordered hue keys fade to transparency with the CPU chroma', (device) =>
  agreeArrays(
    device,
    () => ink(overlay()),
    keyed([
      {
        stops: [
          { at: 0, delta: { c: oklab(0xff0000) } },
          { at: 1, delta: { c: [0, 0, 0, 0] } },
        ],
      },
    ]),
    [250, 500, 750],
    18,
  ));

test('ordered GPU keys keep an easing overshoot through an in-gamut endpoint', (device) =>
  agreeArrays(
    device,
    () => color(difference()),
    keyed([
      {
        stops: [
          { at: 0, delta: { c: oklab(0) } },
          { at: 1, delta: { c: oklab(0x808080) }, ease: { linear: [0, [1.2, 0.75], 1] } },
        ],
      },
    ]),
    [749, 750, 751],
    18,
  ));

test('vivid light does not amplify a blue layer’s rounded green axis', async (device) => {
  const m = mix<C, P>(kit({ c: color(vividLight()) }), { engine: gpu({ device }) });
  const cell = { x: 0 };
  const make = (hex: number) => {
    const rgb = oklab(hex);
    const values = rgb.map((v) => new Float32Array([v])[0]);
    return shaderPatch<C, P>(1000, {
      wgsl: `out.c = array<f32, 4>(${values.map((v) => `${v}f`).join(', ')});`,
      at: () => ({ c: rgb }),
      writes: ['c'],
    });
  };
  const side = gpuOf(m);
  m.sync(0);
  m.cue({ patch: make(0xffffff), weight: 0.999999, subjects: [cell] });
  m.cue({ patch: make(0x0000ff), subjects: [cell] });
  side.subjects([cell], () => ({}));
  side.channel('c');
  await side.ready;
  const ch = side.channel('c');
  if (ch === null) throw new Error('expected vivid light on the GPU');
  const got = await readBack(device, ch.buffer, ch.offset, ch.stride);
  if (got[7] !== 0) throw new Error(`expected a zero green axis in the blue layer, got ${got[7]}`);
  const green = ((toHex(got, 0x00fe00) as number) >> 8) & 0xff;
  if (green !== 0) throw new Error(`vivid light returned green ${green}`);
  m.close();
});

test('ordered ink keys borrow the hue of the colored stop near the gray cutoff', async (device) => {
  const gray = [0.6, 0.000099999999, 0, 1];
  const colored = [0.6, 0, 0.1, 1];
  for (const [first, last] of [
    [gray, colored],
    [colored, gray],
  ] as const)
    await agreeArrays(
      device,
      () => ink(overlay()),
      keyed([
        {
          stops: [
            { at: 0, delta: { c: first } },
            { at: 1, delta: { c: last } },
          ],
        },
      ]),
      [250, 500, 750],
      18,
    );
});
