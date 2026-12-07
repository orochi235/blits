import { numericOf } from '../channels.js';
import { type Member, membersOf } from './members.js';

/** Copies an array member, expanding a compact contribution before filling its remaining axes. */
export function memberValue(
  member: Pick<Member, 'of' | 'at' | 'axes'>,
  value: ArrayLike<number>,
  out: number[] = [],
): number[] {
  const { of, at, axes } = member;
  const rest = of.rest as readonly number[] | undefined;
  const available = Math.max(0, Math.min(axes, value.length - at));
  if (available > 0 && available < axes) {
    const widen = numericOf(of)?.widens;
    if (widen !== undefined) {
      const compact = Array.from({ length: available }, (_, i) => value[at + i] ?? 0);
      widen(compact, out);
      return out;
    }
    const children = membersOf(of);
    if (children !== undefined) {
      const compact = Array.from({ length: available }, (_, i) => value[at + i] ?? rest?.[i] ?? 0);
      for (const child of children) {
        if (!child.array) out[child.at] = compact[child.at] ?? rest?.[child.at] ?? 0;
        else {
          const part = memberValue(child, compact);
          for (let i = 0; i < child.axes; i++) out[child.at + i] = part[i] as number;
        }
      }
      return out;
    }
  }
  for (let i = 0; i < axes; i++) out[i] = value[at + i] ?? rest?.[i] ?? 0;
  return out;
}
