import { expect, it, vi } from 'vitest';
import { compile } from '../src/gpu/compile.js';
import { hostRunner } from '../src/gpu/hosted.js';
import type { ChannelLookup } from '../src/gpu/runner.js';
import { fakeDevice } from './gpu-device.js';

it('reports the pipeline rejection when shader diagnostics are unavailable', async () => {
  const { device } = fakeDevice();
  const rejected = new Error('pipeline rejected');
  device.createComputePipelineAsync = async () => {
    throw rejected;
  };
  device.createShaderModule = () => ({
    getCompilationInfo: async () => {
      throw new Error('diagnostics unavailable');
    },
  });
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const { compiled } = compile(device, 'test', [], new Map(), 1, new Map());
    await expect(compiled).rejects.toBe(rejected);
    expect(error).toHaveBeenCalledWith(expect.stringContaining(rejected.message));
  } finally {
    error.mockRestore();
  }
});

it("shares host runner layouts only within one mix's channel lookup", () => {
  const a: ChannelLookup = new Map();
  const b: ChannelLookup = new Map();
  expect(hostRunner(a)).toBe(hostRunner(a));
  expect(hostRunner(a)).not.toBe(hostRunner(b));
});
