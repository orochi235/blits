import type { Channel } from '../../../types.js';
import { orderedRole } from '../../../values/color/stacked-modes.js';
import { memberValue } from '../vec/member-value.js';
import { membersOf } from '../vec/members.js';

/** How a channel's roles take their members, where its own `lerp` alone would not do. */
export interface RoleTravel {
  /** The first member's value as the role holds it: a stack as its one color. */
  first(value: ArrayLike<number>): ArrayLike<number>;
  /** How each later member travels in; absent where the channel's `lerp` does it. */
  readonly travel?: Channel<number[]>['lerp'];
}

/**
 * An ordered blend mode's `RoleTravel`, and that of a `vec` holding one; undefined for any other
 * channel. A role takes one layer for all its members, so its first cannot bring several.
 */
export function roleTravelOf(channel: Channel<unknown>): RoleTravel | undefined {
  const ordered = orderedRole(channel);
  if (ordered !== undefined) return ordered;
  const held = (membersOf(channel) ?? []).filter((m) => m.role !== undefined);
  if (held.length === 0) return undefined;
  return {
    first(value) {
      let out: ArrayLike<number> & { [axis: number]: number } = value as number[];
      for (const m of held) {
        const part = memberValue(m, value);
        const one = (m.role as RoleTravel).first(part);
        if (one === part) continue;
        if (out === value) out = Array.from(value);
        for (let i = 0; i < m.axes; i++) out[m.at + i] = one[i] ?? 0;
      }
      return out;
    },
  };
}
