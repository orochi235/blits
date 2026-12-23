import type { Channel } from '../../../types.js';
import { meanTurn, shortWay } from '../../../values/geometry/turns.js';
import { foldNumber, lerpInto, lerpNumber, numericOf } from '../channels.js';
import { memberValue } from '../vec/member-value.js';
import { membersOf } from '../vec/members.js';
import { roleTravelOf } from './first.js';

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
 * folded by its own arithmetic, each member weighed by its weight on the first axis. So is each
 * member of a `vec` with a member wider than one axis, weighed by its weight on that member's first
 * axis. A channel with a band throws.
 *
 * @category channel
 */
export function role(channel: Channel<number> | Channel<number[]>): RoleFold {
  const n = numericOf(channel as Channel<unknown>);
  if (n?.op === 'own' && membersOf(channel as Channel<unknown>) !== undefined)
    return byMember(channel as Channel<number[]>);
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
  const results = new Float64Array(axes);
  const totals = new Float64Array(axes);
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
        for (let i = from; i < to; i++) {
          const w = weights[i] as number;
          if (!(w > 0)) continue;
          const value = values[i] as number;
          const next = total + w;
          v = total === 0 ? value : lerpNumber(v, value, w / next);
          total = next;
        }
      }
      totals[a] = total;
      const rest = rests[a] as number;
      if (!(total > 0)) {
        results[a] = rest;
        continue;
      }
      const held = total > 1 ? 1 : total;
      results[a] = turn > 0 ? rest + shortWay(v, turn) * held : foldNumber(op, rest, v, held);
    }
    for (let a = 0; a < axes; a++) {
      if (taken !== undefined) taken[takenAt + a] = totals[a] as number;
      out[at + a] = results[a] as number;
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
  const role = roleTravelOf(channel as Channel<unknown>);
  const lerp = (out: number[], a: number[], b: number[], u: number): number[] =>
    into ? (into(out, a, b, u) as number[]) : (role?.travel ?? channel.lerp)(a, b, u);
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
        const first = role === undefined ? member : role.first(member);
        for (let a = 0; a < axes; a++) acc[a] = first[a] ?? 0;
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
        : channel.merge(
            base,
            (channel.scale as (v: number[], w: number) => number[]).call(channel, acc, held),
          );
    for (let a = 0; a < axes; a++) out[at + a] = folded[a] as number;
  };
  return Object.assign(fold, { axes }) as RoleFold;
}

/**
 * `role` for a `vec` with a member wider than one axis: each member's alternatives lerped in one by
 * one through the member's own `lerp`, as a mix lerps the whole value, then folded into the
 * member's rest at the weight its first axis took.
 */
function byMember(channel: Channel<number[]>): RoleFold {
  const members = membersOf(channel as Channel<unknown>) ?? [];
  const axes = (channel.rest as number[] | undefined)?.length ?? 0;
  if (channel.rest === undefined || channel.scale === undefined)
    throw new Error(`blits: role takes a channel with no band, not ${channel.kind}`);
  const fold = (
    values: ArrayLike<number>,
    weights: ArrayLike<number>,
    count: number,
    out: Float64Array,
    at: number,
    taken?: Float64Array,
    takenAt = 0,
  ): void => {
    for (const m of members) {
      if (m.axes === 0) continue;
      const of = m.of;
      const { role } = m;
      let acc: unknown;
      let total = 0;
      for (let i = 0; i < count; i++) {
        const w = weights[m.at * count + i] as number;
        if (!(w > 0)) continue;
        total += w;
        if (m.turn > 0) continue;
        let v: unknown = values[m.at * count + i];
        if (m.array) {
          const raw: number[] = [];
          for (let a = 0; a < m.axes; a++) {
            const x = values[(m.at + a) * count + i];
            if (x !== undefined) raw[a] = x;
          }
          v = memberValue({ of, at: 0, axes: m.axes }, raw);
        }
        acc =
          total === w
            ? (role?.first(v as number[]) ?? v)
            : role?.travel
              ? role.travel(acc as number[], v as number[], w / total)
              : of.lerp(acc, v, w / total);
      }
      if (m.turn > 0 && total > 0)
        acc = meanTurn(values, weights, m.at * count, (m.at + 1) * count, m.turn);
      if (taken !== undefined) for (let a = 0; a < m.axes; a++) taken[takenAt + m.at + a] = total;
      const rest = !m.array ? of.rest : (of.rest as number[]).slice();
      const held = total > 1 ? 1 : total;
      const r: unknown = !(total > 0)
        ? rest
        : of.fold
          ? of.fold(rest, acc, held)
          : of.merge(rest, (of.scale as (v: unknown, w: number) => unknown).call(of, acc, held));
      if (!m.array) out[at + m.at] = r as number;
      else for (let a = 0; a < m.axes; a++) out[at + m.at + a] = (r as number[])[a] as number;
    }
  };
  return Object.assign(fold, { axes }) as RoleFold;
}
