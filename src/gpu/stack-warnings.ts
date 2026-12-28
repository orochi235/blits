import { errorOnce } from '../warn.js';
import { stackOverflow } from '../values/color/stacked-modes.js';
import { flagsOffsetOf, type Kernel, type Overflow } from './kernel.js';
import { mapCopy, staging } from './readback.js';
import type { GpuBuffer, GpuDevice } from './webgpu.js';

/** Reads the development kernel's per-channel overflow flags until each rule has warned. */
export class StackWarnings {
  private pending: GpuBuffer | null = null;
  private unread: { out: GpuBuffer; offset: number; rules: Overflow['rules'] } | null = null;
  private readonly reported = new WeakSet<object>();

  close(destroy: boolean): void {
    if (destroy) this.pending?.destroy();
    this.pending = null;
    this.unread = null;
  }

  /** Starts a new flag layout, or keeps compatible flags awaiting a copy. */
  before(device: GpuDevice, k: Kernel, n: number, out: GpuBuffer): void {
    const rules = (k.overflow as Overflow).rules;
    const offset = flagsOffsetOf(k, n) * 4;
    const old = this.unread;
    if (
      old?.out === out &&
      old.offset === offset &&
      (old.rules === rules ||
        (old.rules.length === rules.length && old.rules.every((rule, i) => rule === rules[i])))
    )
      return;
    this.unread = null;
    device.queue.writeBuffer(out, offset, new Uint32Array(rules.length));
  }

  after(device: GpuDevice, k: Kernel, n: number, out: GpuBuffer): void {
    const flags = k.overflow;
    if (flags === undefined || flags.rules.every((rule) => this.reported.has(rule))) return;
    const offset = flagsOffsetOf(k, n) * 4;
    if (this.pending !== null) {
      this.unread ??= { out, offset, rules: flags.rules };
      return;
    }
    const bytes = flags.rules.length * 4;
    const read = staging(device, bytes, 'blits gpu stack warnings');
    this.pending = read;
    this.unread = null;
    try {
      mapCopy(
        device,
        read,
        [{ from: out, offset, at: 0, bytes }],
        (mapped) => {
          if (this.pending !== read) return;
          this.pending = null;
          try {
            if (mapped) {
              const words = new Uint32Array(read.getMappedRange());
              flags.rules.forEach((rule, i) => {
                if (words[i] === 0) return;
                this.reported.add(rule);
                stackOverflow(rule, rule.layers);
              });
            }
          } catch (error) {
            errorOnce(this, `a gpu stack diagnostic could not read its flags: ${error}`);
          } finally {
            read.destroy();
          }
        },
      );
    } catch (error) {
      this.pending = null;
      read.destroy();
      throw error;
    }
  }
}
