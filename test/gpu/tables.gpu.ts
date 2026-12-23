import { gpu, gpuOf } from '../../src/gpu/engine.js';
import { shaderPatch } from '../../src/gpu/shader-patch.js';
import type { GpuDevice } from '../../src/gpu/webgpu.js';
import { kit, mix, mixer, type Patch, sum } from '../../src/index.js';
import { close, readBack, test } from './harness.js';

interface C {
  x: number;
  y: number;
}
type P = { v: number };
type None = Record<never, never>;
const W = 40;
const H = 7;
const bitmap = Array.from({ length: W * H }, (_, i) => ((i * 7) % 11) / 10);
const rows = Array.from({ length: H }, (_, y) => (y === 3 ? -1 : y));
const cells: C[] = Array.from({ length: W * H }, (_, i) => ({ x: i % W, y: Math.floor(i / W) }));

const move = shaderPatch<C, P, None, 'bitmap' | 'rows'>(1000, {
  fields: { x: 'f32', y: 'f32' },
  tables: { bitmap: { width: W, height: H }, rows: { width: 1, height: H } },
  wgsl: 'out.v = table_bitmap(i32(subject.x) - i32(phase * 40.0), i32(table_rows(0, i32(subject.y)))) + table_rows(0, i32(subject.y)) * 0.01;',
  at: (phase, c, _s, p) => ({
    v: p.bitmap(c.x - Math.trunc(phase * 40), Math.trunc(p.rows(0, c.y))) + p.rows(0, c.y) * 0.01,
  }),
  writes: ['v'],
});
const reach = shaderPatch<C, P, None, 'bitmap'>(1000, {
  fields: { x: 'f32', y: 'f32' },
  tables: { bitmap: { width: W, height: H } },
  wgsl: 'out.v = table_bitmap(i32(subject.x) - 3, i32(subject.y) - 1);',
  at: (_phase, c, _s, p) => ({ v: p.bitmap(c.x - 3, c.y - 1) }),
  writes: ['v'],
});

type Voice = Patch<C, P>;
const make = (engine: typeof mixer, patches: Voice[]) => {
  const m = mix<C, P>(kit<P>({ v: sum() }), { engine });
  m.sync(0);
  for (const patch of patches) m.cue({ patch: patch as never, subjects: cells, loop: true });
  return m;
};
type Made = ReturnType<typeof make>;

/** Reads `v` from the GPU and compares each subject with the CPU mix `c`. */
async function compare(device: GpuDevice, g: Made, c: Made, what: string) {
  const ch = gpuOf(g).channel('v');
  if (ch === null) throw new Error('v is not on the GPU');
  const got = await readBack(device, ch.buffer, ch.offset, cells.length * 4);
  cells.forEach((s, i) => {
    close(got[i] as number, c.probe(s).v, `${what} subject ${i}`);
  });
}

async function agree(device: GpuDevice, patches: Voice[], times: number[]) {
  const g = make(gpu({ device }), patches);
  const c = make(mixer, patches);
  const side = gpuOf(g);
  side.subjects(cells, (s) => ({ x: s.x, y: s.y }));
  g.sync(1);
  side.channel('v');
  await side.ready;
  for (const t of times) {
    g.sync(t);
    c.sync(t);
    await compare(device, g, c, `t=${t}`);
  }
}

test('tables: a bitmap and a row map read at a shifted position', async (d) => {
  await agree(d, [move.with({ bitmap, rows })], [100, 250, 500, 900]);
});

test('tables: out-of-range reads are 0', async (d) => {
  await agree(d, [reach.with({ bitmap })], [10]);
});

test('tables: two voices with different tables in one frame', async (d) => {
  await agree(d, [reach.with({ bitmap }), reach.with({ bitmap: bitmap.map((v) => 1 - v) })], [10]);
});

test('tables: authored names and nested fields leave each voice’s bindings intact', async (d) => {
  const paired = shaderPatch<C, P, { gain: number; scale: number }, 'grid'>(1000, {
    params: { gain: 'f32', scale: 'f32' },
    tables: { grid: { width: 1, height: 1 } },
    helpers: `
      struct Point { x: f32 }
      struct Sample { subject: Point }
      fn blits_table(x: f32, y: f32) -> f32 { return x + y; }
      fn params_scale() -> f32 { return 2.0; }
    `,
    wgsl: `{
      let base = 0u;
      let params_gain = 2.0 * params.gain;
      let named = Sample(Point(1.0));
      out.v = table_grid(base, 0) + blits_table(1.0, 2.0) + params_gain
        + params.scale * params_scale() + named.subject.x;
    }`,
    at: (_phase, _cell, _s, p) => ({ v: p.grid(0, 0) + 3 + 2 * p.gain + 2 * p.scale + 1 }),
    writes: ['v'],
  });
  await agree(
    d,
    [paired.with({ gain: 1, scale: 2, grid: [7] }), paired.with({ gain: 3, scale: 4, grid: [11] })],
    [10],
  );
});

test('tables: new contents reach the GPU without a recompile', async (device) => {
  let compiles = 0;
  const raw = device.createComputePipelineAsync.bind(device);
  device.createComputePipelineAsync = (desc) => {
    compiles++;
    return raw(desc);
  };
  try {
    const g = make(gpu({ device }), []);
    const c = make(mixer, []);
    const first = [g, c].map((m) =>
      m.cue({ patch: reach.with({ bitmap }) as never, subjects: cells, loop: true }),
    );
    const side = gpuOf(g);
    side.subjects(cells, (s) => ({ x: s.x, y: s.y }));
    g.sync(10);
    c.sync(10);
    side.channel('v');
    await side.ready;
    await compare(device, g, c, 'first contents');
    const before = compiles;
    if (before === 0) throw new Error('the kernel never compiled');
    const next = bitmap.map((v) => v + 2);
    for (const [k, m] of [g, c].entries()) {
      first[k]?.fade();
      m.cue({ patch: reach.with({ bitmap: next }) as never, subjects: cells, loop: true });
    }
    g.sync(2000);
    c.sync(2000);
    await compare(device, g, c, 'new contents');
    await side.ready;
    if (compiles !== before) throw new Error(`recompiled ${compiles - before} times`);
  } finally {
    device.createComputePipelineAsync = raw;
  }
});

test('tables: Unicode bindings, scoped helpers, and f32 scalar coordinates', async (device) => {
  type Cell = { posición: number };
  type Pose = { 速度: number };
  const cell = { posición: 2 };
  const patch = shaderPatch<Cell, Pose, { índice: number; gain: number }, '地図'>(1000, {
    fields: { posición: 'f32' },
    params: { índice: 'f32', gain: 'f32' },
    tables: { 地図: { width: 4, height: 1 } },
    helpers: `
      struct Sample { @location(0) @interpolate(flat) index: u32 }
      const e3 = 2.0;
      const base = 3.0;
      fn f(x: f32) -> f32 { return x; }
      fn flat() -> u32 { return 2u; }
      fn params(gain: f32) -> f32 { return gain; }
    `,
    wgsl: `out.速度 = subject.posición + table_地図(params.índice, 0.0) + f(1.0f)
      + e3 + 1e3 + 0x1.fp+2 + base + f32(Sample(flat()).index)
      + f32(table_地図(0.0, 0.0) > params(params.gain));`,
    at: (_p, c, _s, p) => ({
      速度:
        c.posición +
        p.地図(p.índice, 0) +
        1 +
        2 +
        1000 +
        7.75 +
        3 +
        2 +
        Number(p.地図(0, 0) > p.gain),
    }),
    writes: ['速度'],
  }).with({ índice: 0.6 / 0.2, gain: 0.1, 地図: [0.1, 10, 20, 30] });
  const m = mix<Cell, Pose>(kit({ 速度: sum() }), { engine: gpu({ device }) });
  const side = gpuOf(m);
  m.sync(0);
  m.cue({ patch, subjects: [cell] });
  side.subjects([cell], (s) => s);
  side.channel('速度');
  await side.ready;
  const field = side.channel('速度');
  if (field === null) throw new Error('expected the Unicode channel on the GPU');
  const [got] = await readBack(device, field.buffer, field.offset, 4);
  close(got as number, m.probe(cell).速度, 'Unicode bindings and scoped helpers');
  m.close();
});

test(
  'tables: a runner can enable f16 before declaring its helpers',
  async () => {
    type Adapter = {
      features: ReadonlySet<string>;
      requestDevice(options: { requiredFeatures: string[] }): Promise<GpuDevice>;
    };
    const adapter = await (
      navigator as unknown as { gpu: { requestAdapter(): Promise<Adapter> } }
    ).gpu.requestAdapter();
    if (!adapter.features.has('shader-f16')) return;
    const device = await adapter.requestDevice({ requiredFeatures: ['shader-f16'] });
    const half = shaderPatch<C, P>(1000, {
      helpers: 'enable f16; fn half() -> f16 { return 0.5h; }',
      wgsl: 'out.v = f32(half());',
      at: () => ({ v: 0.5 }),
      writes: ['v'],
    });
    await agree(device, [half, half], [10]);
  },
  { browser: 'it asks the browser for a device of its own' },
);

test('tables: helper-owned settings and functions coexist with shader bindings', async (device) => {
  const shader = shaderPatch<C, P, { gain: number }, 'curve'>(1000, {
    params: { gain: 'f32' },
    tables: { curve: { width: 2, height: 1 } },
    helpers: `
      struct Settings { gain: f32 }
      fn curve_sum(x: f32, y: f32) -> f32 { return x + y; }
      fn apply(params: Settings) -> f32 { return curve_sum(params.gain, 1.0); }
    `,
    wgsl: `let texture_mask = phase;
      out.v = apply(Settings(params.gain)) + table_curve(select(0, 1, texture_mask < 0.5), 0);`,
    at: (phase, _cell, _s, p) => ({ v: p.gain + 1 + p.curve(phase < 0.5 ? 1 : 0, 0) }),
    writes: ['v'],
  });
  await agree(device, [shader.with({ gain: 4, curve: [11, 22] })], [250, 750]);
});

test('tables: local names, grouped receivers, and helper-owned params survive binding', async (device) => {
  const source = `// the result follows\u2028let blits_table = 0.0;
    let blits_table_ = 1.0;
    let point: subject = subject(((subject)).x);
    if ((params).var < 2.0 && 3.0 > (subject).x) {
      (out).v = apply((params).var) + factor() + point.value + table_grid(blits_table, blits_table_);
    } else {
      (out).v = 0.0;
    }`;
  for (const mode of ['const', 'private', 'function']) {
    const settings =
      mode === 'const'
        ? 'const params = Settings(0.25); fn factor() -> f32 { return params.gain; }'
        : mode === 'private'
          ? 'var<private> params: Settings; fn factor() -> f32 { params = Settings(0.25); return params.gain; }'
          : 'fn factor() -> f32 { var<function> params = Settings(0.25); return params.gain; }';
    const p = shaderPatch<C, P, { var: number }, 'grid'>(1000, {
      fields: { x: 'f32' },
      params: { var: 'f32' },
      tables: { grid: { width: 1, height: 2 } },
      helpers: `struct subject { value: f32 } struct Settings { gain: f32 }
        fn apply(x: f32) -> f32 { return 2.0 * x; } ${settings}`,
      wgsl: source,
      at: (_phase, c, _s, x) => ({
        v: x.var < 2 && c.x < 3 ? x.var * 2 + 0.25 + c.x + x.grid(0, 1) : 0,
      }),
      writes: ['v'],
    }).with({ var: 1.5, grid: [4, 9] });
    await agree(device, [p], [10]);
  }
});

test('tables: a local or a helper named f32 leaves the casts of a table call alone', async (device) => {
  const read = (wgsl: string, helpers: string, more: number) =>
    shaderPatch<C, P, None, 'grid'>(1000, {
      tables: { grid: { width: 2, height: 1 } },
      helpers,
      wgsl,
      at: (phase, _c, _s, p) => ({ v: p.grid(phase * 2, 0) + more }),
      writes: ['v'],
    }).with({ grid: [3, 7] });
  const odd = read('let f32 = phase * 2.0; out.v = table_grid(f32, 0);', '', 0);
  const both = read(
    'let blits_number = 1.0; let f32 = phase * 2.0; out.v = table_grid(f32, 0) + blits_number;',
    '',
    1,
  );
  const hidden = read(
    'let blits_table = 1.0; out.v = table_grid(phase * 2.0, 0) + blits_table;',
    '',
    1,
  );
  const helper = read(
    'out.v = table_grid(phase * 2.0, 0) + two().x;',
    'alias f32 = i32; fn two() -> vec4f { let t: f32 = 2; return vec4f(vec4i(t)); }',
    2,
  );
  const plain = read('out.v = table_grid(phase * 2.0, 0);', '', 0);
  await agree(device, [odd, both, hidden, helper, plain], [250, 750]);
});

test('tables: patches whose overrides have one id fold together', async (device) => {
  const patch = (helpers: string, v: number) =>
    shaderPatch<C, P>(1000, {
      helpers,
      wgsl: 'out.v = gain;',
      at: () => ({ v }),
      writes: ['v'],
    });
  const patches = [
    patch('@id(1) override gain: f32 = 1.0;', 1),
    patch('@id(1) override gain: f32 = 2.0;', 2),
    patch('const at = 1; @ id ( (at) , )override gain: f32 = 4.0;', 4),
  ];
  await agree(device, patches, [10]);
});

test('tables: combines patches with different controls for a module diagnostic', async (device) => {
  const patch = (severity: 'off' | 'warning', v: number) =>
    shaderPatch<C, P>(1000, {
      helpers: `diagnostic(${severity}, derivative_uniformity); fn read() -> f32 { return ${v}.0; }`,
      wgsl: 'out.v = read();',
      at: () => ({ v }),
      writes: ['v'],
    });
  await agree(device, [patch('warning', 2), patch('off', 1)], [10]);
});
