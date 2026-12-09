// The part of WebGPU the gpu engine calls, declared here so the core needs no DOM library and its
// types no @webgpu/types: a host's real GPUDevice satisfies these structurally.

/**
 * A renderer using a native WebGPU device can cast a returned channel buffer to its host
 * `GPUBuffer` type when binding it, for example `{ buffer: channel.buffer as GPUBuffer }`.
 */
export interface GpuBuffer {
  readonly size: number;
  mapAsync(mode: number): Promise<void>;
  getMappedRange(): ArrayBuffer;
  unmap(): void;
  destroy(): void;
}

export interface GpuBindGroupLayout {
  readonly label?: string;
  readonly __brand?: 'GPUBindGroupLayout';
}

export interface GpuComputePipeline {
  getBindGroupLayout(index: number): GpuBindGroupLayout;
}

export interface GpuBindGroup {
  readonly label?: string;
  readonly __brand?: 'GPUBindGroup';
}

export interface GpuComputePass {
  setPipeline(pipeline: GpuComputePipeline): void;
  setBindGroup(index: number, group: GpuBindGroup | null | undefined): void;
  dispatchWorkgroups(x: number, y?: number): void;
  end(): void;
}

export interface GpuCommandEncoder {
  beginComputePass(): GpuComputePass;
  copyBufferToBuffer(
    src: GpuBuffer,
    srcOffset: number,
    dst: GpuBuffer,
    dstOffset: number,
    size: number,
  ): void;
  finish(): unknown;
}

export interface GpuShaderModule {
  readonly label?: string;
  getCompilationInfo?(): Promise<{
    readonly messages: readonly {
      readonly type: string;
      readonly message: string;
      readonly lineNum: number;
    }[];
  }>;
}

/** The device a host hands the gpu engine: `await adapter.requestDevice()`. */
export interface GpuDevice {
  readonly queue: {
    writeBuffer(buffer: GpuBuffer, offset: number, data: ArrayBufferView): void;
    submit(commands: Iterable<unknown>): void;
    onSubmittedWorkDone(): Promise<void>;
  };
  readonly lost: Promise<unknown>;
  readonly limits?: {
    readonly maxStorageBufferBindingSize?: number;
    readonly maxBufferSize?: number;
    readonly maxComputeWorkgroupsPerDimension?: number;
  };
  createBuffer(desc: {
    size: number;
    usage: number;
    label?: string;
    mappedAtCreation?: boolean;
  }): GpuBuffer;
  createShaderModule(desc: { code: string; label?: string }): GpuShaderModule;
  createBindGroupLayout(desc: {
    entries: Iterable<{
      binding: number;
      visibility: number;
      buffer?: { type?: 'uniform' | 'storage' | 'read-only-storage' };
    }>;
  }): GpuBindGroupLayout;
  createPipelineLayout(desc: {
    bindGroupLayouts: Iterable<GpuBindGroupLayout | null | undefined>;
  }): unknown;
  createComputePipelineAsync(desc: {
    layout: unknown;
    compute: { module: GpuShaderModule; entryPoint?: string };
    label?: string;
  }): Promise<GpuComputePipeline>;
  createBindGroup(desc: {
    layout: GpuBindGroupLayout;
    entries: Iterable<{ binding: number; resource: object }>;
  }): GpuBindGroup;
  createCommandEncoder(): GpuCommandEncoder;
}

/** The least `maxStorageBufferBindingSize` WebGPU lets a device have, for one that does not say. */
export const STORAGE_LIMIT = 2 ** 27;

export function storageLimit(device: GpuDevice): number {
  const binding = device.limits?.maxStorageBufferBindingSize ?? STORAGE_LIMIT;
  const allocation = device.limits?.maxBufferSize ?? binding;
  return Math.floor(Math.min(binding, allocation) / 4) * 4;
}

/** GPUBufferUsage's flags, which a page without WebGPU does not define. */
export const Usage = {
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
} as const;

/** GPUMapMode.READ. */
export const MAP_READ = 0x0001;
