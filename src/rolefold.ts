import { foldNumber, lerpInto, numericOf } from './channels.js';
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
 * among sums, folded axis by axis. A channel that folds as a whole, as `quat` does, is lerped and
 * folded by its own arithmetic, each member weighed by its weight on the first axis. A channel
 * with a band throws.
 *
 * @category channel
 */
export function role(channel: Channel<number> | Channel<number[]>): RoleFold {
  const n = numericOf(channel as Channel<unknown>);
  if (n?.op === 'own') return whole(channel as Channel<number[]>, n.axes);
  if (n === undefined || n.op === 'last')
    throw new Error(`blits: role takes a channel with no band, not ${channel.kind}`);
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

/** `role` for a channel that folds as a whole: its members lerped in one by one through the
 *  channel's own `lerp`, as a mix lerps them, then folded into its rest at the weight taken. */
function whole(channel: Channel<number[]>, axes: number): RoleFold {
  const rest = channel.rest;
  if (
    !Array.isArray(rest) ||
    rest.length !== axes ||
    (channel.fold === undefined && channel.scale === undefined)
  )
    throw new Error(`blits: role takes a channel with no band, not ${channel.kind}`);
  const into = lerpInto(channel as Channel<unknown>);
  const lerp = (out: number[], a: number[], b: number[], u: number): number[] =>
    into ? (into(out, a, b, u) as number[]) : channel.lerp(a, b, u);
  let acc = new Array<number>(axes).fill(0);
  let spare = new Array<number>(axes).fill(0);
  const member = new Array<number>(axes).fill(0);
  const fold = (
    values: ArrayLike<number>,
    weights: ArrayLike<number>,
    members: number,
    out: Float64Array,
    at: number,
    taken?: Float64Array,
    takenAt = 0,
  ): void => {
    let total = 0;
    for (let m = 0; m < members; m++) {
      const w = weights[m] as number;
      if (!(w > 0)) continue;
      total += w;
      for (let a = 0; a < axes; a++) member[a] = values[a * members + m] as number;
      if (total === w) {
        for (let a = 0; a < axes; a++) acc[a] = member[a] as number;
        continue;
      }
      const next = lerp(spare, acc, member, w / total);
      spare = acc;
      acc = next;
    }
    if (taken !== undefined) for (let a = 0; a < axes; a++) taken[takenAt + a] = total;
    const held = total > 1 ? 1 : total;
    const base = rest.slice();
    const folded = !(total > 0)
      ? base
      : channel.fold
        ? channel.fold(base, acc, held)
        : channel.merge(base, (channel.scale as (v: number[], w: number) => number[])(acc, held));
    for (let a = 0; a < axes; a++) out[at + a] = folded[a] as number;
  };
  return Object.assign(fold, { axes }) as RoleFold;
}
