import type { GpuBuffer, GpuDevice } from '../../src/gpu/webgpu.js';
import { type Coverage, compile, type Program } from './wgsl.js';

interface Soft extends GpuBuffer {
  readonly data: ArrayBuffer;
}
interface Pipeline {
  readonly program: Program;
  readonly entry: string;
}

/**
 * A WebGPU device that runs its shaders in Node through `wgsl.ts`, so a test written for the browser
 * compares the same numbers in the unit suite. `seen` gathers which blocks of the shaders ran.
 */
export function softDevice(seen: Coverage): GpuDevice {
  const group = (entries: Iterable<{ binding: number; resource: object }>) =>
    new Map(
      [...entries].map((e) => [e.binding, (e.resource as { buffer: Soft }).buffer.data] as const),
    );
  const device = {
    // A fault here throws where it happens, so no scope has one to give.
    pushErrorScope() {},
    popErrorScope: async () => null,
    lost: new Promise(() => {}),
    queue: {
      writeBuffer(b: GpuBuffer, at: number, data: ArrayBufferView) {
        new Uint8Array((b as Soft).data, at, data.byteLength).set(
          new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
        );
      },
      submit(lists: Iterable<unknown>) {
        for (const list of lists) for (const run of list as (() => void)[]) run();
      },
      onSubmittedWorkDone: async () => {},
    },
    createBuffer(desc: { size: number; mappedAtCreation?: boolean }): GpuBuffer {
      let destroyed = false;
      let mapped = desc.mappedAtCreation === true;
      const made: Soft = {
        size: desc.size,
        data: new ArrayBuffer(desc.size),
        async mapAsync() {
          // Settles on a later task, as a real map does, and fails where the buffer is gone by then.
          await new Promise((r) => setImmediate(r));
          if (destroyed) throw new Error('the buffer was destroyed while mapping');
          mapped = true;
        },
        getMappedRange() {
          if (!mapped) throw new Error('the buffer is not mapped');
          return made.data;
        },
        unmap() {
          mapped = false;
        },
        destroy() {
          destroyed = true;
          mapped = false;
        },
      };
      return made;
    },
    createShaderModule: ({ code }: { code: string }) => ({ code }),
    createBindGroupLayout: () => ({}),
    createPipelineLayout: () => ({}),
    async createComputePipelineAsync(desc: {
      compute: { module: { code: string }; entryPoint?: string };
    }) {
      const { module, entryPoint } = desc.compute;
      const made: Pipeline = {
        program: compile(module.code, seen),
        entry: entryPoint ?? 'main',
      };
      return { ...made, getBindGroupLayout: () => ({}) };
    },
    createBindGroup: ({ entries }: { entries: Iterable<{ binding: number; resource: object }> }) =>
      group(entries),
    createCommandEncoder() {
      const commands: (() => void)[] = [];
      return {
        beginComputePass() {
          let pipeline: Pipeline | undefined;
          let bound: ReadonlyMap<number, ArrayBuffer> = new Map();
          return {
            setPipeline(p: Pipeline) {
              pipeline = p;
            },
            setBindGroup(_: number, g: ReadonlyMap<number, ArrayBuffer>) {
              bound = g;
            },
            dispatchWorkgroups(x: number, y = 1) {
              const p = pipeline as Pipeline;
              const buffers = bound;
              commands.push(() => {
                p.program.bind(buffers);
                p.program.dispatch(p.entry, x, y);
              });
            },
            end() {},
          };
        },
        copyBufferToBuffer(src: Soft, from: number, dst: Soft, to: number, size: number) {
          commands.push(() => {
            new Uint8Array(dst.data, to, size).set(new Uint8Array(src.data, from, size));
          });
        },
        finish: () => commands,
      };
    },
  };
  return device as unknown as GpuDevice;
}
