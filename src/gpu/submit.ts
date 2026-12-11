import { production } from '../warn.js';
import type { Buffers } from './buffers.js';
import { layoutOf } from './compile.js';
import type { Hosted } from './hosted.js';
import { flagsOffsetOf, groupsFor, type Kernel, offsetOf, sizeOf } from './kernel.js';
import { type Mirrors, writeRanges } from './mirrors.js';
import type { Reads } from './reads.js';
import type { Placement, Regions } from './region.js';
import type { GpuChannel } from './side.js';
import type { Table } from './table.js';
import type { Timings } from './timings.js';
import { type GpuBuffer, type GpuComputePipeline, type GpuDevice, Usage } from './webgpu.js';

/** What a fold hands the GPU: the frame's table, the data it points into, and the kernel to run. */
export interface Submission<I> {
  readonly device: GpuDevice;
  readonly buffers: Buffers;
  readonly kernel: Kernel;
  readonly pipeline: GpuComputePipeline;
  readonly list: readonly I[];
  readonly table: Table;
  readonly regions: Regions;
  readonly placed: Placement;
  /** Whether all of the values buffer is written, not only what `placed` says changed. */
  readonly stale: boolean;
  readonly mirrors: Mirrors;
  readonly timings: Timings;
  readonly reads: Reads<I>;
  readonly hosted: Hosted<I>;
}

/**
 * Writes a fold's buffers, binds them, dispatches the kernel over every subject, and sets where
 * each channel's values land in `outputs`. Returns the output buffer.
 */
export function submit<I>(s: Submission<I>, outputs: Map<string, GpuChannel>): GpuBuffer {
  const { device: dev, buffers: buf, kernel: k, table, regions } = s;
  const n = s.list.length;
  const t = buf.sized('table', table.rows.byteLength, Usage.STORAGE | Usage.COPY_DST);
  const had = buf.of('values');
  const v = buf.sized('values', regions.length * 4, Usage.STORAGE | Usage.COPY_DST);
  const f = buf.sized('frame', 16, Usage.UNIFORM | Usage.COPY_DST);
  const out = buf.sized(
    'out',
    sizeOf(k, n) * 4,
    Usage.STORAGE | Usage.COPY_SRC | (production() ? 0 : Usage.COPY_DST),
  );
  if (k.overflow !== undefined)
    dev.queue.writeBuffer(out, flagsOffsetOf(k, n) * 4, new Uint32Array(k.overflow.rules.length));
  const hadSub = buf.of('persub');
  const persub = buf.sized(
    'persub',
    (s.mirrors.length + s.timings.length + s.reads.length + s.hosted.length) * 4,
    Usage.STORAGE | Usage.COPY_DST,
  );
  dev.queue.writeBuffer(t, 0, table.rows);
  const data = regions.data;
  if (s.stale || v !== had) {
    if (regions.length > 0) dev.queue.writeBuffer(v, 0, data.subarray(0, regions.length));
  } else writeRanges(dev, v, 0, data, s.placed.changed);
  const enc = dev.createCommandEncoder();
  s.mirrors.upload(dev, persub, persub !== hadSub);
  s.timings.upload(dev, enc, persub, s.stale || persub !== hadSub);
  s.reads.upload(dev, persub);
  s.hosted.upload(dev, persub);
  dev.queue.writeBuffer(f, 0, new Uint32Array([table.count, n, 0, 0]));
  const group = buf.bind(s.pipeline, layoutOf(dev));
  const pass = enc.beginComputePass();
  pass.setPipeline(s.pipeline);
  pass.setBindGroup(0, group);
  pass.dispatchWorkgroups(...groupsFor(n, dev.limits?.maxComputeWorkgroupsPerDimension));
  pass.end();
  dev.queue.submit([enc.finish()]);
  for (const o of k.outputs)
    outputs.set(o.name, {
      buffer: out,
      offset: offsetOf(o, n) * 4,
      stride: o.axes * 4,
      axes: o.axes,
    });
  return out;
}
