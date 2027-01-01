import { gpu, gpuOf } from '../../src/gpu/engine.js';
import { shaderPatch } from '../../src/gpu/shader-patch.js';
import type { GpuDevice } from '../../src/gpu/webgpu.js';
import { angle, keys, kit, mix, mixer, tween, vec } from '../../src/index.js';
import { close, readBack, test } from './harness.js';

interface C {
  i: number;
}
type P = { hue: number };
const cells: C[] = [{ i: 0 }, { i: 1 }];

const held = shaderPatch<C, P, { k: number }>(1000, {
  params: { k: 'f32' },
  wgsl: 'out.hue = params.k;',
  at: (_phase, _c, _s, p) => ({ hue: p.k }),
  writes: ['hue'],
});

type Cue = { k: number; weight?: number; role?: string; keyed?: boolean };
/** The same angle as two stops the packer reads, rather than as a shader's parameter. */
const stops = (hue: number) =>
  keys<C, P>(1000, [
    { at: 0, delta: { hue } },
    { at: 1, delta: { hue } },
  ]);

/** Holds each cue's angle on the GPU and the CPU and compares them exactly. */
async function agree(device: GpuDevice, cues: Cue[]) {
  const make = (engine: typeof mixer) => {
    const m = mix<C, P>(kit<P>({ hue: angle() }), { engine });
    m.sync(0);
    for (const c of cues)
      m.cue({
        patch: c.keyed ? stops(c.k) : held.with({ k: c.k }),
        subjects: cells,
        weight: c.weight ?? 1,
        loop: true,
        ...(c.role === undefined ? {} : { role: c.role }),
      });
    return m;
  };
  const g = make(gpu({ device }));
  const c = make(mixer);
  const side = gpuOf(g);
  side.subjects(cells, () => ({}));
  g.sync(1);
  side.channel('hue');
  await side.ready;
  g.sync(100);
  c.sync(100);
  const ch = side.channel('hue');
  if (ch === null) throw new Error('hue is not on the GPU');
  const got = await readBack(device, ch.buffer, ch.offset, cells.length * 4);
  cells.forEach((s, i) => {
    close(got[i] as number, c.probe(s).hue, `subject ${i}`, 0);
  });
}

// shortWay takes a half turn to -turn/2 from either side, as Math.round takes halves up.
for (const k of [180, -180, 540, -540, 179.5, -179.5, 720])
  test(`angle: ${k} wraps as shortWay does`, (d) => agree(d, [{ k }]));
// The last f32 below a half turn: the shader's division rounds it up to one, so it wraps and comes back.
test('angle: the f32 just under a half turn stays on its side', (d) =>
  agree(d, [{ k: 180 - 2 ** -16 }]));
test('angle: a role member at the f32 just under a half turn stays on its side', (d) =>
  agree(d, [
    { k: 180 - 2 ** -16, role: 'a', weight: 0.5 },
    { k: 170, role: 'a', weight: 0.5 },
  ]));
test('angle: two voices summing past a half turn', (d) =>
  agree(d, [{ k: 120 }, { k: 100, weight: 0.5 }]));
test('angle: a role blends its members the short way round', (d) =>
  agree(d, [
    { k: 170, role: 'a', weight: 0.5 },
    { k: -170, role: 'a', weight: 0.5 },
  ]));
test('angle: a role of unequal weights, the short way across 0', (d) =>
  agree(d, [
    { k: 350, role: 'a', weight: 0.3 },
    { k: 20, role: 'a', weight: 0.9 },
  ]));

for (const [a, b] of [
  [270, 90],
  [90, 270],
] as const)
  test(`angle: opposite role members ${a} and ${b} cancel around zero`, (d) =>
    agree(d, [
      { k: a, role: 'a' },
      { k: b, role: 'a' },
    ]));

// Close to opposite, but still on one side of it as the keys pack them.
for (const [a, b] of [
  [0, 179.99999999],
  [179.99999999, 0],
  [10, 189.99],
] as const)
  for (const weight of [1, 0.5, 0.25])
    test(`angle: keys at ${a} and ${b} in a role, the first at ${weight}, meet where the CPU has them`, (d) =>
      agree(d, [
        { k: a, role: 'a', weight, keyed: true },
        { k: b, role: 'a', weight: 0.5, keyed: true },
      ]));

test('angle: partial weights keep smoothly interpolated keys on their side of the cut', async (device) => {
  for (const turn of [360, 1.000000013]) {
    type Pose = { scalar: number; vector: number[]; overshoot: number };
    const channels = kit<Pose>({
      scalar: angle({ turn }),
      vector: vec([angle({ turn }), angle({ turn })]),
      overshoot: angle({ turn }),
    });
    const cut = turn / 2;
    const gap = turn / 2880;
    const goes = [cut - gap, cut + gap];
    const heldNear = [cut - turn * 1e-7, cut - turn * 1e-9];
    const patch = keys<C, Pose>(
      1000,
      [0, 1].map((at) => ({
        at,
        delta: {
          scalar: goes[at] as number,
          vector: [goes[1 - at] as number, heldNear[at] as number],
        },
      })),
    );
    const overshoot = keys<C, Pose>(1000, [
      { at: 0, delta: { overshoot: 0.1 * turn } },
      {
        at: 1,
        delta: { overshoot: 0.3 * turn },
        ease: {
          linear: [
            [0, 0],
            [10, 0.5],
            [1, 1],
          ],
        },
      },
    ]);
    const make = (engine: typeof mixer) => {
      const m = mix<C, Pose>(channels, { engine });
      m.sync(0);
      m.cue({ patch, weight: 0.5, subjects: cells });
      m.cue({ patch: overshoot, weight: 0.5, subjects: cells });
      return m;
    };
    const cpu = make(mixer);
    const gpuMix = make(gpu({ device }));
    const side = gpuOf(gpuMix);
    side.subjects(cells, () => ({}));
    side.channel('scalar');
    await side.ready;
    for (const now of [499.99, 500.01, 999.9]) {
      cpu.sync(now);
      gpuMix.sync(now);
      const expected = cpu.probe(cells[0] as C);
      for (const name of ['scalar', 'vector', 'overshoot'] as const) {
        const ch = side.channel(name);
        if (ch === null) throw new Error(`${name} is not on the GPU`);
        const want = Array.isArray(expected[name])
          ? (expected[name] as number[])
          : [expected[name] as number];
        const got = await readBack(device, ch.buffer, ch.offset, want.length * 4);
        want.forEach((value, i) => {
          close(got[i] as number, value, `${turn} turn, ${name} axis ${i} at ${now}`);
        });
      }
    }
    cpu.close();
    gpuMix.close();
  }
});

test('radian shader angles at odd half turns fold on the cut', async (device) => {
  type Radians = { hue: number; axes: [number, number] };
  const turn = 2 * Math.PI;
  const authored = shaderPatch<C, Radians, { k: number }>(1000, {
    params: { k: 'f32' },
    wgsl: 'out.hue = params.k; out.axes = array<f32, 2>(params.k, -params.k);',
    at: (_phase, _c, _s, p) => ({ hue: p.k, axes: [p.k, -p.k] }),
    writes: ['hue', 'axes'],
  });
  for (const weight of [1, 0.5]) {
    const around = Math.fround(3 * Math.PI);
    const step = 2 ** -20;
    const cuts = [1, 3, 5, 7, -1, -3, -5, -7].map((n) => [n * Math.PI, -1, -1]);
    for (const [k = 0, scalar = 0, opposite = 0] of [
      ...cuts,
      [around - step, 1, -1],
      [around + step, -1, 1],
    ]) {
      const rule = angle({ turn });
      const m = mix<C, Radians>(kit({ hue: rule, axes: vec([rule, rule]) }), {
        engine: gpu({ device }),
      });
      const side = gpuOf(m);
      side.subjects(cells, () => ({}));
      m.sync(0);
      m.cue({ patch: authored.with({ k }), weight, subjects: cells });
      side.channel('hue');
      await side.ready;
      for (const [name, axes] of [
        ['hue', 1],
        ['axes', 2],
      ] as const) {
        const ch = side.channel(name);
        if (ch === null) throw new Error(`${name} did not fold on the GPU`);
        const got = await readBack(device, ch.buffer, ch.offset, axes * 4);
        for (const [i, value] of got.entries())
          close(
            value,
            (i === 1 && axes === 2 ? opposite : scalar) * Math.PI * weight,
            `${name} at ${k} and ${weight}`,
          );
      }
      m.close();
    }
  }
});

test('angle tweens keep the side of the cut at partial weight', async (device) => {
  for (const bend of [1, -1]) {
    for (const ease of [
      'linear',
      { steps: 2 },
      {
        linear: [
          [0, 0],
          [5, 0.5],
          [1, 1],
        ],
      },
    ] as const) {
      const make = (engine: typeof mixer) => {
        const m = mix<C, P>(kit({ hue: angle() }), { engine });
        m.sync(0);
        m.cue({
          patch: tween<C, P>('hue', {
            from: bend * (typeof ease === 'object' && 'linear' in ease ? 170 : 179.99),
            to: bend * (typeof ease === 'object' && 'linear' in ease ? -20 : -179.990001),
            ms: 1000,
            ease,
          }),
          weight: 0.5,
          subjects: cells,
        });
        return m;
      };
      const cpu = make(mixer);
      const g = make(gpu({ device }));
      const side = gpuOf(g);
      side.subjects(cells, () => ({}));
      side.channel('hue');
      await side.ready;
      for (const at of [0, 499.99, 500, 500.01, 750, 999.99, 1000]) {
        g.sync(at);
        cpu.sync(at);
        const ch = side.channel('hue');
        if (ch === null) throw new Error('tween is not on the GPU');
        const [got = 0] = await readBack(device, ch.buffer, ch.offset, 4);
        close(got, cpu.probe(cells[0] as C).hue, `${bend} bend at ${at}`);
      }
      g.close();
      cpu.close();
    }
  }
});
