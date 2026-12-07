import { expect, it, vi } from 'vitest';
import { compile } from '../src/gpu/compile.js';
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
