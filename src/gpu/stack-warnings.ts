import { stackOverflow } from '../values/color/stacked-modes.js';
import type { Overflow } from './kernel.js';
import { mapCopy, staging } from './readback.js';
import type { GpuBuffer, GpuDevice } from './webgpu.js';

/** Reads the development kernel's per-channel overflow flags until each rule has warned. */
export class StackWarnings {
  private readonly buffers = new Set<GpuBuffer>();
  private readonly reported = new WeakSet<object>();

  close(destroy: boolean): void {
    if (destroy) for (const buffer of this.buffers) buffer.destroy();
    this.buffers.clear();
  }

  after(device: GpuDevice, flags: Overflow | undefined, out: GpuBuffer): void {
    if (flags === undefined || flags.rules.every((rule) => this.reported.has(rule))) return;
    const bytes = flags.rules.length * 4;
    const read = staging(device, bytes, 'blits gpu stack warnings');
    this.buffers.add(read);
    try {
      mapCopy(device, read, [{ from: out, offset: flags.offset * 4, at: 0, bytes }], (mapped) => {
        if (!this.buffers.delete(read)) return;
        try {
          if (mapped) {
            const words = new Uint32Array(read.getMappedRange());
            flags.rules.forEach((rule, i) => {
              if (words[i] === 0) return;
              this.reported.add(rule);
              stackOverflow(rule, rule.layers);
            });
          }
        } finally {
          read.destroy();
        }
      });
    } catch (error) {
      this.buffers.delete(read);
      read.destroy();
      throw error;
    }
  }
}
