import { foldNumber, numericOf } from './channels.js';
import { meanTurn, shortWay } from './turns.js';
import type { Channel } from './types.js';

/**
 * One subject's alternatives folded as a role's members fold in a mix, read from flat arrays: see
 * {@link role}.
 *
 * @category channel
 */
export interface RoleFold {
  /** The channel's axes: 1 for a number channel. */
  readonly axes: number;
  /**
   * Folds `members` alternatives into `out` from `at`, one number an axis. Member `m`'s value on
   * axis `a` is `values[a * members + m]` and the weight it gives that axis is
   * `weights[a * members + m]`; a weight of 0 or less leaves the member out of that axis. Where
   * `taken` is given, the weight holding each axis, their sum and not held to 1, goes into it from
   * `takenAt`.
   */
  (
    values: ArrayLike<number>,
    weights: ArrayLike<number>,
    members: number,
    out: Float64Array,
    at: number,
    taken?: Float64Array,
    takenAt?: number,
  ): void;
}

/**
 * A role's fold over flat arrays, with no mix and no clock, for alternatives a host keeps in
 * columns of its own and reweighs every frame. It gives what a mix gives for voices in one role
 * writing these values at these weights to one subject: on each axis the members are averaged by
 * weight, an angle to the direction they average to the short way round, and the average folds
 * into the channel's rest at the weight the members hold that axis by, held to 1. It is not
 * clamped to the channel's bounds, which a mix applies to the whole pose.
 *
 * Takes a `sum`, `mul`, `max` or `angle`, or a `vec` whose axes all share one of those, angles
 * among sums; a channel with a band or arithmetic of its own throws.
 *
 * @category channel
 */
export function role(channel: Channel<number> | Channel<number[]>): RoleFold {
  const n = numericOf(channel as Channel<unknown>);
  if (n === undefined || n.op === 'last' || n.op === 'own')
    throw new Error(`blits: role takes a sum, mul, max, angle or vec of them, not ${channel.kind}`);
  const op = n.op;
  const axes = n.axes;
  const turns = Float64Array.from({ length: axes }, (_, a) => n.turns?.[a] ?? n.turn ?? 0);
  const restOf =
    typeof channel.rest === 'number'
      ? () => channel.rest as number
      : (a: number) => (channel.rest as number[] | undefined)?.[a] ?? 0;
  const rests = Float64Array.from({ length: axes }, (_, a) => restOf(a));
  const fold = (
    values: ArrayLike<number>,
    weights: ArrayLike<number>,
    members: number,
    out: Float64Array,
    at: number,
    taken?: Float64Array,
    takenAt = 0,
  ): void => {
    for (let a = 0; a < axes; a++) {
      const from = a * members;
      const to = from + members;
      const turn = turns[a] as number;
      let total = 0;
      let v = 0;
      if (turn > 0) {
        for (let i = from; i < to; i++) {
          const w = weights[i] as number;
          if (w > 0) total += w;
        }
        if (total > 0) v = meanTurn(values, weights, from, to, turn);
      } else {
        // The mean a mix reaches lerping each member into those before it, in one division.
        let sum = 0;
        for (let i = from; i < to; i++) {
          const w = weights[i] as number;
          if (!(w > 0)) continue;
          total += w;
          sum += w * (values[i] as number);
        }
        if (total > 0) v = sum / total;
      }
      if (taken !== undefined) taken[takenAt + a] = total;
      const rest = rests[a] as number;
      if (!(total > 0)) {
        out[at + a] = rest;
        continue;
      }
      const held = total > 1 ? 1 : total;
      out[at + a] = turn > 0 ? rest + shortWay(v, turn) * held : foldNumber(op, rest, v, held);
    }
  };
  return Object.assign(fold, { axes }) as RoleFold;
}
