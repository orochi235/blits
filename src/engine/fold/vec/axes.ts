import type { Channel } from '../../../types.js';
import { meanTurn } from '../../../values/geometry/turns.js';
import { axisAt, isVec, numericGeometry } from '../channels.js';
import type { RoleScratch } from '../roles/role.js';
import { memberValue } from './member-value.js';
import { isWide, type Member, membersOf, memberTurns } from './members.js';

/** By kit slot, the weight a voice gives each axis of a `vec` channel; undefined at full weight. */
export type AxisWeights = (readonly number[] | undefined)[];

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
  const out: AxisWeights = new Array(channels.length).fill(undefined);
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
    out[slotOf.get(name) as number] = ws.slice();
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
  ws: readonly number[] | undefined,
): number[] {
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

/** `foldAxesApart` for a `vec` with a wide member, which folds whole at its first axis's weight. */
function foldMembersApart(
  channel: Channel<unknown>,
  into: number[],
  v: ArrayLike<number>,
  w: number,
  ws: readonly number[] | undefined,
): number[] {
  for (const m of membersOf(channel) as readonly Member[]) {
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
  const part = memberValue(m, v);
  const r = of.fold
    ? of.fold(held, part, w)
    : of.merge(held, (of.scale as (v: number[], w: number) => number[]).call(of, part, w));
  for (let i = 0; i < m.axes; i++) into[m.at + i] = r[i] as number;
}

/**
 * Whether a role's members are folded for `slot` all at once rather than lerped in one by one:
 * an angle meets at its members' mean direction, and a member weighing axes apart is folded axis
 * by axis.
 */
export function together<I, O>(k: RoleScratch<I, O>, slot: number, turn: number): boolean {
  return turn > 0 || k.axial[slot] === 1;
}

/** Marks in `k.axial` each slot a member of role `group` weighs axis by axis; true if any. */
export function markAxial<I, O>(k: RoleScratch<I, O>, group: number): boolean {
  let any = false;
  for (let m = 0; m < k.m; m++) {
    if (k.mGroups[m] !== group) continue;
    const axes = k.mVoices[m]?.axes;
    if (axes === null || axes === undefined) continue;
    any = true;
    for (let s = 0; s < axes.length; s++) if (axes[s] !== undefined) k.axial[s] = 1;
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
  if (isWide(channel)) return resolveMembers(k, slot, name, channel);
  const axes = (channel.rest as number[]).length;
  let out = k.axisOut[slot];
  if (out === undefined) {
    out = new Array<number>(axes).fill(0);
    k.axisOut[slot] = out;
  }
  let taken = k.axisTakenOf[slot];
  if (taken === undefined) {
    taken = new Array<number>(axes).fill(0);
    k.axisTakenOf[slot] = taken;
  }
  k.axisTaken[slot] = taken;
  const turns = turn > 0 ? turnsOf(channel) : null;
  for (let a = 0; a < axes; a++) {
    const of = axisAt(channel, a) as Channel<number>;
    const fill = of.rest as number;
    const ta = turns === null ? 0 : (turns[a] as number);
    let acc = fill;
    let sum = 0;
    for (let j = 0; j < n; j++) {
      const m = picks[j] as number;
      const f = k.mVoices[m]?.axes?.[slot]?.[a];
      const w = (k.mWeights[m] as number) * (f ?? 1);
      const v = ((k.mDeltas[m] as Record<string, unknown>)[name] as ArrayLike<number>)[a] ?? fill;
      if (ta > 0) {
        vs[j] = v;
        ws[j] = w;
        if (w > 0) sum += w;
        continue;
      }
      if (!(w > 0)) continue;
      const total = sum + w;
      acc = sum === 0 ? v : of.lerp(acc, v, w / total);
      sum = total;
    }
    out[a] = ta > 0 ? (sum > 0 ? meanTurn(vs, ws, 0, n, ta) : fill) : acc;
    taken[a] = sum;
  }
  return out;
}

/** The arrays `resolve` keeps a slot's value and the weight each axis took in, made on first ask. */
function axisArrays<I, O>(k: RoleScratch<I, O>, slot: number, axes: number): [number[], number[]] {
  let out = k.axisOut[slot];
  if (out === undefined) {
    out = new Array<number>(axes).fill(0);
    k.axisOut[slot] = out;
  }
  let taken = k.axisTakenOf[slot];
  if (taken === undefined) {
    taken = new Array<number>(axes).fill(0);
    k.axisTakenOf[slot] = taken;
  }
  k.axisTaken[slot] = taken;
  return [out, taken];
}

/**
 * `resolve` for a `vec` with a wide member: each member's alternatives lerped in member order by
 * its own `lerp`, each at its weight times its weight on the member's first axis.
 */
function resolveMembers<I, O>(
  k: RoleScratch<I, O>,
  slot: number,
  name: string,
  channel: Channel<unknown>,
): number[] {
  const picks = k.picks[slot] as number[];
  const rest = channel.rest as number[];
  const [out, taken] = axisArrays(k, slot, rest.length);
  for (const m of membersOf(channel) as readonly Member[]) {
    let acc: unknown;
    let sum = 0;
    for (let j = 0; j < picks.length; j++) {
      const p = picks[j] as number;
      const f = k.mVoices[p]?.axes?.[slot]?.[m.at];
      const w = (k.mWeights[p] as number) * (f ?? 1);
      const v = (k.mDeltas[p] as Record<string, unknown>)[name] as ArrayLike<number>;
      if (m.turn > 0) {
        k.turnVs[j] = v[m.at] ?? (rest[m.at] as number);
        k.turnWs[j] = w;
        if (w > 0) sum += w;
        continue;
      }
      if (!(w > 0)) continue;
      const part = m.array ? memberValue(m, v) : (v[m.at] ?? rest[m.at]);
      const total = sum + w;
      acc = sum === 0 ? part : m.of.lerp(acc, part, w / total);
      sum = total;
    }
    if (m.turn > 0 && sum > 0) acc = meanTurn(k.turnVs, k.turnWs, 0, picks.length, m.turn);
    for (let i = 0; i < m.axes; i++) {
      out[m.at + i] =
        sum === 0
          ? (rest[m.at + i] as number)
          : !m.array
            ? (acc as number)
            : ((acc as number[])[i] as number);
      taken[m.at + i] = sum;
    }
  }
  return out;
}

/** Folds what `resolve` gave a `vec` into the pose's value, each axis at the weight it took. */
export function foldTaken(
  channel: Channel<unknown>,
  into: number[],
  value: ArrayLike<number>,
  taken: readonly number[],
): number[] {
  if (isWide(channel)) {
    for (const m of membersOf(channel) as readonly Member[]) {
      const t = taken[m.at] as number;
      if (t > 0) foldMember(m, into, value, t > 1 ? 1 : t);
    }
    return into;
  }
  for (let a = 0; a < into.length; a++) {
    const t = taken[a] as number;
    if (!(t > 0)) continue;
    const of = axisAt(channel, a) as Channel<number>;
    const scale = of.scale as (v: number, w: number) => number;
    into[a] = of.merge(into[a] as number, scale.call(of, value[a] as number, t > 1 ? 1 : t));
  }
  return into;
}
