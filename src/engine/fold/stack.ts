import type { Channel, Kit } from '../../types.js';
import { copy, first } from '../mix/debug/clone.js';
import { checkFoldCopy, inherited, ownProto, plainDelta } from './blank.js';
import { STOCK_BAND } from './channels.js';
import { bound, merged } from './fold.js';

/**
 * Folds deltas into one pose by a kit's arithmetic, with no mix and no clock. It folds them in
 * order, and gives what a mix gives for voices contributing these deltas at these weights. Each
 * channel starts at its rest, a weight (default 1, held to 0..1) fades a delta toward rest, and the
 * pose is clamped to each channel's bounds. A channel with no rest takes the last delta a mix's
 * default band switches on, any weight above 0, and stays undefined where none is.
 *
 * @category channel
 */
export function fold<O>(
  kit: Kit<O>,
  deltas: readonly Partial<O>[],
  weights?: readonly number[],
): O {
  const pose: Record<string, unknown> = {};
  const names = Object.keys(kit as object);
  for (const key of names) {
    if (key === '__proto__' && !Object.hasOwn(pose, key)) ownProto(pose);
    const channel = (kit as Record<string, Channel<unknown>>)[key] as Channel<unknown>;
    checkFoldCopy(channel, key);
    const rest = channel.rest;
    pose[key] = rest === undefined ? undefined : channel.copy ? channel.copy(rest) : copy(rest);
  }
  for (let i = 0; i < deltas.length; i++) {
    const given = weights?.[i] ?? 1;
    const w = given > 1 ? 1 : given;
    if (!(w > 0)) continue;
    const delta = deltas[i] as Record<string, unknown>;
    let plain: boolean | undefined;
    for (const key of names) {
      const read = delta[key];
      plain ??= plainDelta(delta);
      const value = inherited(delta, key, read, plain) ? undefined : read;
      if (value === undefined) continue;
      const channel = (kit as Record<string, Channel<unknown>>)[key] as Channel<unknown>;
      if (channel.rest !== undefined && channel.scale)
        pose[key] = channel.fold
          ? channel.fold(pose[key], value, w)
          : merged(channel, pose[key], channel.scale(value, w));
      else if (w >= STOCK_BAND.on)
        pose[key] = pose[key] === undefined ? first(value) : merged(channel, pose[key], value);
    }
  }
  for (const key of names) {
    const channel = (kit as Record<string, Channel<unknown>>)[key] as Channel<unknown>;
    if (channel.bounds) pose[key] = bound(channel, pose[key]);
  }
  return pose as O;
}
