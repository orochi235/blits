import { expect, it, vi } from 'vitest';
import type { Voice } from '../src/engine/voice/voice.js';
import { overBinding } from '../src/gpu/bounds.js';
import { Kernels, runnersOf } from '../src/gpu/kernels.js';
import { shaderPatch } from '../src/gpu/shader-patch.js';
import { ROLE_PLACEHOLDER, standIn } from '../src/gpu/stand-in.js';
import { fakeDevice } from './gpu-device.js';

const channels = new Map([['x', { axes: 1, rest: [0], fold: '' }]]);
const voiceWith = (wgsl = 'out.x = 1.0;', fields: Record<string, 'f32'> = {}) =>
  ({
    spec: {},
    patch: shaderPatch<unknown, { x: number }>(100, {
      wgsl,
      fields,
      at: () => ({ x: 1 }),
      writes: ['x'],
    }),
  }) as unknown as Voice<unknown, unknown>;

function choose(kernels: Kernels, voices: Voice<unknown, unknown>[], count: number) {
  return (
    kernels.choose(voices, runnersOf(voices, channels), channels, count, channels, () => false)
      .choices[0] ?? null
  );
}

it('tracks readiness of the current kernel even on a pending cache hit', async () => {
  const d = fakeDevice({ compile: 'held' });
  const kernels = new Kernels(d.device, () => {});
  const voices = [voiceWith()];
  choose(kernels, voices, 1);
  const first = kernels.ready;
  choose(kernels, voices, 2);
  expect(kernels.ready).not.toBe(first);
  choose(kernels, voices, 1);
  expect(kernels.ready).toBe(first);
  d.compiled();
  await first;
});

it('ignores a compile that completes after the kernel cache is cleared', async () => {
  const d = fakeDevice({ compile: 'held' });
  const changed = vi.fn();
  const kernels = new Kernels(d.device, changed);
  choose(kernels, [voiceWith()], 1);
  const stale = kernels.ready;
  kernels.clear();
  d.compiled();
  await stale;
  expect(changed).not.toHaveBeenCalled();
});

it('does not recompile a pending kernel after more than eight distinct shapes', async () => {
  const d = fakeDevice({ compile: 'held' });
  const builds = vi.spyOn(d.device, 'createComputePipelineAsync');
  const kernels = new Kernels(d.device, () => {});
  const voices = [voiceWith()];
  choose(kernels, voices, 1);
  const first = kernels.ready;
  for (let n = 2; n <= 9; n++) choose(kernels, voices, n);
  choose(kernels, voices, 1);
  expect(kernels.ready).toBe(first);
  expect(builds).toHaveBeenCalledTimes(9);
  d.compiled();
  await first;
});

it('retains only recently used subject counts and runner generations', async () => {
  const d = fakeDevice();
  const builds = vi.spyOn(d.device, 'createComputePipelineAsync');
  const kernels = new Kernels(d.device, () => {});
  const first = [voiceWith()];
  choose(kernels, first, 1);
  await kernels.ready;
  for (let n = 2; n <= 8; n++) {
    choose(kernels, first, n);
    await kernels.ready;
  }
  choose(kernels, first, 1);
  choose(kernels, [voiceWith()], 1);
  await kernels.ready;
  choose(kernels, first, 1);
  expect(builds).toHaveBeenCalledTimes(9);
  choose(kernels, first, 2);
  expect(builds).toHaveBeenCalledTimes(10);
  await kernels.ready;
});

it('can compile again after a shader with bad WGSL retires', async () => {
  const d = fakeDevice();
  const badModules = new WeakSet();
  const rejected = new Error('invalid shader');
  const create = d.device.createComputePipelineAsync;
  d.device.createShaderModule = ({ code }) => {
    const module = {};
    if (code.includes('broken_wgsl')) badModules.add(module);
    return module;
  };
  d.device.createComputePipelineAsync = (desc) =>
    badModules.has(desc.compute.module) ? Promise.reject(rejected) : create(desc);
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const kernels = new Kernels(d.device, () => {});
    choose(kernels, [voiceWith('broken_wgsl')], 1);
    await expect(kernels.ready).rejects.toBe(rejected);
    const live = [voiceWith()];
    choose(kernels, live, 1);
    await kernels.ready;
    expect(choose(kernels, live, 1)?.kernel.code).not.toContain('broken_wgsl');
  } finally {
    error.mockRestore();
  }
});

it('excludes retired subject fields from the current layout and binding check', () => {
  const wide = voiceWith('out.x = subject.a + subject.b;', { a: 'f32', b: 'f32' });
  expect(overBinding(channels, runnersOf([wide], channels).layout, 8, 32)).not.toBeNull();
  expect(overBinding(channels, runnersOf([voiceWith()], channels).layout, 8, 32)).toBeNull();
});

it('keeps the position of a role member whose channel is on the CPU', async () => {
  const x = voiceWith();
  const member = { ...x, spec: { role: 'role' } } as unknown as Voice<unknown, unknown>;
  const leader = {
    spec: { role: 'role' },
    patch: shaderPatch<unknown, { y: number }>(100, {
      wgsl: 'out.y = 1.0;',
      at: () => ({ y: 1 }),
      writes: ['y'],
    }),
  } as unknown as Voice<unknown, unknown>;
  const voices = [leader, x, member];
  const { host, runners } = runnersOf(voices, channels);
  const d = fakeDevice();
  const kernels = new Kernels(d.device, () => {});
  choose(kernels, [x], 1);
  await kernels.ready;
  const choice = choose(kernels, [x], 1);
  if (choice === null) throw new Error('no compiled kernel');
  const ready = {
    built: { kernel: choice.kernel, pipeline: choice.pipeline, failed: false },
    index: choice.index,
    channels: new Set(['x']),
    n: 1,
  };
  const picked = standIn(ready, voices, runners, ['x', 'y'], 1, host, () => false);
  expect(picked?.voices).toEqual(voices);
  expect(picked?.runners).toEqual([ROLE_PLACEHOLDER, runners[1], runners[2]]);
});

it('does not charge a stand-in for a hostable voice it leaves on the CPU', async () => {
  const x = voiceWith();
  const y = {
    spec: {},
    patch: shaderPatch<unknown, { y: number }>(100, {
      wgsl: 'out.y = 1.0;',
      at: () => ({ y: 1 }),
      writes: ['y'],
    }),
  } as unknown as Voice<unknown, unknown>;
  const { host, runners } = runnersOf([x, y], channels);
  const d = fakeDevice();
  const kernels = new Kernels(d.device, () => {});
  choose(kernels, [x], 1);
  await kernels.ready;
  const choice = choose(kernels, [x], 1);
  if (choice === null) throw new Error('no compiled kernel');
  const ready = {
    built: { kernel: choice.kernel, pipeline: choice.pipeline, failed: false },
    index: choice.index,
    channels: new Set(['x']),
    n: 1,
  };
  const picked = standIn(ready, [x, y], runners, ['x', 'y'], 1, host, () => true);
  expect(picked?.voices).toEqual([x]);
  expect(picked?.hosted.size).toBe(0);
});
