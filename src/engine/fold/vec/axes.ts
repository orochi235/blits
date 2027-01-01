import { Loans } from '../../../nest.js';
import type { Channel } from '../../../types.js';
import { meanTurn } from '../../../values/geometry/turns.js';
import { axesOf, axisAt, isVec, numericGeometry, stableLerpResult } from '../channels.js';
import type { RoleTravel } from '../roles/first.js';
import type { RoleScratch } from '../roles/role.js';
import { merged } from '../take.js';
import { checkWidth, copyMemberValue, foldMemberValue, memberValue } from './member-value.js';
import {
  customVecFold,
  customVecLerp,
  isWide,
  type Member,
  membersOf,
  memberTurns,
} from './members.js';

/** By kit slot, the weight a voice gives each axis of a `vec` channel; undefined at full weight. */
type AxisWeight = readonly number[] & { uniform?: number };
export type AxisWeights = (AxisWeight | undefined)[];

function uniform(weights: readonly number[]): number | undefined {
  const first = weights[0] ?? 1;
  return weights.every((weight) => weight === first) ? first : undefined;
}

export function roleWeight(axes: AxisWeight | undefined, weight: number): number {
  return weight * (axes?.uniform ?? 1);
}

/**
 * A voice's `axes` by kit slot, checked: each names a `vec` channel the patch writes whose axes
 * have a rest, with one weight from 0 to 1 per axis. Null where the voice names none.
 */
export function axisWeights(
  given: Readonly<Record<string, readonly number[] | undefined>> | undefined,
  writes: readonly PropertyKey[],
  slotOf: ReadonlyMap<string, number>,
  channels: readonly Channel<unknown>[],
): AxisWeights | null {
  if (given === undefined) return null;
  let out: AxisWeights | null = null;
  for (const name of Object.keys(given)) {
    const ws = given[name];
    if (ws === undefined) continue;
    if (!writes.some((key) => String(key) === name))
      throw new Error(`blits: axes names ${name}, which the patch does not write`);
    const channel = channels[slotOf.get(name) as number] as Channel<unknown>;
    if (!isVec(channel))
      throw new Error(
        `blits: axes names ${name}, which is not a vec channel; weigh a whole channel by weight`,
      );
    if (!Array.isArray(channel.rest) || channel.scale === undefined)
      throw new Error(`blits: axes names ${name}, whose axes have no rest to fade toward`);
    const n = (channel.rest as unknown[]).length;
    if (ws.length !== n)
      throw new RangeError(`blits: axes gives ${name} ${ws.length} weights for its ${n} axes`);
    for (const w of ws)
      if (!(w >= 0 && w <= 1))
        throw new RangeError(`blits: axes gives ${name} a weight of ${w}, outside 0 to 1`);
    for (const m of membersOf(channel) ?? [])
      for (let a = 1; a < m.axes; a++)
        if (ws[m.at + a] !== ws[m.at])
          throw new RangeError(
            `blits: axes gives ${name} different weights across the ${m.axes} axes of one member, which weighs as a whole`,
          );
    const copy: AxisWeight = ws.slice();
    copy.uniform = uniform(ws);
    out ??= new Array(channels.length).fill(undefined);
    out[slotOf.get(name) as number] = copy;
  }
  return out;
}

/**
 * The full turn of an angle channel, or of the angle axes of a `vec` holding any; 0 for any other.
 * A role's members meet all at once on a channel where it is above 0; `turnsOf` says which axes.
 */
export function turnOf(channel: Channel<unknown>): number {
  for (const turn of turnsOf(channel) ?? []) if (turn > 0) return turn;
  return 0;
}

/**
 * By axis, the full turn of each angle a channel holds and 0 for a straight axis, or null where it
 * holds none: one entry for an angle, one an axis for a `vec`.
 */
export function turnsOf(channel: Channel<unknown>): readonly number[] | null {
  const n = numericGeometry(channel);
  if (n?.turn !== undefined) return [n.turn];
  if (n?.turns?.some((t) => t > 0)) return n.turns;
  return memberTurns(channel) ?? null;
}

/**
 * `channel.fold(into, v, w)` for a `vec`, each axis at `w` times its own weight in `ws`, or at
 * `w` alone where `ws` is absent. An axis at weight 0 takes nothing.
 */
export function foldAxesApart(
  channel: Channel<unknown>,
  into: number[],
  v: ArrayLike<number>,
  w: number,
  ws: AxisWeight,
  key: string,
): number[] {
  if (ws.uniform === 0) return into;
  if (ws.uniform !== undefined && customVecFold(channel))
    return foldWhole(channel, key, into, v, w * ws.uniform);
  if (isWide(channel)) return foldMembersApart(channel, into, v, w, ws);
  for (let a = 0; a < into.length; a++) {
    const wa = ws === undefined ? w : w * (ws[a] as number);
    if (!(wa > 0)) continue;
    const of = axisAt(channel, a) as Channel<number>;
    const scale = of.scale as (v: number, w: number) => number;
    into[a] = of.merge(into[a] as number, scale.call(of, v[a] ?? (of.rest as number), wa));
  }
  return into;
}

function foldWhole(
  channel: Channel<unknown>,
  key: string,
  into: number[],
  value: ArrayLike<number>,
  weight: number,
): number[] {
  return (
    channel.fold === undefined
      ? merged(channel, key, into, channel.scale?.(value, weight))
      : channel.fold(into, value, weight)
  ) as number[];
}

/** `foldAxesApart` for a `vec` with a wide member, which folds whole at its first axis's weight. */
function foldMembersApart(
  channel: Channel<unknown>,
  into: number[],
  v: ArrayLike<number>,
  w: number,
  ws: readonly number[] | undefined,
): number[] {
  const members = membersOf(channel) as readonly Member[];
  const last = members[members.length - 1] as Member;
  checkWidth(v, last.at + last.axes);
  for (const m of members) {
    const wa = ws === undefined ? w : w * (ws[m.at] as number);
    if (wa > 0) foldMember(m, into, v, wa);
  }
  return into;
}

/** Folds member `m`'s part of `v` into its part of `into` at weight `w`, by its own arithmetic. */
function foldMember(m: Member, into: number[], v: ArrayLike<number>, w: number): void {
  if (!m.array) {
    const of = m.of as Channel<number>;
    const scale = of.scale as (v: number, w: number) => number;
    into[m.at] = of.merge(into[m.at] as number, scale.call(of, v[m.at] ?? (of.rest as number), w));
    return;
  }
  const of = m.of as Channel<number[]>;
  const held = memberValue(m, into);
  const part = copyMemberValue(m, v);
  const r = foldMemberValue(of, held, part, w);
  for (let i = 0; i < m.axes; i++) into[m.at + i] = r[i] as number;
}

/**
 * Whether a role's members are folded for `slot` all at once rather than lerped in one by one:
 * an angle meets at its members' mean direction, and a member weighing axes apart is folded axis
 * by axis.
 */
export function together<I, O>(k: RoleScratch<I, O>, slot: number, byMember: boolean): boolean {
  return byMember || k.axial[slot] === 1;
}

/** Marks in `k.axial` each slot a member of role `group` weighs axis by axis; true if any. */
export function markAxial<I, O>(
  k: RoleScratch<I, O>,
  group: number,
  names: readonly string[],
): boolean {
  let any = false;
  for (let m = 0; m < k.m; m++) {
    if (k.mGroups[m] !== group || !((k.mWeights[m] as number) > 0)) continue;
    const axes = k.mVoices[m]?.axes;
    if (axes === null || axes === undefined) continue;
    for (let s = 0; s < axes.length; s++) {
      const ws = axes[s];
      if (
        ws === undefined ||
        ws.uniform !== undefined ||
        k.mDeltas[m]?.[names[s] as string] === undefined
      )
        continue;
      any = true;
      k.axial[s] = 1;
    }
  }
  return any;
}

/**
 * The value of a role's members `k.picks[slot]` for one channel, folded together: per axis, an
 * angle by its mean direction and anything else lerped in member order, each member at its
 * weight times its weight for the axis. A `vec`'s weight taken on each axis goes in
 * `k.axisTaken[slot]`, which the role then folds axis by axis.
 */
export function resolve<I, O>(
  k: RoleScratch<I, O>,
  slot: number,
  name: string,
  channel: Channel<unknown>,
  turn: number,
): unknown {
  const picks = k.picks[slot] as number[];
  const vs = k.turnVs;
  const ws = k.turnWs;
  const n = picks.length;
  if (!isVec(channel)) {
    for (let j = 0; j < n; j++) {
      const m = picks[j] as number;
      vs[j] = (k.mDeltas[m] as Record<string, unknown>)[name] as number;
      ws[j] = k.mWeights[m] as number;
    }
    return meanTurn(vs, ws, 0, n, turn);
  }
  const axes = axesOf(channel);
  k.axisOut[slot] ??= new Array<number>(axes).fill(0);
  k.axisTakenOf[slot] ??= new Array<number>(axes).fill(0);
  const out = k.axisOut[slot];
  const taken = k.axisTakenOf[slot];
  const wholeFold = customVecFold(channel);
  const weight = resolveMembers(k, slot, name, membersOf(channel) ?? [], 0, out, taken, wholeFold);
  if (channel.rest !== undefined && channel.scale !== undefined) {
    if (weight === undefined) k.axisTaken[slot] = taken;
    else k.taken[slot] = weight;
  }
  return out;
}

/** The packed members a role resolves separately, in place of their parent interpolation. */
function roleChildren(m: Member): readonly Member[] | undefined {
  return !customVecLerp(m.of) && (m.nestedLast || memberTurns(m.of) !== undefined)
    ? membersOf(m.of)
    : undefined;
}

function travelMember(m: Member, a: unknown, b: unknown, u: number): unknown {
  return m.role?.travel ? m.role.travel(a as number[], b as number[], u) : m.of.lerp(a, b, u);
}

const roleParts = new Loans(() => ({ from: [] as number[], to: [] as number[] }));

/** The straight members interpolate in their own spaces. Circular means fill the angles later. */
export function angleRoleTravel(channel: Channel<unknown>, role?: RoleTravel): RoleTravel {
  const parts: Member[] = [];
  const add = (members: readonly Member[], base: number) => {
    for (const m of members) {
      const at = base + m.at;
      const children = roleChildren(m);
      if (children !== undefined) add(children, at);
      else if (m.turn === 0) parts.push({ ...m, at });
    }
  };
  add(membersOf(channel) ?? [], 0);
  return {
    first: role?.first ?? ((value) => value),
    travel(a, b, u) {
      const values = roleParts.take();
      try {
        for (const m of parts) {
          if (!m.array) {
            const rest = (m.of.rest as number | undefined) ?? 0;
            a[m.at] = travelMember(m, a[m.at] ?? rest, b[m.at] ?? rest, u) as number;
            continue;
          }
          values.from.length = values.to.length = m.axes;
          copyMemberValue(m, a, values.from);
          copyMemberValue(m, b, values.to);
          const value = travelMember(m, values.from, values.to, u) as ArrayLike<number>;
          for (let i = 0; i < m.axes; i++) a[m.at + i] = value[i] ?? 0;
        }
        return a;
      } finally {
        roleParts.give();
      }
    },
  };
}

/** Resolves members in their own spaces, including circular means on nested heading axes. */
function resolveMembers<I, O>(
  k: RoleScratch<I, O>,
  slot: number,
  name: string,
  members: readonly Member[],
  offset: number,
  out: number[],
  taken: number[],
  compareWeights: boolean,
): number | undefined {
  let same = true;
  let common: number | undefined;
  const picks = k.picks[slot] as number[];
  for (const m of members) {
    const at = offset + m.at;
    const children = roleChildren(m);
    if (children !== undefined) {
      const weight = resolveMembers(k, slot, name, children, at, out, taken, compareWeights);
      if (compareWeights && m.axes > 0) {
        common ??= weight;
        same &&= weight !== undefined && common === weight;
      }
      continue;
    }
    const rest = m.of.rest;
    const fill = m.array ? (rest ?? []) : (rest ?? 0);
    let acc: unknown = fill;
    let sum = 0;
    let heaviest = 0;
    const borrows = m.array && !stableLerpResult(m.of);
    for (let j = 0; j < picks.length; j++) {
      const p = picks[j] as number;
      const f = k.mVoices[p]?.axes?.[slot]?.[at];
      const w = (k.mWeights[p] as number) * (f ?? 1);
      const v = (k.mDeltas[p] as Record<string, unknown>)[name] as ArrayLike<number>;
      if (m.turn > 0) {
        k.turnVs[j] = v[at] ?? (fill as number);
        k.turnWs[j] = w;
        if (w > 0) sum += w;
        continue;
      }
      if (!(w > 0)) continue;
      const part = m.array ? memberValue({ of: m.of, at, axes: m.axes }, v) : (v[at] ?? fill);
      const total = sum + w;
      if (m.of.kind === 'last') {
        if (w >= heaviest) {
          heaviest = w;
          acc = part;
        }
      } else
        acc =
          sum === 0
            ? (m.role?.first(part as number[]) ?? part)
            : travelMember(m, acc, part, w / total);
      if (borrows && acc !== part) {
        for (let i = 0; i < m.axes; i++) (part as number[])[i] = (acc as number[])[i] ?? 0;
        acc = part;
      }
      sum = total;
    }
    if (m.turn > 0 && sum > 0) acc = meanTurn(k.turnVs, k.turnWs, 0, picks.length, m.turn);
    if (compareWeights && m.axes > 0) {
      common ??= sum;
      same &&= common === sum;
    }
    for (let i = 0; i < m.axes; i++) {
      out[at + i] = m.array ? ((acc as number[])[i] ?? 0) : (acc as number);
      taken[at + i] = sum;
    }
  }
  return same ? common : undefined;
}

/** Folds what `resolve` gave a `vec` into the pose's value, each axis at the weight it took. */
export function foldTaken(
  channel: Channel<unknown>,
  into: number[],
  value: ArrayLike<number>,
  taken: readonly number[],
  gain: number,
): number[] {
  if (isWide(channel)) {
    for (const m of membersOf(channel) as readonly Member[]) {
      const t = taken[m.at] as number;
      if (t > 0) foldMember(m, into, value, Math.min(t, gain));
    }
    return into;
  }
  for (let a = 0; a < into.length; a++) {
    const t = taken[a] as number;
    if (!(t > 0)) continue;
    const of = axisAt(channel, a) as Channel<number>;
    const scale = of.scale as (v: number, w: number) => number;
    into[a] = of.merge(into[a] as number, scale.call(of, value[a] as number, Math.min(t, gain)));
  }
  return into;
}
