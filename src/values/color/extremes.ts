import {
  keptBounds,
  kindOf,
  lerpNumber,
  type NumberOptions,
  rememberKind,
  times,
} from '../../engine/fold/channels.js';
import { shared } from '../../shared.js';
import type { Channel, Resting } from '../../types.js';

/** What `min`, `norm`, and the number blend modes `screen` and `darken` made, keyed by the channel itself, so another engine can trust its math. */
export type Extreme =
  | { readonly op: 'min'; readonly top: number }
  | { readonly op: 'norm'; readonly power: number }
  | { readonly op: 'screen' };

export type Arithmetic = Pick<Channel<unknown>, 'merge' | 'scale' | 'lerp' | 'fold'>;
export const arithmeticOf = ({ merge, scale, lerp, fold }: Channel<unknown>): Arithmetic => ({
  merge,
  scale,
  lerp,
  fold,
});
export const sameArithmetic = (channel: Channel<unknown>, original?: Arithmetic): boolean =>
  original === undefined ||
  (channel.merge === original.merge &&
    channel.scale === original.scale &&
    channel.lerp === original.lerp &&
    channel.fold === original.fold);

export const extremes = shared<object, Extreme & { arithmetic?: Arithmetic }>('extreme@1');

export function noteExtreme(channel: Channel<unknown>, rule: Extreme): void {
  rememberKind(channel);
  extremes.set(channel, { ...rule, arithmetic: arithmeticOf(channel) });
}

/** The arithmetic of a channel `min` or `norm` made; undefined for any other. */
export function extremeOf(channel: Channel<unknown>): Extreme | undefined {
  const rule = extremes.get(channel);
  return sameArithmetic(channel, rule?.arithmetic) ? rule : undefined;
}

/**
 * A number where the smallest contribution wins, resting at the top of its bounds, or at 1 without
 * any.
 *
 * A weight fades a contribution toward that rest before the comparison, so a fading voice gives way
 * once another's value falls below its faded one. No result exceeds the rest. For a radius or speed
 * limit, set a finite top bound at least as large as the greatest value in those units, such as
 * `min({ bounds: [0, 400] })` for a radius in pixels. `darken` rests at 1.
 *
 * @category channel
 */
export function min(opts?: NumberOptions): Resting<number> {
  const bounds = keptBounds('min', opts?.bounds);
  const top = bounds?.[1] ?? 1;
  if (!Number.isFinite(top))
    throw new RangeError(`blits: min rests at its top bound, which has to be finite, not ${top}`);
  const channel: Resting<number> = {
    kind: kindOf('min', bounds),
    bounds,
    rest: top,
    merge: (a, b) => (a < b ? a : b),
    scale: (v, w) => (w === 1 ? v : top + (v - top) * w),
    lerp: lerpNumber,
  };
  noteExtreme(channel, { op: 'min', top });
  return channel;
}

/**
 * What `norm` takes.
 *
 * @category channel
 */
export interface NormOptions extends NumberOptions {
  /**
   * How close the fold is to `max`: at 1 the contributions add, as `sum` does; the higher it goes,
   * the more the largest decides. Default 2. At least 1, and finite.
   */
  power?: number;
}

/**
 * A number whose contributions combine between adding and taking the largest, resting at 0: the
 * `power`-th root of the sum of their `power`-th powers, each keeping its sign. Two voices at 1 give
 * 2 under `sum` and 1 under `max`, and √2 here at the default power of 2. One voice alone gives its
 * own value, and the result is smooth as one overtakes another, where `max` has a corner. A weight
 * scales a contribution toward 0 first. For overlapping lights, glows and intensities that should
 * build up a little but not pile up. Rounding can lose a quiet contribution when louder voices cancel,
 * making the result depend on cue order. The quieter the contribution, the lower the power where
 * this can happen, about 16 for a contribution a tenth as large.
 *
 * @category channel
 */
export function norm(opts?: NormOptions): Resting<number> {
  const p = opts?.power ?? 2;
  if (!(p >= 1 && Number.isFinite(p)))
    throw new RangeError(`blits: norm takes a finite power of at least 1, not ${p}`);
  const bounds = keptBounds('norm', opts?.bounds);
  const q = 1 / p;
  const up = (v: number) => Math.sign(v) * Math.abs(v) ** p;
  const channel: Resting<number> = {
    kind: kindOf(`norm(${p})`, bounds),
    bounds,
    rest: 0,
    merge: (a, b) => {
      if (a === 0) return b;
      if (b === 0) return a;
      const scale = Math.max(Math.abs(a), Math.abs(b));
      if (p === 1 || !Number.isFinite(scale)) return a + b;
      const sum = up(a / scale) + up(b / scale);
      return Math.sign(sum) * Math.abs(sum) ** q * scale;
    },
    scale: times,
    lerp: lerpNumber,
  };
  noteExtreme(channel, { op: 'norm', power: p });
  return channel;
}
