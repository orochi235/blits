import { shared } from '../../shared.js';
import type { StoredWidth } from '../../types/channel.js';
import type { Channel, Omissible } from '../../types.js';
import { owned } from './blank.js';
import {
  checkArrayWidth,
  isVec,
  keepsEnds,
  lerpInto,
  lerpNumber,
  rememberKind,
  widen,
} from './channels.js';

/**
 * What `mean` takes.
 *
 * @category channel
 */
export interface MeanOptions<V> {
  /** How to interpolate between two values. Required except for numeric means. */
  lerp?: (a: V, b: V, u: number) => V;
  /** Stored array length, including for a subject no voice writes. Needed to pull array columns. */
  width?: V extends readonly number[] ? V['length'] : never;
}

/** Marks staged deltas whose nonprimitive mean inputs already belong to the fold. */
export const meansOwned = Symbol('owned mean inputs');
export type StagedDelta = Record<string, unknown> & { [meansOwned]?: true };

declare const widthlessMean: unique symbol;

/**
 * An omissible mean whose options do not guarantee a stored width.
 * @internal
 */
export type WidthlessMean<V> = Omissible<V> & { readonly [widthlessMean]: true };

const means = shared<object, true | readonly Channel<unknown>[]>('mean@2');

/**
 * A channel whose value is the weighted mean of the voices writing it, with no rest: two voices
 * at weight 0.5 give the point halfway between their values, and one voice alone, at any weight
 * above 0, gives its own. So a crossfade between two voices travels from one value to the other,
 * and a voice fading out alone holds its value until it stops. With no voice writing it, a pose
 * omits this channel, and the host keeps what it last had. Declare its pose field optional. The
 * mean is taken through `lerp`, a number's by default; pass one for any other value. For goals and
 * targets that should blend rather than switch; `last` switches.
 *
 * @category channel
 */
export function mean(opts?: MeanOptions<number>): Omissible<number>;
export function mean<V extends readonly number[]>(
  opts: MeanOptions<V> & { width: V['length']; lerp: NonNullable<MeanOptions<V>['lerp']> },
): Omissible<V> & StoredWidth;
export function mean<V>(
  opts: MeanOptions<V> & Required<Pick<MeanOptions<V>, 'lerp'>>,
): WidthlessMean<V>;
export function mean<V>(opts?: MeanOptions<V>): Channel<V> {
  const lerp = opts?.lerp ?? (lerpNumber as unknown as (a: V, b: V, u: number) => V);
  if (opts?.lerp === undefined) keepsEnds(lerp);
  const channel: Channel<V> = {
    kind: opts?.lerp === undefined ? 'mean' : undefined,
    merge: (_a, b) => b,
    lerp,
  };
  if (opts?.width !== undefined) {
    checkArrayWidth('mean', opts.width);
    widen(channel as Channel<unknown>, opts.width);
  }
  markMean(channel as Channel<unknown>);
  rememberKind(channel as Channel<unknown>);
  return channel;
}

/** Records that `channel` folds as a mean, as `vec` does for one whose every member does. */
export function markMean(channel: Channel<unknown>, members?: readonly Channel<unknown>[]): void {
  means.set(channel.merge, members ?? true);
}

/** Whether the channel still uses a mean's merge rule, which takes its current interpolation. */
export function isMean(channel: Channel<unknown>): boolean {
  const rule = means.get(channel.merge);
  return rule === true || rule?.every(isMean) === true;
}

/** A pose's weight taken so far by each mean channel, by slot; valid where the pose holds a value. */
const taken = new WeakMap<object, Float64Array>();

/**
 * Folds `value` at weight `w` into the mean `channel` holds at `key` in `pose`: the first writer's
 * value, then each next one lerped toward by its share of the weight so far. `slot` and `slots`
 * number the channel among the pose's channels. The pose owns the accumulator before another writer can run.
 */
export function foldMean(
  pose: Record<string, unknown>,
  key: string,
  slot: number,
  slots: number,
  channel: Channel<unknown>,
  value: unknown,
  w: number,
  valueOwned = false,
): void {
  let weights = taken.get(pose);
  if (weights === undefined || weights.length < slots) {
    weights = new Float64Array(slots);
    taken.set(pose, weights);
  }
  const was = pose[key];
  if (was === undefined) {
    weights[slot] = w;
    pose[key] = valueOwned ? value : owned(channel, value);
    return;
  }
  const total = (weights[slot] as number) + w;
  weights[slot] = total;
  const r = channel.lerp(was, value, w / total);
  // A stock vec makes its own array. A custom lerp can return a buffer it reuses.
  pose[key] =
    r === was ||
    (r === value && valueOwned) ||
    (typeof r !== 'object' && typeof r !== 'function') ||
    r === null ||
    (r !== value && channel.copy === undefined && isVec(channel) && lerpInto(channel) !== undefined)
      ? r
      : owned(channel, r);
}
