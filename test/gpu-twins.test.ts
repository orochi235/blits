import { afterEach, describe, expect, it, vi } from 'vitest';
import { gpu, gpuOf } from '../src/gpu/engine.js';
import { shaderPatch } from '../src/gpu/shader-patch.js';
import { Twins } from '../src/gpu/twins.js';
import type { GpuBuffer } from '../src/gpu/webgpu.js';
import { input, kit, level, mix, patch, spring, sum } from '../src/index.js';
import { fakeDevice } from './gpu-device.js';

interface C {
  x: number;
}
interface P {
  y: number;
}

/** A gpu mix folding a spring on four cells, its first fold made at 16 and checked against the CPU. */
async function first() {
  const d = fakeDevice();
  const made: GpuBuffer[] = [];
  const create = d.device.createBuffer.bind(d.device);
  d.device.createBuffer = (desc) => {
    const b = create(desc);
    if (desc.label === 'blits gpu twins') made.push(b);
    return b;
  };
  const dispatched = () => d.log.filter((l) => l === 'dispatch').length;
  const cells = Array.from({ length: 4 }, (_, x) => ({ x }));
  const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
  m.sync(0);
  m.cue({ patch: spring<C, P>('y', { to: (c) => c.x }), subjects: cells });
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  side.channel('y');
  await side.ready;
  m.sync(16);
  side.channel('y');
  return { d, m, side, dispatched, twin: made[0] };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('twin checks', () => {
  it("leave a spring's first fold standing for the rest of its frame", async () => {
    const { side, dispatched } = await first();
    expect(dispatched()).toBe(1);
    side.channel('y');
    expect(dispatched()).toBe(1);
  });

  it('destroy the staging buffer of a map the device refuses', async () => {
    const { d } = await first();
    d.refuse();
    await new Promise((r) => setTimeout(r, 0));
    expect(d.destroyed).toContain('twins');
  });

  it('retries a refused map after another fold', async () => {
    const { d, m, side } = await first();
    d.refuse();
    await d.settle();
    m.sync(32);
    const retry = side.read('y');
    expect(d.made('twins')).toBe(2);
    await d.settle();
    await retry;
    m.sync(48);
    const next = side.read('y');
    expect(d.made('twins')).toBe(3);
    await d.settle();
    await next;
    m.sync(64);
    side.channel('y');
    expect(d.made('twins')).toBe(3);
    m.close();
  });

  it('checks every subject in a small list and names each discrepant runner', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const d = fakeDevice();
    d.onDispatch((out) => {
      out.fill(1);
      out[3] = Number.NaN;
      out[7] = Number.POSITIVE_INFINITY;
    });
    type Pose = { y: number; z: number };
    const cells = Array.from({ length: 4 }, (_, x) => ({ x }));
    const m = mix<C, Pose>(kit<Pose>({ y: sum(), z: sum() }), {
      engine: gpu({ device: d.device }),
    });
    m.sync(0);
    const y = shaderPatch<C, Pose>(1000, {
      wgsl: 'out.y = 1.0;',
      at: () => ({ y: 1 }),
      writes: ['y'],
    });
    const z = shaderPatch<C, Pose>(1000, {
      wgsl: 'out.z = 1.0;',
      at: () => ({ z: 1 }),
      writes: ['z'],
    });
    m.cue({ patch: y, subjects: cells });
    m.cue({ patch: z, subjects: cells });
    const side = gpuOf(m);
    side.subjects(cells, () => ({}));
    side.channel('y');
    await side.ready;
    m.sync(16);
    side.channel('y');
    await d.settle();
    expect(warn).not.toHaveBeenCalled();
    m.sync(32);
    side.channel('y');
    await d.settle();
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/writing y gives NaN .*subject 3/));
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/writing z gives Infinity .*subject 3/),
    );
    m.close();
  });

  it('only steps live CPU state when the host probes it', async () => {
    const d = fakeDevice();
    type Pose = { y: number; z: number };
    const cell = { x: 1 };
    const m = mix<C, Pose>(kit<Pose>({ y: sum(), z: sum() }), {
      engine: gpu({ device: d.device }),
    });
    m.sync(0);
    const stateful = patch<C, Pose, { steps: number }>(
      1000,
      (_p, _s, s) => ({ z: s.state.steps }),
      {
        writes: ['z'],
        state: () => ({ steps: 0 }),
        step: (state) => {
          state.steps++;
        },
      },
    );
    m.cue({ patch: spring<C, Pose>('y', { to: 1 }), subjects: [cell] });
    m.cue({ patch: stateful, subjects: [cell] });
    expect(m.probe(cell).z).toBe(0);
    const side = gpuOf(m);
    side.subjects([cell], () => ({}));
    side.channel('y');
    await side.ready;
    m.sync(16);
    expect(side.channel('y')).not.toBeNull();
    expect(d.made('twins')).toBe(1);
    m.sync(32);
    expect(m.probe(cell).z).toBe(1);
    m.close();
    await d.settle();
  });

  it('report a check that throws once its map settles, rejecting nothing unhandled', async () => {
    const seen: unknown[] = [];
    const hear = (e: unknown) => seen.push(e);
    process.on('unhandledRejection', hear);
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const { d, twin } = await first();
      if (twin === undefined) throw new Error('no twin check was made');
      twin.getMappedRange = () => {
        throw new Error('the range is gone');
      };
      await d.settle();
      await new Promise((r) => setTimeout(r, 0));
      expect(d.destroyed).toContain('twins');
    } finally {
      process.off('unhandledRejection', hear);
    }
    expect(seen).toEqual([]);
    expect(error).toHaveBeenCalledWith(expect.stringMatching(/twin check .*the range is gone/));
  });
});

it('does not compare or warn after closing a pending twin check', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { d, m } = await first();
  m.close();
  expect(d.destroyed.filter((name) => name === 'twins')).toHaveLength(1);
  await d.settle();
  expect(d.destroyed.filter((name) => name === 'twins')).toHaveLength(1);
  expect(warn).not.toHaveBeenCalled();
});

it('checks a runner when it first contributes to a sampled subject', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const d = fakeDevice();
  const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
  const side = gpuOf(m);
  const weight = level<C>(0);
  m.sync(0);
  m.cue({
    patch: shaderPatch(1000, { wgsl: 'out.y = 9.0;', at: () => ({ y: 1 }), writes: ['y'] }),
    weight,
  });
  side.subjects([{ x: 0 }], () => ({}));
  side.channel('y');
  await side.ready;
  expect(side.channel('y')).not.toBeNull();
  await d.settle();
  expect(d.made('twins')).toBe(0);
  weight.set(1);
  expect(side.channel('y')).not.toBeNull();
  await d.settle();
  expect(d.made('twins')).toBe(1);
  expect(warn).not.toHaveBeenCalled();
  m.sync(16);
  side.channel('y');
  await d.settle();
  expect(warn).toHaveBeenCalledWith(expect.stringMatching(/runner and the patch's JS disagree/));
  m.close();
});

it.skipIf(globalThis.gc === undefined)(
  'releases a shared check when its transient contributor is collected',
  async () => {
    const twins = new Twins() as unknown as {
      checkOf(keys: readonly object[], name: string, alone: boolean): object;
    };
    const base = {};
    const own = twins.checkOf([base], 'y', true);
    const overlap = (transient: object) =>
      new WeakRef(twins.checkOf([base, transient], 'y', false));
    const gone = overlap({});
    for (let i = 0; i < 10; i++) {
      await new Promise<void>((resolve) => setImmediate(resolve));
      globalThis.gc?.();
    }
    expect(gone.deref()).toBeUndefined();
    expect(twins.checkOf([base], 'y', true)).toBe(own);
  },
);

it('accepts agreement after the first sample rounds across a discontinuity', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const d = fakeDevice();
  d.onDispatch((out) => out.fill(1));
  const cell = { x: 0 };
  const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu(d) });
  const side = gpuOf(m);
  m.sync(0);
  m.cue({
    patch: shaderPatch<C, P>(1000, {
      wgsl: 'out.y = select(-1.0, 1.0, phase >= 0.5);',
      at: (phase) => ({ y: phase >= 0.5 ? 1 : -1 }),
      writes: ['y'],
    }),
  });
  side.subjects([cell], () => ({}));
  side.channel('y');
  await side.ready;
  m.sync(499.999999);
  expect(side.channel('y')).not.toBeNull();
  await d.settle();
  expect(d.made('twins')).toBe(1);
  expect(warn).not.toHaveBeenCalled();
  m.sync(501);
  side.channel('y');
  await d.settle();
  expect(d.made('twins')).toBe(2);
  expect(warn).not.toHaveBeenCalled();
  m.close();
});

it('checks a second output once it can fold on the GPU', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const d = fakeDevice();
  d.onDispatch((out) => {
    out[0] = 1;
    out[1] = 9;
  });
  type Pose = { y: number; z: number };
  const cell = { x: 0 };
  const m = mix<C, Pose>(kit<Pose>({ y: sum(), z: sum() }), { engine: gpu(d) });
  const side = gpuOf(m);
  m.sync(0);
  m.cue({
    patch: shaderPatch<C, Pose>(1000, {
      wgsl: 'out.y = 1.0; out.z = 9.0;',
      at: () => ({ y: 1, z: 1 }),
      writes: ['y', 'z'],
    }),
  });
  const blocker = m.cue({
    patch: patch<C, Pose>(1000, () => ({ z: 2 }), { writes: ['z'] }),
  });
  side.subjects([cell], () => ({}));
  side.channel('y');
  await side.ready;
  m.sync(16);
  expect(side.channel('y')).not.toBeNull();
  expect(side.channel('z')).toBeNull();
  await d.settle();
  expect(d.made('twins')).toBe(1);
  warn.mockClear();
  blocker.fade({ over: 0 });
  m.sync(32);
  side.channel('z');
  await side.ready;
  expect(side.channel('z')).not.toBeNull();
  await d.settle();
  expect(warn).not.toHaveBeenCalled();
  m.sync(48);
  side.channel('z');
  await d.settle();
  expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/writing z gives 9/));
  m.close();
});

describe('what a shared fold shows of its runners', () => {
  /** Two shaders of their own runners, summed, on a device that folds `y` to whatever `gpu` says. */
  async function pair(js: [number, number], weight?: () => number) {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const d = fakeDevice();
    const folded = { y: 0 };
    d.onDispatch((out) => out.fill(folded.y));
    const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu(d) });
    const side = gpuOf(m);
    m.sync(0);
    const cue = (y: number, i: number) =>
      m.cue({
        patch: shaderPatch<C, P>(1000, {
          wgsl: `out.y = ${i}.0;`,
          at: () => ({ y }),
          writes: ['y'],
        }),
        ...(weight === undefined || i > 0 ? {} : { weight: input(weight) }),
      });
    const a = cue(js[0], 0);
    const b = cue(js[1], 1);
    side.subjects([{ x: 0 }], () => ({}));
    side.channel('y');
    await side.ready;
    let now = 0;
    const frames = async (y: number, count = 3) => {
      folded.y = y;
      for (let i = 0; i < count; i++) {
        now += 16;
        m.sync(now);
        expect(side.channel('y')).not.toBeNull();
        await d.settle();
      }
      const said = warn.mock.calls.map(([text]) => String(text));
      warn.mockClear();
      return said;
    };
    return { m, a, b, frames };
  }
  const alone = [expect.stringMatching(/the GPU runner writing y gives .* disagree/)];
  const shared = [expect.stringMatching(/folds y to .* one of the GPU runners/)];

  it('finds errors that canceled once one of the two leaves', async () => {
    const { m, a, frames } = await pair([2, 2]);
    expect(await frames(4)).toEqual([]);
    a.fade({ over: 0 });
    expect(await frames(3)).toEqual(alone);
    m.close();
  });

  it('finds an error too faint to see until its voice is at full weight', async () => {
    let w = 0.0001;
    const { m, b, frames } = await pair([1, 0], () => w);
    b.fade({ over: 0 });
    expect(await frames(0.0009)).toEqual([]);
    w = 1;
    expect(await frames(9)).toEqual(alone);
    m.close();
  });

  it('names no runner for a mismatch two may have made, says so once, and checks each alone', async () => {
    const { m, a, frames } = await pair([1, 1]);
    expect(await frames(3, 6)).toEqual(shared);
    a.fade({ over: 0 });
    expect(await frames(5)).toEqual(alone);
    m.close();
  });
});

describe('a mismatch is confirmed from somewhere else', () => {
  /** A shader that jumps half way, on a device that always gives the value past the jump. */
  async function jumping() {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const d = fakeDevice();
    d.onDispatch((out) => out.fill(1));
    const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu(d) });
    const side = gpuOf(m);
    m.sync(0);
    const h = m.cue({
      patch: shaderPatch<C, P>(1000, {
        wgsl: 'out.y = select(-1.0, 1.0, phase >= 0.5);',
        at: (phase) => ({ y: phase >= 0.5 ? 1 : -1 }),
        writes: ['y'],
      }),
    });
    side.subjects([{ x: 0 }], () => ({}));
    side.channel('y');
    await side.ready;
    const fold = async () => {
      expect(side.channel('y')).not.toBeNull();
      await d.settle();
      return warn.mock.calls.length;
    };
    return { m, h, fold };
  }

  it('by a seek of the voice while the mix is paused', async () => {
    const { m, h, fold } = await jumping();
    m.sync(100);
    expect(await fold()).toBe(0);
    // Folded again where it stands, it shows nothing new.
    h.weight = 0.5;
    expect(await fold()).toBe(0);
    h.weight = 1;
    expect(await fold()).toBe(0);
    h.seek(300);
    expect(await fold()).toBe(1);
    m.close();
  });

  it('and not by the mix running on past a voice held on a jump', async () => {
    const { m, h, fold } = await jumping();
    m.sync(499.999999);
    h.rate = 0;
    for (const t of [500, 516, 532]) {
      m.sync(t);
      expect(await fold()).toBe(0);
    }
    m.close();
  });
});

it('checks a rebound shader after its earlier parameters matched', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const d = fakeDevice();
  d.onDispatch((out) => out.fill(1));
  const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu(d) });
  const side = gpuOf(m);
  const shader = shaderPatch<C, P, { k: number }>(1000, {
    wgsl: 'out.y = 1.0;',
    params: { k: 'f32' },
    at: (_phase, _subject, _setting, params) => ({ y: params.k }),
    writes: ['y'],
  });
  m.sync(0);
  const first = m.cue({ patch: shader.with({ k: 1 }) });
  side.subjects([{ x: 0 }], () => ({}));
  side.channel('y');
  await side.ready;
  m.sync(16);
  expect(side.channel('y')).not.toBeNull();
  await d.settle();
  expect(d.made('twins')).toBe(1);
  first.fade({ over: 0 });
  m.cue({ patch: shader.with({ k: 2 }) });
  for (const now of [32, 48, 64]) {
    m.sync(now);
    expect(side.channel('y')).not.toBeNull();
    await d.settle();
  }
  expect(warn).toHaveBeenCalledExactlyOnceWith(
    expect.stringMatching(/writing y gives 1 .*2 on the CPU/),
  );
  m.close();
});

it('defers fresh twin checks while the side has three pending readbacks', async () => {
  const d = fakeDevice();
  d.onDispatch((out) => out.fill(1));
  const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu(d) });
  const side = gpuOf(m);
  const shader = shaderPatch<C, P, { k: number }>(1000, {
    wgsl: 'out.y = 1.0;',
    params: { k: 'f32' },
    at: () => ({ y: 1 }),
    writes: ['y'],
  });
  m.sync(0);
  side.subjects([{ x: 0 }], () => ({}));
  let voice = m.cue({ patch: shader.with({ k: 0 }) });
  side.channel('y');
  await side.ready;
  for (let i = 1; i <= 5; i++) {
    voice.fade({ over: 0 });
    m.sync(i * 16);
    voice = m.cue({ patch: shader.with({ k: i }) });
    expect(side.channel('y')).not.toBeNull();
  }
  expect(d.made('twins')).toBe(3);
  await d.settle();
  m.sync(96);
  expect(side.channel('y')).not.toBeNull();
  expect(d.made('twins')).toBe(4);
  await d.settle();
  m.close();
});

it('keeps a twin check open when a partial subject weight rounds to one', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const d = fakeDevice();
  let value = 1;
  let weight = 0.99999999;
  d.onDispatch((out) => out.fill(value));
  const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu(d) });
  const side = gpuOf(m);
  m.sync(0);
  m.cue({
    patch: shaderPatch<C, P>(1000, {
      wgsl: 'out.y = 1.0;',
      at: () => ({ y: 1 }),
      writes: ['y'],
    }),
    weight: input(() => weight),
  });
  side.subjects([{ x: 0 }], () => ({}));
  side.channel('y');
  await side.ready;
  m.sync(16);
  expect(side.channel('y')).not.toBeNull();
  await d.settle();
  expect(d.made('twins')).toBe(1);
  value = 2;
  weight = 1;
  for (const now of [32, 48]) {
    m.sync(now);
    side.channel('y');
    await d.settle();
  }
  expect(warn).toHaveBeenCalledWith(expect.stringMatching(/runner and the patch's JS disagree/));
  m.close();
});

it('keeps a twin check open when a bound masks different runner values', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const d = fakeDevice();
  let value = 1;
  d.onDispatch((out) => out.fill(value));
  const m = mix<C, P>(kit<P>({ y: sum({ bounds: [0, 1] }) }), { engine: gpu(d) });
  const side = gpuOf(m);
  m.sync(0);
  const voice = m.cue({
    patch: shaderPatch<C, P>(1000, {
      wgsl: 'out.y = 2.0;',
      at: () => ({ y: 3 }),
      writes: ['y'],
    }),
  });
  side.subjects([{ x: 0 }], () => ({}));
  side.channel('y');
  await side.ready;
  m.sync(16);
  expect(side.channel('y')).not.toBeNull();
  await d.settle();
  expect(d.made('twins')).toBe(1);
  value = 0.8;
  voice.weight = 0.4;
  for (const now of [32, 48]) {
    m.sync(now);
    side.channel('y');
    await d.settle();
  }
  expect(warn).toHaveBeenCalledWith(expect.stringMatching(/GPU folds y .* JS disagree/));
  m.close();
});

it('does not confirm a staggered twin mismatch at the same packed phase', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const d = fakeDevice();
  d.onDispatch((out) => out.fill(1));
  const cell = { x: 0 };
  const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu(d) });
  const side = gpuOf(m);
  m.sync(0);
  m.cue({
    patch: shaderPatch<C, P>(1000, {
      wgsl: 'out.y = select(-1.0, 1.0, phase >= 0.5000000596046448);',
      at: (phase) => ({ y: phase >= 0.5000000596046448 ? 1 : -1 }),
      writes: ['y'],
    }),
    subjects: [cell],
    stagger: () => 100,
  });
  side.subjects([cell], () => ({}));
  side.channel('y');
  await side.ready;
  for (const now of [600.00002, 600.00003]) {
    m.sync(now);
    expect(side.channel('y')).not.toBeNull();
    await d.settle();
  }
  expect(d.made('twins')).toBe(1);
  expect(warn).not.toHaveBeenCalled();
  m.close();
});
