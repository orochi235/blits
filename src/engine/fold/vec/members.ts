import { shared } from '../../../shared.js';
import type { Channel } from '../../../types.js';
import { shortWay } from '../../../values/geometry/turns.js';
import { axesOf, hasStoredWidth, numericGeometry, rememberKind } from '../channels.js';
import { type RoleTravel, roleTravelOf } from '../roles/first.js';

const vecArithmetic = shared<object, Pick<Channel<unknown>, 'lerp' | 'fold' | 'merge' | 'scale'>>(
  'vec-arithmetic@1',
);

export function customVecLerp(channel: Channel<unknown>): boolean {
  const stock = vecArithmetic.get(channel);
  return stock !== undefined && channel.lerp !== stock.lerp;
}

export function customVecFold(channel: Channel<unknown>): boolean {
  const stock = vecArithmetic.get(channel);
  return (
    stock !== undefined &&
    (channel.fold !== stock.fold || channel.merge !== stock.merge || channel.scale !== stock.scale)
  );
}

const memberLists = shared<object, readonly Member[]>('vec-members@1');

/**
 * One of a `vec`'s members: its channel, the axis it starts at, how many axes it spans, an angle's
 * full turn (0 for anything else), and whether a value and its negation are one value, as a
 * quaternion's are.
 */
export interface Member {
  readonly of: Channel<unknown>;
  readonly at: number;
  readonly axes: number;
  readonly array: boolean;
  readonly turn: number;
  readonly signless: boolean;
  /** Whether a nested vec has a stock last member of its own. */
  readonly nestedLast?: boolean;
  /** How a role takes this member; absent where its `lerp` does it, or from an older copy of blits. */
  readonly role?: RoleTravel | undefined;
}

/** A `vec`'s members in axis order; undefined for any other channel. */
export function membersOf(channel: Channel<unknown>): readonly Member[] | undefined {
  return memberLists.get(channel);
}

/** Whether a member takes an array, even if that array has one axis or no rest. */
export function arrayMember(of: Channel<unknown>, axes = axesOf(of)): boolean {
  return axes !== 1 || Array.isArray(of.rest) || hasStoredWidth(of);
}

/** Whether a `vec` folds at least one member as an array. */
export function isWide(channel: Channel<unknown>): boolean {
  const ms = memberLists.get(channel);
  return ms?.some((m) => m.array) === true;
}

/** The member of a `vec` that holds axis `a`; undefined for any other channel. */
export function memberAt(channel: Channel<unknown>, a: number): Member | undefined {
  const ms = memberLists.get(channel);
  if (ms === undefined) return undefined;
  for (const m of ms) if (a < m.at + m.axes) return a >= m.at ? m : undefined;
  return undefined;
}

/** The bounds every member of a `vec` shares, refusing members whose bounds differ. */
export function boundsOf(
  list: readonly { bounds?: readonly [number, number] }[],
): readonly [number, number] | undefined {
  const b = list[0]?.bounds;
  for (const of of list) {
    const o = of.bounds;
    if (o !== b && (o === undefined || b === undefined || o[0] !== b[0] || o[1] !== b[1]))
      throw new RangeError(
        'blits: a vec takes bounds on all its axes or none, and the same bounds',
      );
  }
  return b;
}

/** Whether a vec needs member resolution for a stock last writer. */
export function hasLastMembers(channel: Channel<unknown>): boolean {
  return membersOf(channel)?.some((m) => m.of.kind === 'last' || m.nestedLast === true) ?? false;
}

export function remember(channel: Channel<unknown>, list: readonly Channel<unknown>[]): void {
  const ms: Member[] = [];
  let at = 0;
  for (const of of list) {
    const n = numericGeometry(of);
    const axes = axesOf(of);
    ms.push({
      of,
      at,
      axes,
      array: arrayMember(of, axes),
      turn: axes === 1 ? (n?.turn ?? 0) : 0,
      signless: n?.signless === true,
      nestedLast: hasLastMembers(of),
      role: roleTravelOf(of),
    });
    at += axes;
  }
  memberLists.set(channel, ms);
  const { lerp, fold, merge, scale } = channel;
  vecArithmetic.set(channel, { lerp, fold, merge, scale });
  rememberKind(channel, list);
}

/** Whether a channel or any packed descendant defines its own rest comparison. */
export function hasRestEquals(channel: Channel<unknown>): boolean {
  return (
    channel.equals !== undefined || (membersOf(channel)?.some((m) => hasRestEquals(m.of)) ?? false)
  );
}

/**
 * Whether a `vec`'s rest, read at `base` in `values`: each angle member a whole number of turns
 * from its own, each signless member at either sign of its own, and every other axis within 1e-9.
 */
export function restsIn(
  channel: Channel<unknown>,
  values: ArrayLike<number>,
  base: number,
  rest = channel.rest as ArrayLike<number> | undefined,
): boolean {
  const ms = memberLists.get(channel);
  if (rest === undefined || ms === undefined) return false;
  for (const m of ms) {
    if (m.of.equals !== undefined) {
      const value = m.array
        ? Array.from({ length: m.axes }, (_, a) => values[base + m.at + a] as number)
        : values[base + m.at];
      const expected = m.array
        ? Array.from({ length: m.axes }, (_, a) => rest[m.at + a] as number)
        : rest[m.at];
      if (!m.of.equals(value, expected)) return false;
      continue;
    }
    if (memberLists.has(m.of)) {
      const memberRest = Array.from({ length: m.axes }, (_, a) => rest[m.at + a] as number);
      if (!restsIn(m.of, values, base + m.at, memberRest)) return false;
      continue;
    }
    if (m.turn > 0) {
      const d = (values[base + m.at] as number) - (rest[m.at] as number);
      if (!(Math.abs(shortWay(d, m.turn)) < 1e-9)) return false;
      continue;
    }
    if (near(values, base + m.at, rest, m.at, m.axes, 1)) continue;
    if (!m.signless || !near(values, base + m.at, rest, m.at, m.axes, -1)) return false;
  }
  return true;
}

function near(
  a: ArrayLike<number>,
  ai: number,
  b: ArrayLike<number>,
  bi: number,
  n: number,
  sign: 1 | -1,
): boolean {
  for (let i = 0; i < n; i++)
    if (!(Math.abs((a[ai + i] as number) - sign * (b[bi + i] as number)) < 1e-9)) return false;
  return true;
}

/**
 * Where a channel keeps rotations, a quaternion's four axes each: `[0]` for a `quat`, each
 * quaternion member's first axis for a `vec`, and empty for any other.
 */
export function rotationsOf(channel: Channel<unknown>): readonly number[] {
  const ms = memberLists.get(channel);
  if (ms === undefined) return numericGeometry(channel)?.signless === true ? [0] : [];
  const out: number[] = [];
  for (const m of ms) for (const axis of rotationsOf(m.of)) out.push(m.at + axis);
  return out;
}

/**
 * By axis, the full turn of each angle a `vec` holds and 0 for every other axis, or undefined where
 * it holds none or is no `vec`.
 */
export function memberTurns(channel: Channel<unknown>): readonly number[] | undefined {
  const ms = memberLists.get(channel);
  if (ms === undefined) return undefined;
  let out: number[] | undefined;
  for (const m of ms) {
    const n = numericGeometry(m.of);
    const turns = n?.turn === undefined ? (n?.turns ?? memberTurns(m.of)) : [n.turn];
    if (turns === undefined) continue;
    for (let i = 0; i < m.axes; i++) {
      const turn = turns[i] ?? 0;
      if (!(turn > 0)) continue;
      out ??= new Array<number>(axesOf(channel)).fill(0);
      out[m.at + i] = turn;
    }
  }
  return out;
}
