import type { Channel, Kit } from '../../types.js';
import { checkInkReplacement } from '../../values/color/color.js';
import { checkFold, owned } from './blank.js';
import { namesOf, STOCK_BAND } from './channels.js';
import { bound } from './fold.js';
import { foldMean, isMean } from './mean.js';
import { closeLent, contributed, merged, openLent } from './take.js';

/**
 * Folds deltas into one pose by a kit's arithmetic, with no mix and no clock. It folds them in
 * order, and gives what a mix gives for voices contributing these deltas at these weights. Each
 * channel starts at its rest, a weight (default 1, held to 0..1) fades a delta toward rest, and the
 * pose is clamped to each channel's bounds. For a channel without a rest, the mix's default band
 * admits deltas above weight 0. The first supplies the initial value, and the channel's merge
 * combines the rest. The field is absent if the band admits none.
 *
 * @category channel
 */
export function fold<O>(
  kit: Kit<O>,
  deltas: readonly Partial<O>[],
  weights?: readonly number[],
): O {
  const pose: Record<string, unknown> = {};
  const names = namesOf(kit);
  for (const key of names) {
    const channel = (kit as Record<string, Channel<unknown>>)[key] as Channel<unknown>;
    checkFold(channel, key);
    const rest = channel.rest;
    if (rest !== undefined) pose[key] = owned(channel, rest);
  }
  const outer = openLent();
  try {
    for (let i = 0; i < deltas.length; i++) {
      const given = weights?.[i] ?? 1;
      const w = given > 1 ? 1 : given;
      if (!(w > 0)) continue;
      const delta = deltas[i] as Record<string, unknown>;
      for (const key of names) {
        const value = delta[key];
        if (value === undefined) continue;
        const channel = (kit as Record<string, Channel<unknown>>)[key] as Channel<unknown>;
        if (channel.rest !== undefined && channel.scale)
          pose[key] = channel.fold
            ? channel.fold(pose[key], value, w)
            : merged(channel, key, pose[key], channel.scale(value, w));
        else if (isMean(channel))
          foldMean(pose, key, names.indexOf(key), names.length, channel, value, w);
        else if (w >= STOCK_BAND.on) {
          if (channel.kind === 'ink(last)') checkInkReplacement(value);
          pose[key] = contributed(channel, key, pose[key], value);
        }
      }
    }
  } finally {
    closeLent(pose, outer);
  }
  for (const key of names) {
    const channel = (kit as Record<string, Channel<unknown>>)[key] as Channel<unknown>;
    if (channel.bounds && Object.hasOwn(pose, key)) pose[key] = bound(channel, pose[key]);
  }
  return pose as O;
}
