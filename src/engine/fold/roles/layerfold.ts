import type { Channel } from '../../../types.js';
import { meanTurn, shortWay } from '../../../values/geometry/turns.js';
import { lerpNumber, numericOf } from '../channels.js';

/**
 * How one contribution in a {@link layered} fold lays over those before it: `mix` folds with its
 * neighbors as alternatives, as a role's members do; `replace` covers all that is under it by its
 * weight; `add` adds its value onto it by its weight, covering nothing.
 *
 * @category channel
 */
export const LAYER = { mix: 0, replace: 1, add: 2 } as const;

/**
 * A {@link LAYER} mode as a number, which a host keeps in a column.
 *
 * @category channel
 */
export type LayerMode = (typeof LAYER)[keyof typeof LAYER];

/**
 * One subject's contributions folded in order over flat arrays: see {@link layered}.
 *
 * @category channel
 */
export interface LayerFold {
  /** The channel's axes: 1 for a number channel. */
  readonly axes: number;
  /**
   * Folds `members` contributions, bottom first, into `out` from `at`, one number an axis. Member
   * `m`'s value on axis `a` is `values[a * members + m]`, the weight it gives that axis
   * `weights[a * members + m]`, and its mode `modes[m]`. Where `taken` is given, the share of each
   * axis the members cover, held to 1, goes into it from `takenAt`: an `add` covers none.
   */
  (
    values: ArrayLike<number>,
    weights: ArrayLike<number>,
    modes: ArrayLike<number>,
    members: number,
    out: Float64Array,
    at: number,
    taken?: Float64Array,
    takenAt?: number,
  ): void;
}

/**
 * A fold over an ordered list of contributions to one subject, with no mix and no clock, for
 * layers a host keeps in columns of its own, as Web Animations composites effects. From the
 * channel's rest, bottom first, each run of `mix` members folds as {@link role} folds them, its
 * average reached from what is under it at the weight they hold the axis by; a `replace` member is
 * a run of its own; an `add` member adds its value times its weight, held to 1. A role's members
 * are alternatives, and every contribution in a layered fold is one where none composites.
 *
 * Takes a `sum` or `angle`, or a `vec` of those, folded axis by axis; an angle's run meets what is
 * under it the short way round. Anything else throws.
 *
 * @category channel
 */
export function layered(channel: Channel<number> | Channel<number[]>): LayerFold {
  const n = numericOf(channel as Channel<unknown>);
  if (n === undefined || n.op !== 'sum')
    throw new Error(
      `blits: layered takes a sum or angle channel, or a vec of them, not ${channel.kind}`,
    );
  const axes = n.axes;
  const rests = Float64Array.from({ length: axes }, (_, a) =>
    typeof channel.rest === 'number'
      ? channel.rest
      : ((channel.rest as number[] | undefined)?.[a] ?? 0),
  );
  const turns = Float64Array.from({ length: axes }, (_, a) => n.turns?.[a] ?? n.turn ?? 0);
  const acc = new Float64Array(axes);
  const open = new Float64Array(axes);
  let distances = new Float64Array(1);
  let shares = new Float64Array(1);

  const fold = (
    values: ArrayLike<number>,
    weights: ArrayLike<number>,
    modes: ArrayLike<number>,
    members: number,
    out: Float64Array,
    at: number,
    taken?: Float64Array,
    takenAt = 0,
  ): void => {
    for (let a = 0; a < axes; a++) {
      acc[a] = rests[a] as number;
      open[a] = 1;
    }
    let i = 0;
    while (i < members) {
      const mode = modes[i];
      if (mode === LAYER.add) {
        for (let a = 0; a < axes; a++) {
          const w = weights[a * members + i] as number;
          if (w > 0)
            acc[a] = (acc[a] as number) + (values[a * members + i] as number) * (w > 1 ? 1 : w);
        }
        i++;
        continue;
      }
      let j = i + 1;
      if (mode === LAYER.mix) while (j < members && modes[j] === LAYER.mix) j++;
      // The run as a role folds it, each member a distance from what is under it.
      for (let a = 0; a < axes; a++) {
        const from = a * members;
        const under = acc[a] as number;
        const turn = turns[a] as number;
        let total = 0;
        let v = 0;
        if (turn > 0) {
          const k = j - i;
          if (distances.length < k) {
            distances = new Float64Array(k);
            shares = new Float64Array(k);
          }
          for (let m = 0; m < k; m++) {
            const w = weights[from + i + m] as number;
            distances[m] = (values[from + i + m] as number) - under;
            shares[m] = w;
            if (w > 0) total += w;
          }
          if (!(total > 0)) continue;
          v = shortWay(meanTurn(distances, shares, 0, k, turn), turn);
        } else {
          for (let m = from + i; m < from + j; m++) {
            const w = weights[m] as number;
            if (!(w > 0)) continue;
            const d = (values[m] as number) - under;
            const next = total + w;
            v = total === 0 ? d : lerpNumber(v, d, w / next);
            total = next;
          }
          if (!(total > 0)) continue;
        }
        const held = total > 1 ? 1 : total;
        acc[a] = under + v * held;
        open[a] = (open[a] as number) * (1 - held);
      }
      i = j;
    }
    for (let a = 0; a < axes; a++) {
      out[at + a] = acc[a] as number;
      if (taken !== undefined) taken[takenAt + a] = 1 - (open[a] as number);
    }
  };
  return Object.assign(fold, { axes }) as LayerFold;
}
