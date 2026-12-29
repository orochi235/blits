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
    pushErrorScope() {},
    popErrorScope: async () => null,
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
      fail() {},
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
    grid.destroy();
    expect(ctx.unconfigure).toHaveBeenCalledOnce();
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

it('retries an unavailable adapter and then a failed device request', async () => {
  const { gpuDevice } = await import('./gpu-grid');
  const { device } = fakeDevice();
  const requestAdapter = vi
    .fn()
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ requestDevice: () => Promise.reject(new Error('unavailable')) })
    .mockResolvedValue({ requestDevice: () => Promise.resolve(device) });
  vi.stubGlobal('navigator', { gpu: { requestAdapter } });
  const first = gpuDevice();
  expect(gpuDevice()).toBe(first);
  await expect(first).resolves.toBeNull();
  await expect(gpuDevice()).resolves.toBeNull();
  await expect(gpuDevice()).resolves.toBe(device);
  await expect(gpuDevice()).resolves.toBe(device);
  expect(requestAdapter).toHaveBeenCalledTimes(3);
});

it('restarts an active GPU demo on a fresh device, then with its CPU renderer', async () => {
  const one = fakeDevice();
  const two = fakeDevice();
  const devices = [one.device, two.device];
  vi.stubGlobal('navigator', {
    gpu: {
      requestAdapter: async () =>
        devices.length > 0 ? { requestDevice: async () => devices.shift() } : null,
    },
  });
  const { gpuDemo } = await import('./gpu-demo');
  const root = document.createElement('div');
  const setup = vi.fn();
  const cleanup = vi.fn();
  const mount = gpuDemo((d, ready) => {
    const canvas = d.root.appendChild(document.createElement('canvas'));
    d.stops(() => canvas.remove());
    ready((device, session) => {
      setup(device);
      session.stops(cleanup);
    });
  });
  const stop = mount(root);
  try {
    await vi.waitFor(() => expect(setup).toHaveBeenLastCalledWith(one.device));
    const original = root.firstChild;
    one.lose();
    await vi.waitFor(() => expect(setup).toHaveBeenLastCalledWith(two.device));
    expect(root.firstChild).not.toBe(original);
    expect(root.childElementCount).toBe(1);
    two.lose();
    await vi.waitFor(() => expect(setup).toHaveBeenLastCalledWith(null));
    expect(cleanup).toHaveBeenCalledTimes(2);
  } finally {
    stop();
  }
  expect(root.childElementCount).toBe(0);
  expect(cleanup).toHaveBeenCalledTimes(3);
});

it('does not remount a GPU demo stopped while awaiting a device', async () => {
  const { gpuDemo } = await import('./gpu-demo');
  const { device } = fakeDevice();
  let resolve: (value: GpuDevice) => void = () => {};
  const pending = new Promise<GpuDevice>((done) => {
    resolve = done;
  });
  vi.stubGlobal('navigator', {
    gpu: { requestAdapter: async () => ({ requestDevice: () => pending }) },
  });
  const setup = vi.fn();
  const stop = gpuDemo((_d, ready) => ready(setup))(document.createElement('div'));
  stop();
  resolve(device);
  await new Promise((r) => setTimeout(r, 0));
  expect(setup).not.toHaveBeenCalled();
});

it('emits a valid default alias for non-WGSL channel names', async () => {
  const { gpuGrid } = await import('./gpu-grid');
  const raw = fakeDevice().device;
  const module = vi.spyOn(raw, 'createShaderModule');
  const canvas = document.createElement('canvas');
  vi.spyOn(canvas, 'getContext').mockReturnValue({ configure() {}, unconfigure() {} } as never);
  gpuGrid({
    fail() {},
    canvas,
    cols: 1,
    rows: 1,
    device: raw,
    side: {} as GpuSide<number>,
    channels: [{ name: 'key-light', axes: 4 }],
    bases: [0],
    body: (layStack) => layStack('key-light', 'shown'),
    cpu: () => {},
  }).destroy();
  const code = module.mock.calls[0]?.[0].code;
  expect(code).toContain('fn c_key_light(');
  expect(code).toContain('u32(c_key_light(i, 1u))');
  expect(code).not.toContain('key-light');
});

it('reserves each cell’s full stride when scalar probes replace vector values', async () => {
  const { probed } = await import('./gpu-grid');
  const out = new Float32Array([1, 2, 3, 4]);
  probed({ probe: (cell: number) => ({ v: cell }) }, [7, 9])([{ name: 'v', out }]);
  expect([...out]).toEqual([7, 0, 9, 0]);
});

it('ignores a ready callback delivered after its setup scope stopped', async () => {
  const requestAdapter = vi.fn().mockResolvedValue(null);
  vi.stubGlobal('navigator', { gpu: { requestAdapter } });
  const { gpuDemo } = await import('./gpu-demo');
  const start = vi.fn();
  let later = () => {};
  const stop = gpuDemo((_d, ready) => {
    later = () => ready(start);
  })(document.createElement('div'));
  stop();
  later();
  await new Promise((r) => setTimeout(r, 0));
  expect(requestAdapter).not.toHaveBeenCalled();
  expect(start).not.toHaveBeenCalled();
});

it('releases both failed GPU scopes and can recover when the device is lost', async () => {
  const { device, lose } = fakeDevice();
  vi.stubGlobal('navigator', {
    gpu: {
      requestAdapter: vi
        .fn()
        .mockResolvedValueOnce({ requestDevice: async () => device })
        .mockResolvedValue(null),
    },
  });
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const { gpuDemo } = await import('./gpu-demo');
  const root = document.createElement('div');
  const stopControls = vi.fn();
  const stopRenderer = vi.fn();
  const clicks = vi.fn();
  let firstButton: HTMLButtonElement | undefined;
  const stop = gpuDemo((d, ready) => {
    const button = root.appendChild(document.createElement('button'));
    firstButton ??= button;
    d.on(button, 'click', clicks);
    d.stops(() => {
      stopControls();
      button.remove();
    });
    ready((on, renderer) => {
      renderer.stops(stopRenderer);
      if (on !== null) throw new Error('no GPU context');
      button.textContent = 'Recovered';
    });
  })(root);
  try {
    await vi.waitFor(() => expect(root.textContent).toContain('no GPU context'));
    expect(stopControls).toHaveBeenCalledOnce();
    expect(stopRenderer).toHaveBeenCalledOnce();
    firstButton?.click();
    expect(clicks).not.toHaveBeenCalled();
    lose();
    await vi.waitFor(() => expect(root.textContent).toBe('Recovered'));
    expect(root.dataset.failed).toBeUndefined();
  } finally {
    stop();
  }
});

it('rejects a stack shader name not declared by the grid', async () => {
  const { gpuGrid } = await import('./gpu-grid');
  const canvas = document.createElement('canvas');
  const context = vi.spyOn(canvas, 'getContext');
  expect(() =>
    gpuGrid({
      fail() {},
      canvas,
      cols: 1,
      rows: 1,
      device: fakeDevice().device,
      side: {} as GpuSide<number>,
      channels: [{ name: 'tint', as: 'left', axes: 4 }],
      bases: [0],
      body: (layStack) => layStack('tint', 'shown'),
      cpu: () => {},
    }),
  ).toThrow('no grid channel has alias tint');
  expect(context).not.toHaveBeenCalled();
});

it.each(['validation', 'out-of-memory', 'internal'] as const)(
  'reports a grid %s error without needing another draw',
  async (filter) => {
    const { gpuGrid } = await import('./gpu-grid');
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'getContext').mockReturnValue({ configure() {}, unconfigure() {} } as never);
    const scopes: string[] = [];
    const pending = Promise.withResolvers<{ message: string }>();
    const device = {
      pushErrorScope: (kind: string) => scopes.push(kind),
      popErrorScope: () => (scopes.pop() === filter ? pending.promise : Promise.resolve(null)),
      createBuffer: () => {
        expect(scopes).toEqual(['validation', 'out-of-memory', 'internal']);
        return { destroy() {} };
      },
      createShaderModule() {},
      createBindGroupLayout() {},
      createPipelineLayout() {},
      createRenderPipeline() {},
      queue: { writeBuffer() {} },
    } as unknown as GpuDevice;
    const fail = vi.fn();
    const grid = gpuGrid({
      fail,
      canvas,
      cols: 1,
      rows: 1,
      device,
      side: {} as GpuSide<null>,
      channels: [],
      bases: [],
      body: 'shown = under;',
      cpu() {},
    });
    try {
      expect(scopes).toEqual([]);
      pending.resolve({ message: 'grid creation failed' });
      await pending.promise;
      expect(fail).toHaveBeenCalledExactlyOnceWith(new Error('gpuGrid: grid creation failed'));
    } finally {
      grid.destroy();
    }
  },
);
