// @vitest-environment happy-dom
import type { GpuDevice, GpuSide } from '@msb235/blits/gpu';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});

/** A device that records what it is asked for, and loses itself on `lose()`. */
function fakeDevice() {
  let lose = () => {};
  const lost = new Promise<void>((r) => {
    lose = r;
  });
  const device = {
    lost,
    queue: { writeBuffer() {}, submit() {} },
    createBuffer: () => ({ destroy() {} }),
    createShaderModule: () => ({}),
    createBindGroupLayout: () => ({}),
    createPipelineLayout: () => ({}),
    createRenderPipeline: () => ({}),
  };
  return { device: device as unknown as GpuDevice, lose };
}

describe('the page GPU device', () => {
  it('is asked for again once the one handed out is lost', async () => {
    const one = fakeDevice();
    const two = fakeDevice();
    const devices = [one.device, two.device];
    vi.stubGlobal('navigator', {
      gpu: { requestAdapter: async () => ({ requestDevice: async () => devices.shift() }) },
    });
    const { gpuDevice } = await import('./gpu-grid');
    expect(await gpuDevice()).toBe(one.device);
    one.lose();
    await new Promise((r) => setTimeout(r, 0));
    expect(await gpuDevice()).toBe(two.device);
  });
});

describe('a GPU grid', () => {
  it('lets go of its canvas when destroyed', async () => {
    const { gpuGrid } = await import('./gpu-grid');
    const ctx = { configure: vi.fn(), unconfigure: vi.fn(), getCurrentTexture: vi.fn() };
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'getContext').mockReturnValue(ctx as never);
    const grid = gpuGrid({
      canvas,
      cols: 2,
      rows: 1,
      device: fakeDevice().device,
      side: {} as GpuSide<number>,
      channels: [],
      bases: [0, 0],
      body: '',
      cpu: () => {},
    });
    grid.destroy();
    expect(ctx.unconfigure).toHaveBeenCalled();
  });
});

describe('a grid probed on the CPU', () => {
  it('copies the values of a pose the probe returns rather than fills', async () => {
    const { probed } = await import('./gpu-grid');
    const fill = probed({ probe: (cell: number) => ({ v: [cell, cell + 0.5] }) }, [1, 2]);
    const out = new Float32Array(4);
    fill([{ name: 'v', out }]);
    expect([...out]).toEqual([1, 1.5, 2, 2.5]);
  });
});
