import type { Channel } from '../../../types.js';
import { meanTurn, shortWay } from '../../../values/geometry/turns.js';
import { foldNumber, lerpInto, lerpNumber, numericOf, stableLerpResult } from '../channels.js';
import { foldMemberValue, memberValue } from '../vec/member-value.js';
import {
  customVecFold,
  customVecLerp,
  type Member,
  membersOf,
  memberTurns,
} from '../vec/members.js';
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
  if (membersOf(channel as Channel<unknown>) !== undefined && (n?.op === 'own' || n === undefined))
    return independentScratch(() => byMember(channel as Channel<number[]>));
  if (n?.op === 'own') return independentScratch(() => whole(channel as Channel<number[]>, n.axes));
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
  const travel = role?.travel ?? channel.lerp.bind(channel);
  const lerp = (out: number[], a: number[], b: number[], u: number): number[] =>
    into ? (into(out, a, b, u) as number[]) : travel(a, b, u);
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
      const outOwned = spare;
      spare = acc;
      if (next !== outOwned) for (let a = 0; a < axes; a++) outOwned[a] = next[a] ?? 0;
      acc = outOwned;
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
  const tally = { total: 0 };
  const members = (membersOf(channel as Channel<unknown>) ?? []).map((m) => ({
    m,
    average: memberAverage(m, tally),
  }));
  const axes = (channel.rest as number[] | undefined)?.length ?? 0;
  if (channel.rest === undefined || channel.scale === undefined)
    throw new Error(`blits: role takes a channel with no band, not ${channel.kind}`);
  const results = new Float64Array(axes);
  const totals = new Float64Array(axes);
  const customLerp = customVecLerp(channel as Channel<unknown>);
  const customFold = customVecFold(channel as Channel<unknown>);
  const wholeFold = customLerp ? whole(channel, axes) : undefined;
  const averageValues: number[] = customFold ? new Array<number>(axes).fill(0) : [];
  const memberValues: unknown[] = customFold ? new Array<unknown>(axes) : [];
  const applyMember = (m: Member, value: unknown, total: number): void => {
    const of = m.of;
    const rest = !m.array ? of.rest : (of.rest as number[]).slice();
    const folded = total > 0 ? foldMemberValue(of, rest, value, Math.min(1, total)) : rest;
    if (!m.array) results[m.at] = folded as number;
    else for (let a = 0; a < m.axes; a++) results[m.at + a] = (folded as number[])[a] as number;
  };
  const fold = (
    values: ArrayLike<number>,
    weights: ArrayLike<number>,
    count: number,
    out: Float64Array,
    at: number,
    taken?: Float64Array,
    takenAt = 0,
  ): void => {
    if (wholeFold !== undefined) {
      let even = true;
      for (let a = 1; a < axes && even; a++)
        for (let i = 0; i < count && even; i++)
          even = Math.max(0, weights[a * count + i] ?? 0) === Math.max(0, weights[i] ?? 0);
      if (even) {
        wholeFold(values, weights, count, out, at, taken, takenAt);
        return;
      }
    }
    for (const { m, average } of members) {
      if (m.axes === 0) continue;
      tally.total = 0;
      const acc = average(values, weights, count, m.at, m.at * count);
      const total = tally.total;
      if (taken !== undefined || customFold) totals.fill(total, m.at, m.at + m.axes);
      if (customFold) {
        memberValues[m.at] = acc;
        for (let a = 0; a < m.axes; a++)
          averageValues[m.at + a] =
            (m.array ? (acc as number[] | undefined)?.[a] : (acc as number | undefined)) ?? 0;
      } else applyMember(m, acc, total);
    }
    if (customFold) {
      const total = totals[0] ?? 0;
      if (total > 0 && totals.every((weight) => weight === total))
        results.set(
          foldMemberValue(
            channel,
            (channel.rest as number[]).slice(),
            averageValues,
            Math.min(1, total),
          ),
        );
      else
        for (const { m } of members)
          if (m.axes > 0) applyMember(m, memberValues[m.at], totals[m.at] as number);
    }
    // Read every member before writing to either possibly overlapping buffer.
    if (taken !== undefined)
      for (let a = 0; a < axes; a++) taken[takenAt + a] = totals[a] as number;
    for (let a = 0; a < axes; a++) out[at + a] = results[a] as number;
  };
  return Object.assign(fold, { axes }) as RoleFold;
}

/** Separates scratch when a custom callback reenters the same public fold. */
function independentScratch(make: () => RoleFold): RoleFold {
  const fold = make();
  let active = false;
  let nested: RoleFold | undefined;
  const read: (...args: Parameters<RoleFold>) => void = (
    values,
    weights,
    count,
    out,
    at,
    taken,
    takenAt,
  ) => {
    if (active) {
      nested ??= independentScratch(make);
      nested(values, weights, count, out, at, taken, takenAt);
      return;
    }
    active = true;
    try {
      fold(values, weights, count, out, at, taken, takenAt);
    } finally {
      active = false;
    }
  };
  return Object.assign(read, { axes: fold.axes });
}

/** Plan the member walk once. Nested axes inherit the enclosing member's weight. */
function memberAverage(
  m: Member,
  tally: { total: number },
): (
  values: ArrayLike<number>,
  weights: ArrayLike<number>,
  count: number,
  axis: number,
  weightFrom: number,
) => unknown {
  const children = membersOf(m.of);
  if (children !== undefined && !customVecLerp(m.of) && memberTurns(m.of) !== undefined) {
    const parts = children.map((child) => ({ child, average: memberAverage(child, tally) }));
    return (values, weights, count, axis, weightFrom) => {
      const out = new Array<number>(m.axes);
      for (const { child, average } of parts) {
        if (child.axes === 0) continue;
        const part = average(values, weights, count, axis + child.at, weightFrom);
        if (!(tally.total > 0)) return undefined;
        if (!child.array) out[child.at] = part as number;
        else
          for (let a = 0; a < child.axes; a++) out[child.at + a] = (part as number[])[a] as number;
      }
      return out;
    };
  }
  if (m.turn > 0) {
    let headings: Float64Array | undefined;
    return (values, weights, count, axis, weightFrom) => {
      const from = axis * count;
      let total = 0;
      for (let i = weightFrom; i < weightFrom + count; i++) {
        const weight = weights[i] as number;
        if (weight > 0) total += weight;
      }
      tally.total = total;
      if (!(total > 0)) return undefined;
      if (from === weightFrom) return meanTurn(values, weights, from, from + count, m.turn);
      if (headings === undefined || headings.length < weightFrom + count)
        headings = new Float64Array(weightFrom + count);
      for (let i = 0; i < count; i++) headings[weightFrom + i] = values[from + i] as number;
      return meanTurn(headings, weights, weightFrom, weightFrom + count, m.turn);
    };
  }
  const { of, role } = m;
  const part = { of, at: 0, axes: m.axes };
  const borrows = m.array && !stableLerpResult(of);
  return (values, weights, count, axis, weightFrom) => {
    let acc: unknown;
    let total = 0;
    for (let i = 0; i < count; i++) {
      const w = weights[weightFrom + i] as number;
      if (!(w > 0)) continue;
      let value: unknown = values[axis * count + i];
      if (m.array) {
        const raw: number[] = [];
        for (let a = 0; a < m.axes; a++) {
          const x = values[(axis + a) * count + i];
          if (x !== undefined) raw[a] = x;
        }
        value = memberValue(part, raw);
      }
      acc =
        total === 0
          ? (role?.first(value as number[]) ?? value)
          : role?.travel
            ? role.travel(acc as number[], value as number[], w / (total + w))
            : of.lerp(acc, value, w / (total + w));
      if (borrows && acc !== value) {
        for (let a = 0; a < m.axes; a++) (value as number[])[a] = (acc as number[])[a] ?? 0;
        acc = value;
      }
      total += w;
    }
    tally.total = total;
    return acc;
  };
}
