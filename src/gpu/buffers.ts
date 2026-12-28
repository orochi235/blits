import {
  type GpuBindGroup,
  type GpuBindGroupLayout,
  type GpuBuffer,
  type GpuComputePipeline,
  type GpuDevice,
  storageLimit,
  Usage,
} from './webgpu.js';

/** The GPU side's buffers, in the kernel's binding order. */
const NAMES = ['subjects', 'table', 'values', 'frame', 'out', 'persub'] as const;
type Name = (typeof NAMES)[number];

/** The GPU side's buffers, each grown as needed, and the bind group over them. */
export class Buffers {
  private readonly made: Partial<Record<Name, GpuBuffer>> = {};
  private readonly usage: Partial<Record<Name, number>> = {};
  private closed = false;
  private group: { of: GpuComputePipeline; group: GpuBindGroup } | null = null;
  private uploaded: {
    list: readonly unknown[];
    fields: readonly string[];
    revision: number;
  } | null = null;

  constructor(
    private readonly device: GpuDevice,
    /** Whether the side closed or replaced the list this upload is for. */
    private readonly cancelled: (list: readonly unknown[]) => boolean = () => false,
  ) {}

  /** The buffer called `name`, or undefined before the first `sized`. */
  of(name: Name): GpuBuffer | undefined {
    return this.made[name];
  }

  /** A buffer at least `bytes` long, made again (and the bind group with it) when it is too small. */
  sized(name: Name, bytes: number, usage: number): GpuBuffer {
    const have = this.made[name];
    const flags = (this.usage[name] ?? 0) | usage;
    if (have !== undefined && have.size >= bytes && flags === this.usage[name]) return have;
    const limit = storageLimit(this.device);
    const needed = Math.max(16, Math.ceil(bytes / 4) * 4);
    if (needed > limit)
      throw new RangeError(
        `blits: the ${name} buffer needs ${needed} bytes, over the GPU limit of ${limit}`,
      );
    const size = Math.min(2 ** Math.ceil(Math.log2(needed)), limit);
    const made = this.device.createBuffer({ size, usage: flags, label: `blits gpu ${name}` });
    have?.destroy();
    this.made[name] = made;
    this.usage[name] = flags;
    this.group = null;
    return made;
  }

  /** Writes each subject's `fields`, in the kernel's order, when the list or field layout changes or the host calls `touch`. */
  subjects<I>(
    list: readonly I[],
    fieldsOf: (subject: I) => Record<string, number>,
    fields: readonly string[],
    revision: number,
  ): void {
    if (this.closed || this.cancelled(list)) return;
    const u = this.uploaded;
    if (
      u !== null &&
      u.list === list &&
      u.revision === revision &&
      u.fields.join() === fields.join()
    )
      return;
    const width = Math.max(1, fields.length);
    const data = new Float32Array(list.length * width);
    for (const [i, subject] of list.entries()) {
      const f = fieldsOf(subject);
      if (this.closed || this.cancelled(list)) return;
      fields.forEach((name, j) => {
        const value = f[name];
        data[i * width + j] = typeof value === 'number' ? value : 0;
      });
    }
    if (this.closed || this.cancelled(list)) return;
    const b = this.sized('subjects', data.byteLength, Usage.STORAGE | Usage.COPY_DST);
    this.device.queue.writeBuffer(b, 0, data);
    this.uploaded = { list, fields, revision };
  }

  forgetSubjects(): void {
    this.uploaded = null;
  }

  /** Releases upload and bind-group references without touching the device. */
  forget(): void {
    this.forgetSubjects();
    this.group = null;
  }

  /** Lets go of the working buffers, and destroys them only on explicit close. */
  close(destroy: boolean): void {
    this.closed = true;
    for (const name of NAMES) {
      if (destroy) this.made[name]?.destroy();
      delete this.made[name];
      delete this.usage[name];
    }
    this.forget();
  }

  /** The bind group over every buffer for `pipeline`, made again where a buffer or it changed. */
  bind(pipeline: GpuComputePipeline, layout: GpuBindGroupLayout): GpuBindGroup {
    if (this.group === null || this.group.of !== pipeline)
      this.group = {
        of: pipeline,
        group: this.device.createBindGroup({
          layout,
          entries: NAMES.map((name, binding) => ({
            binding,
            resource: { buffer: this.made[name] as GpuBuffer },
          })),
        }),
      };
    return this.group.group;
  }
}
