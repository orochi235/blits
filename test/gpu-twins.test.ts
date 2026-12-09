import { afterEach, describe, expect, it, vi } from 'vitest';
import { gpu, gpuOf } from '../src/gpu/engine.js';
import { shaderPatch } from '../src/gpu/shader-patch.js';
import { Twins } from '../src/gpu/twins.js';
import type { GpuBuffer } from '../src/gpu/webgpu.js';
import { kit, level, mix, patch, spring, sum } from '../src/index.js';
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
    expect(d.made('twins')).toBe(2);
    await d.settle();
    await next;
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
  expect(warn).toHaveBeenCalledWith(expect.stringMatching(/runner and the patch's JS disagree/));
  m.close();
});

it('tracks completed and pending twin checks weakly by runner object', () => {
  const twins = new Twins() as unknown as { checked: unknown; pending: unknown };
  expect(twins.checked).toBeInstanceOf(WeakSet);
  expect(twins.pending).toBeInstanceOf(WeakSet);
});
