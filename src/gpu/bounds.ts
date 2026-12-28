import { production } from '../warn.js';
import { type Kernel, sizeOf } from './kernel.js';
import type { Runner } from './runner.js';
import type { ChannelCode } from './wgsl/channels.js';

const ALL = ', so every channel stays on the CPU';

/**
 * Why a fold of `channels` for `n` subjects, by a kernel over `runners`, cannot bind its output or
 * subjects buffer within `limit` bytes; null where both fit. `within` keeps each voice's own share
 * of the values and per-subject buffers inside it.
 */
export function overBinding(
  channels: ReadonlyMap<string, ChannelCode>,
  runners: readonly Runner[],
  n: number,
  limit: number,
): string | null {
  let axes = 0;
  let flags = 0;
  const diagnostics = !production();
  for (const c of channels.values()) {
    axes += c.axes;
    if (diagnostics && c.ordered !== undefined) flags++;
  }
  const fields = new Set(runners.flatMap((r) => r.fields)).size;
  return bindingRoom(axes * n + flags, fields, n, limit);
}

/** Why the actual kernel selected for the fold cannot bind its buffers. */
export function overKernel(k: Kernel, n: number, limit: number): string | null {
  return bindingRoom(sizeOf(k, n), k.fields.length, n, limit);
}

function bindingRoom(output: number, fields: number, n: number, limit: number): string | null {
  if (output * 4 > limit)
    return `its channels would take the output buffer past the largest the device binds${ALL}`;
  if (Math.max(1, fields) * n * 4 > limit)
    return `the subjects' fields would take the subjects buffer past the largest the device binds${ALL}`;
  return null;
}

/**
 * Why a voice taking `values` and `persub` f32s cannot join voices already taking `before`'s, in
 * the values and per-subject buffers within `limit` bytes each; null where it fits.
 */
export function overRoom(
  before: { readonly values: number; readonly persub: number },
  values: number,
  persub: number,
  limit: number,
): string | null {
  if ((before.values + values) * 4 > limit)
    return 'its numbers would take the values buffer past the largest the device binds';
  if ((before.persub + persub) * 4 > limit)
    return "its subjects' runs would take the per-subject buffer past the largest the device binds";
  return null;
}

/** Why a frame's table of `bytes` cannot bind within `limit`; null where it fits. */
export function overTable(bytes: number, limit: number): string | null {
  return bytes > limit
    ? `its voices would take the table buffer past the largest the device binds${ALL}`
    : null;
}
