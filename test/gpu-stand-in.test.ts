import { createHistory } from '@weasel-js/history';
import { describe, expect, it, vi } from 'vitest';
import { Col, ROW } from '../src/gpu/columns.js';
import { gpu, gpuOf } from '../src/gpu/engine.js';
import { shaderPatch } from '../src/gpu/shader-patch.js';
import {
  angle,
  color,
  kit,
  mix,
  overlay,
  patch,
  type Setting,
  screen,
  spring,
  sum,
  vec,
} from '../src/index.js';
import { motionOf } from '../src/values/motion/motion.js';
import { fakeDevice } from './gpu-device.js';

interface C {
  x: number;
}
interface P {
  y: number;
}
const cells: C[] = [{ x: 0 }, { x: 1 }];

/** A gpu mix folding a spring on a compiled kernel, its device holding every later compile. */
async function compiled(maxDt?: number, reduce?: () => boolean) {
  const d = fakeDevice({ compile: 'held' });
  const m = mix<C, P>(kit<P>({ y: sum() }), {
    engine: gpu({ device: d.device }),
    ...(maxDt === undefined ? {} : { maxDt }),
    ...(reduce === undefined ? {} : { reduce }),
  });
  m.sync(0);
  m.cue({ patch: spring<C, P>('y', { to: (c) => c.x }), subjects: cells });
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  side.channel('y');
  d.compiled();
  await side.ready;
  m.sync(16);
  expect(side.channel('y')).not.toBeNull();
  return { d, m, side };
}

const runnerOf = (table: Float32Array, k: number) => table[k * ROW + Col.SHADER];

describe('gpu stand-in kernel', () => {
  it('folds a shader patch it lacks from its at while the new kernel compiles, flagging where at gives nothing', async () => {
    const { d, m, side } = await compiled();
    const wave = shaderPatch<C, P>(1000, {
      wgsl: 'out.y = phase;',
      at: (phase, c) => (c.x > 0 ? {} : { y: phase }),
      writes: ['y'],
    });
    m.cue({ patch: wave, subjects: cells, loop: true });
    m.sync(266);
    expect(side.channel('y')).not.toBeNull();
    expect(runnerOf(d.written('table') as Float32Array, 1)).toBe(0);
    expect(Array.from(d.written('persub') as Float32Array)).toEqual([1, 0.25, 0, 0]);
    d.compiled();
    await side.ready;
    m.sync(282);
    expect(side.channel('y')).not.toBeNull();
    expect(runnerOf(d.written('table') as Float32Array, 1)).not.toBe(0);
  });

  it('leaves a due motion change pending when the only stand-in cannot host its shader', async () => {
    const d = fakeDevice({ compile: 'held' });
    // Room for 15 subjects' motion rows of 12 floats, and too little left to host the shader for 14.
    Object.assign(d.device, { limits: { maxStorageBufferBindingSize: 752 } });
    const subjects = Array.from({ length: 14 }, (_, x) => ({ x }));
    const first = subjects[0] as C;
    const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
    const newcomer = { x: 14 };
    const from = vi.fn(() => 0);
    const p = spring<C, P>('y', { from, to: 10 });
    const side = gpuOf(m);
    side.subjects(subjects, () => ({}));
    m.sync(0);
    const h = m.cue({ patch: p, subjects: [...subjects, newcomer] });
    m.probe(first);
    side.channel('y');
    d.compiled();
    await side.ready;
    m.sync(16);
    expect(side.channel('y')).not.toBeNull();

    const motion = motionOf<C>(p);
    const slot = motion?.known(first);
    if (motion === undefined || slot === undefined) throw new Error('motion was not met');
    const before = motion.latest(slot);
    h.to(first, 40, 100);
    m.cue({
      patch: shaderPatch<C, P>(1000, {
        wgsl: 'out.y = phase;',
        at: (phase) => ({ y: phase }),
        writes: ['y'],
      }),
      subjects,
      loop: true,
    });
    from.mockClear();
    side.subjects([...subjects, newcomer], () => ({}));
    m.sync(100);
    expect(side.channel('y')).toBeNull();
    expect(motion.latest(slot)).toEqual(before);
    expect(from).not.toHaveBeenCalledWith(newcomer);

    d.compiled();
    await side.ready;
    expect(side.channel('y')).not.toBeNull();
    expect(motion.latest(slot)).not.toEqual(before);
    expect(from).toHaveBeenCalledWith(newcomer);
  });

  it('stands in with a kernel that compiled but never folded', async () => {
    const d = fakeDevice({ compile: 'held' });
    const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
    m.sync(0);
    m.cue({ patch: spring<C, P>('y', { to: (c) => c.x }), subjects: cells });
    const side = gpuOf(m);
    side.subjects(cells, () => ({}));
    side.channel('y');
    d.compiled();
    await side.ready;
    const wave = shaderPatch<C, P>(1000, {
      wgsl: 'out.y = phase;',
      at: (phase) => ({ y: phase }),
      writes: ['y'],
    });
    m.cue({ patch: wave, subjects: cells, loop: true });
    m.sync(16);
    expect(side.channel('y')).not.toBeNull();
  });

  it('tries a narrower stand-in when the wider one cannot host its voices', async () => {
    type Values = { x: number; y: number; z: number };
    const d = fakeDevice({ compile: 'held' });
    Object.assign(d.device, { limits: { maxStorageBufferBindingSize: 512 } });
    const cells = Array.from({ length: 40 }, (_, i) => ({ x: i }));
    const m = mix<C, Values>(kit<Values>({ x: sum(), y: sum(), z: sum() }), {
      engine: gpu({ device: d.device }),
    });
    const side = gpuOf(m);
    side.subjects(cells, () => ({}));
    m.sync(0);
    const y = m.cue({ patch: patch<C, Values>(1000, () => ({ y: 1 }), { writes: ['y'] }) });
    const z = m.cue({ patch: patch<C, Values>(1000, () => ({ z: 1 }), { writes: ['z'] }) });
    side.channel('x');
    d.compiled();
    await side.ready;

    y.fade({ over: 0 });
    m.sync(16);
    side.channel('x');
    d.compiled();
    await side.ready;

    z.fade({ over: 0 });
    const at = vi.fn(() => ({ y: 1 }));
    m.cue({
      patch: shaderPatch<C, Values>(1000, {
        wgsl: 'out.y = 1.0;',
        at,
        writes: ['y'],
      }),
    });
    m.sync(32);
    expect(side.channel('x')).not.toBeNull();
    expect(side.channel('y')).toBeNull();
    expect(at).not.toHaveBeenCalled();
    expect(side.reasons()).toEqual([
      {
        voice: undefined,
        channels: ['y', 'z'],
        why: 'the GPU kernel is compiling and no stand-in can fold these channels',
      },
    ]);
  });

  it('waits where the new voice staggers', async () => {
    const { m, side } = await compiled();
    const wave = shaderPatch<C, P>(1000, {
      wgsl: 'out.y = phase;',
      at: (phase) => ({ y: phase }),
      writes: ['y'],
    });
    m.cue({ patch: wave, subjects: cells, loop: true, stagger: (c) => c.x * 100 });
    m.sync(266);
    expect(side.channel('y')).toBeNull();
    expect(side.reasons()).toEqual([
      {
        voice: undefined,
        channels: ['y'],
        why: 'the GPU kernel is compiling and no stand-in can fold these channels',
      },
    ]);
  });

  it('continues folding on a stand-in after the new shader rejects', async () => {
    const { d, m, side } = await compiled();
    const rejected = new Error('invalid shader');
    d.device.createComputePipelineAsync = async () => {
      throw rejected;
    };
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      m.cue({
        patch: shaderPatch<C, P>(1000, {
          wgsl: 'out.y = broken;',
          at: () => ({ y: 2 }),
          writes: ['y'],
        }),
        subjects: cells,
      });
      m.sync(20);
      expect(side.channel('y')).not.toBeNull();
      await expect(side.ready).rejects.toBe(rejected);
      expect(side.channel('y')).not.toBeNull();
      expect(side.reasons()).toEqual([]);
    } finally {
      error.mockRestore();
      m.close();
    }
  });

  it('explains channels left on the CPU after a rejected compilation', async () => {
    const { device } = fakeDevice();
    const rejected = new Error('invalid shader');
    device.createComputePipelineAsync = async () => {
      throw rejected;
    };
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device }) });
      const side = gpuOf(m);
      side.subjects(cells, () => ({}));
      m.sync(0);
      expect(side.channel('y')).toBeNull();
      await expect(side.ready).rejects.toBe(rejected);
      expect(side.channel('y')).toBeNull();
      expect(side.reasons()).toEqual([
        {
          voice: undefined,
          channels: ['y'],
          why: 'the GPU kernel did not compile',
        },
      ]);
    } finally {
      error.mockRestore();
    }
  });

  it('warns once of a key the hosted at returns outside its writes', async () => {
    const { m, side } = await compiled();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const wave = shaderPatch<C, P>(1000, {
      wgsl: 'out.y = phase;',
      at: (phase) => ({ y: phase, why: phase }) as P,
      writes: ['y'],
    });
    m.cue({ patch: wave, subjects: cells, loop: true, name: 'wave' });
    m.sync(266);
    m.sync(282);
    expect(side.channel('y')).not.toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toMatch(/wave's patch returns why from at\(\)/);
    warn.mockRestore();
  });
});

it('samples only reached and audible subjects with their effective shader weight', async () => {
  const { d, m, side } = await compiled();
  const reached = { x: 0 };
  const muted = { x: 1 };
  const excluded = { x: 2 };
  side.subjects([reached, muted, excluded], () => ({}));
  side.channel('y');
  d.compiled();
  await side.ready;
  const at = vi.fn((_phase: number, _c: C, setting: { weight: number }) => ({ y: setting.weight }));
  m.cue({
    patch: shaderPatch<C, P>(1000, {
      wgsl: 'out.y = 1.0;',
      at,
      writes: ['y'],
    }),
    target: (c) => c !== excluded,
    weight: (c) => (c === reached ? 0.5 : 0),
  });
  m.sync(32);
  expect(side.channel('y')).not.toBeNull();
  expect(at.mock.calls.map(([, c, s]) => [c, s.weight])).toEqual([[reached, 0.5]]);
  expect(Array.from(d.written('persub') as Float32Array)).toEqual([1, 0.5, 0, 0, 0, 0]);
});

it('keeps unrelated channels when a stand-in shader requires state', async () => {
  const init = vi.fn(() => 1);
  const d = fakeDevice({ compile: 'held' });
  const m = mix<C, { x: number; y: number }>(kit({ x: sum(), y: sum() }), {
    engine: gpu({ device: d.device }),
  });
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  m.sync(0);
  side.channel('y');
  d.compiled();
  await side.ready;
  m.cue({
    patch: shaderPatch<C, { x: number; y: number }>(1000, {
      wgsl: 'out.x = 1.0;',
      at: (_time, _subject, s) => ({ x: (s as Setting<void, unknown>).keep(m, init) }),
      writes: ['x'],
    }),
  });
  m.sync(16);
  expect(side.channel('x')).toBeNull();
  expect(side.channel('y')).not.toBeNull();
  expect(init).not.toHaveBeenCalled();
  m.probe(cells[0] as C);
  expect(init).toHaveBeenCalledTimes(1);
});

function fullSizeShader(width: number) {
  return shaderPatch<C, P, Record<never, never>, 'values'>(1000, {
    wgsl: 'out.y = table_values(0.0, 0.0);',
    tables: { values: { width, height: 1 } },
    at: () => ({ y: 1 }),
    writes: ['y'],
  }).with({ values: new Float32Array(width).fill(1) });
}

it('does not bind an oversized values buffer while hosting a shader', async () => {
  const d = fakeDevice({ compile: 'held' });
  Object.assign(d.device, { limits: { maxStorageBufferBindingSize: 512 } });
  const m = mix<C, P>(kit({ y: sum() }), { engine: gpu({ device: d.device }) });
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  m.sync(0);
  m.cue({ patch: fullSizeShader(128) });
  side.channel('y');
  d.compiled();
  await side.ready;
  expect(side.channel('y')).not.toBeNull();
  const at = vi.fn(() => ({ y: 1 }));
  m.cue({ patch: shaderPatch<C, P>(1000, { wgsl: 'out.y = 1.0;', at, writes: ['y'] }) });
  m.sync(16);
  expect(side.channel('y')).toBeNull();
  expect(at).not.toHaveBeenCalled();
});

it('keeps a staggered shader on the CPU when its fade curve exceeds the values budget', async () => {
  const d = fakeDevice();
  Object.assign(d.device, { limits: { maxStorageBufferBindingSize: 512 } });
  const m = mix<C, P>(kit({ y: sum() }), { engine: gpu({ device: d.device }) });
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  m.sync(0);
  m.cue({
    patch: fullSizeShader(124),
    subjects: cells,
    stagger: (c) => c.x * 100,
    fade: { in: 100, ease: 'ease-in' },
  });
  expect(side.channel('y')).toBeNull();
  await side.ready;
  expect(side.channel('y')).toBeNull();
  expect(side.reasons()[0]?.why).toContain('values buffer past the largest the device binds');
});

it('supplies the capped time since a hosted subject last sampled', async () => {
  let reduce = false;
  const { m, side } = await compiled(10, () => reduce);
  const gaps: number[] = [];
  m.cue({
    patch: shaderPatch<C, P>(1000, {
      wgsl: 'out.y = phase;',
      at: (phase, _subject, s) => {
        gaps.push(s.dt);
        return { y: phase };
      },
      writes: ['y'],
    }),
    subjects: cells,
  });
  m.sync(16);
  expect(side.channel('y')).not.toBeNull();
  m.sync(32);
  expect(side.channel('y')).not.toBeNull();
  reduce = true;
  m.sync(48);
  expect(side.channel('y')).not.toBeNull();
  expect(gaps).toEqual([0, 0, 10, 10, Infinity, Infinity]);
});

it('hosts one-axis vectors and reads inherited channel getters', async () => {
  type Values = { rotation: [number]; optional: number; empty: [] };
  class Layer {
    rotation: [number] = [45];
    get optional(): number {
      return 2;
    }
  }
  const d = fakeDevice({ compile: 'held' });
  const m = mix<C, Values>(
    kit<Values>({ rotation: vec([angle()]), optional: sum(), empty: vec(0, sum()) }),
    {
      engine: gpu({ device: d.device }),
    },
  );
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  m.sync(0);
  side.channel('rotation');
  d.compiled();
  await side.ready;
  m.cue({
    patch: shaderPatch<C, Values>(1000, {
      wgsl: 'out.rotation = 45.0; out.optional = 2.0;',
      at: (_, cell) => (cell.x === 0 ? { rotation: [45], optional: 2 } : new Layer()),
      writes: ['rotation', 'optional'],
    }),
  });
  m.sync(16);
  expect(side.channel('rotation')).not.toBeNull();
  expect(side.channel('optional')).not.toBeNull();
  expect(side.channel('empty')).toBeNull();
  expect(Array.from(d.written('persub') as Float32Array)).toEqual([1, 45, 1, 2, 1, 45, 1, 2]);
});

it('folds when an uninitialized motion cannot reach any registered subject', async () => {
  const { m, side } = await compiled();
  m.cue({ patch: spring<C, P>('y', { from: 0, to: 1 }), subjects: [{ x: 2 }] });
  m.sync(32);
  expect(side.channel('y')).not.toBeNull();
});

it('tries a narrower cached kernel when the wider stand-in has too many roles', async () => {
  type Values = { x: number; y: number };
  const d = fakeDevice({ compile: 'held' });
  const m = mix<C, Values>(kit<Values>({ x: sum(), y: sum() }), {
    engine: gpu({ device: d.device }),
  });
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  m.sync(0);
  const cpu = m.cue({ patch: patch<C, Values>(1000, () => ({ y: 1 }), { writes: ['y'] }) });
  side.channel('x');
  d.compiled();
  await side.ready;
  expect(side.channel('x')).not.toBeNull();
  cpu.fade({ over: 0 });
  m.sync(16);
  side.channel('x');
  d.compiled();
  await side.ready;
  expect(side.channel('y')).not.toBeNull();
  const x = shaderPatch<C, Values>(1000, {
    wgsl: 'out.x = 1.0;',
    at: () => ({ x: 1 }),
    writes: ['x'],
  });
  const y = shaderPatch<C, Values>(1000, {
    wgsl: 'out.y = 1.0;',
    at: () => {
      throw new Error('unusable stand-in sampled y');
    },
    writes: ['y'],
  });
  m.cue({ patch: x, role: 'x' });
  for (let i = 0; i < 8; i++) m.cue({ patch: y, role: `y${i}` });
  m.sync(32);
  expect(side.channel('x')).not.toBeNull();
  expect(side.channel('y')).toBeNull();
});

it('keeps future changes pending while a staggered arc shows its first frame', async () => {
  const d = fakeDevice();
  const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
  const cell = { x: 1 };
  const subjects = [cell];
  const active = spring<C, P>('y', { from: 0, to: 10 });
  const enter = shaderPatch<C, P>(100, {
    wgsl: 'out.y = 1.0;',
    at: () => ({ y: 1 }),
    writes: ['y'],
  });
  const side = gpuOf(m);
  side.subjects(subjects, () => ({}));
  m.sync(0);
  m.arc({
    enter: { patch: enter, subjects },
    active: { patch: active, subjects, stagger: () => -50 },
    hold: 300,
    blend: 40,
  });
  m.sync(90);
  side.channel('y');
  await side.ready;
  expect(side.channel('y')).not.toBeNull();
  // A fold does not number a subject; a probe does.
  m.probe(cell);
  const motion = motionOf<C>(active);
  const slot = motion?.known(cell);
  if (motion === undefined || slot === undefined) throw new Error('motion was not met');
  const before = motion.latest(slot);
  active.to(cell, 40, 25);
  m.sync(95);
  expect(side.channel('y')).not.toBeNull();
  expect(motion.latest(slot)).toEqual(before);
});

it('skips a cached kernel whose subject fields no longer fit', async () => {
  const d = fakeDevice({ compile: 'held' });
  Object.assign(d.device, { limits: { maxStorageBufferBindingSize: 512 } });
  const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu(d) });
  const side = gpuOf(m);
  const wide = shaderPatch<C, P>(1000, {
    fields: { x: 'f32', a: 'f32', b: 'f32', c: 'f32', d: 'f32', e: 'f32', f: 'f32', g: 'f32' },
    wgsl: 'out.y = subject.x;',
    at: (_, c) => ({ y: c.x }),
    writes: ['y'],
  });
  side.subjects(cells, (c) => ({ ...c, a: 0, b: 0, c: 0, d: 0, e: 0, f: 0, g: 0 }));
  m.sync(0);
  const old = m.cue({ patch: wide });
  side.channel('y');
  d.compiled();
  await side.ready;
  expect(side.channel('y')).not.toBeNull();
  old.fade({ over: 0 });
  const grown = Array.from({ length: 32 }, (_, x) => ({ x }));
  side.subjects(grown, (c) => ({ ...c, a: 0, b: 0, c: 0, d: 0, e: 0, f: 0, g: 0 }));
  m.cue({
    patch: shaderPatch<C, P>(1000, {
      wgsl: 'out.y = 1.0;',
      at: () => ({ y: 1 }),
      writes: ['y'],
    }),
  });
  m.sync(16);
  expect(side.channel('y')).toBeNull();
  d.compiled();
  await side.ready;
  expect(side.channel('y')).not.toBeNull();
  m.close();
});

it('shares the clock of silent weight reads between hosted folds and CPU probes', async () => {
  const { m, side } = await compiled();
  const samples: number[] = [];
  let weight = 1;
  m.cue({
    patch: shaderPatch<C, P>(1000, {
      wgsl: 'out.y = 1.0;',
      at: (_u, c, s) => {
        if (c === cells[0]) samples.push(s.dt);
        return { y: 1 };
      },
      writes: ['y'],
    }),
    weight: () => weight,
  });
  expect(side.channel('y')).not.toBeNull();
  weight = 0;
  m.sync(32);
  expect(side.channel('y')).not.toBeNull();
  weight = 1;
  m.sync(48);
  expect(side.channel('y')).not.toBeNull();
  m.sync(64);
  m.probe(cells[0] as C);
  expect(samples).toEqual([0, 16, 16]);
});

it('continues hosted time from a CPU probe of a sharing voice', async () => {
  const { m, side } = await compiled();
  const samples: number[] = [];
  m.cue({
    patch: shaderPatch<C, P>(1000, {
      wgsl: 'out.y = 1.0;',
      at: (_u, c, s) => {
        if (c === cells[0]) samples.push(s.dt);
        return { y: 1 };
      },
      writes: ['y'],
    }),
  });
  m.sync(32);
  m.probe(cells[0] as C);
  m.sync(48);
  expect(side.channel('y')).not.toBeNull();
  expect(samples).toEqual([16, 16]);
});

it('restores a hosted subject clock when seeking back across a drop', async () => {
  const d = fakeDevice({ compile: 'held' });
  const m = mix<C, P>(kit({ y: sum() }), {
    engine: gpu(d),
    history: { ms: 500, tape: createHistory },
  });
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  m.sync(0);
  side.channel('y');
  d.compiled();
  await side.ready;
  const samples: number[] = [];
  m.cue({
    patch: shaderPatch<C, P>(1000, {
      wgsl: 'out.y = 1.0;',
      at: (_u, c, s) => {
        if (c === cells[0]) samples.push(s.dt);
        return { y: 1 };
      },
      writes: ['y'],
    }),
  });
  for (const t of [20, 40]) {
    m.sync(t);
    expect(side.channel('y')).not.toBeNull();
  }
  m.sync(50);
  m.drop(cells[0] as C);
  m.sync(60);
  expect(side.channel('y')).not.toBeNull();
  m.seek(45);
  expect(side.channel('y')).not.toBeNull();
  expect(samples).toEqual([20, 20, 60, 25]);
  m.close();
});

it.each([overlay, screen])('hosts a folded ink pose on a color blend channel', async (rule) => {
  type Values = { c: number[] };
  const d = fakeDevice({ compile: 'held' });
  const m = mix<C, Values>(kit({ c: color(rule()) }), { engine: gpu(d) });
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  m.sync(0);
  side.channel('c');
  d.compiled();
  await side.ready;
  m.cue({
    patch: shaderPatch<C, Values>(1000, {
      wgsl: 'out.c = array<f32, 4>(0.5, 0.0, 0.0, 1.0);',
      at: () => ({ c: [0.5, 0, 0, 0, 1] }),
      writes: ['c'],
    }),
  });
  m.sync(16);
  expect(side.channel('c')).not.toBeNull();
  expect(Array.from(d.written('persub') as Float32Array)).toEqual([
    1, 0.5, 0, 0, 1, 1, 0.5, 0, 0, 1,
  ]);
  m.close();
});

it('restores hosted shader time onto the sampled grid before a seek listener folds', async () => {
  const d = fakeDevice({ compile: 'held' });
  const m = mix<C, P>(kit({ y: sum() }), {
    engine: gpu(d),
    history: { ms: 1000, tape: createHistory },
    grid: 100,
  });
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  m.sync(0);
  side.channel('y');
  d.compiled();
  await side.ready;
  let dt = Number.NaN;
  m.cue({
    patch: shaderPatch<C, P>(1000, {
      wgsl: 'out.y = 1.0;',
      at: (_p, _c, s) => {
        dt = s.dt;
        return { y: 1 };
      },
      writes: ['y'],
    }),
    loop: true,
  });
  for (const at of [100, 200, 300, 400]) {
    m.sync(at);
    if (at >= 300) expect(side.channel('y')).not.toBeNull();
  }
  let soughtDt = Number.NaN;
  m.onSeek(() => {
    side.channel('y');
    soughtDt = dt;
  });
  m.seek(250);
  expect(soughtDt).toBe(0);
  m.sync(450);
  side.channel('y');
  expect(dt).toBe(100);
  m.close();
});

it('stops hosted samples for a registration replaced by its first row', async () => {
  const { m, side } = await compiled();
  const [a, b, c] = [{ x: 0 }, { x: 1 }, { x: 2 }];
  const seen: C[] = [];
  side.subjects([a, b], () => ({}));
  m.cue({
    patch: shaderPatch<C, P>(100, {
      wgsl: 'out.y = phase;',
      at: (phase, subject) => {
        seen.push(subject);
        if (subject === a) side.subjects([c], () => ({}));
        return { y: phase };
      },
      writes: ['y'],
    }),
  });
  m.sync(32);
  expect(side.channel('y')).not.toBeNull();
  expect(seen).toContain(c);
  expect(seen).not.toContain(b);
  m.close();
});
