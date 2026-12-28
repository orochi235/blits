import type { Channel } from '../../../types.js';
import type { Member } from './members.js';

/** Refuses a short contribution before a member can take numbers from its neighbors. */
export function checkWidth(value: ArrayLike<number>, axes: number): void {
  if (value.length < axes)
    throw new RangeError(`blits: vec needs ${axes} stored axes, got ${value.length}`);
}

/** Copies a member's full stored width. */
export function memberValue(
  member: Pick<Member, 'of' | 'at' | 'axes'>,
  value: ArrayLike<number>,
  out: number[] = [],
): number[] {
  checkWidth(value, member.at + member.axes);
  return copyMemberValue(member, value, out);
}

/** Copies a member after the caller has checked the packed width. */
export function copyMemberValue(
  member: Pick<Member, 'of' | 'at' | 'axes'>,
  value: ArrayLike<number>,
  out: number[] = [],
): number[] {
  const { of, at, axes } = member;
  const rest = of.rest as readonly number[] | undefined;
  for (let i = 0; i < axes; i++) out[i] = value[at + i] ?? rest?.[i] ?? 0;
  return out;
}

/** Folds packed member numbers with the accumulator identity its channel expects. */
export function foldMemberValue<T>(of: Channel<T>, held: T, part: T, weight: number): T {
  if (of.fold !== undefined)
    return of.fold(of.copy === undefined ? held : of.copy(held), part, weight);
  return of.merge(held, (of as Required<Channel<T>>).scale(part, weight));
}
