import type { Curve } from '../../../values/motion/easing/easing.js';
import { closed, landsAfter } from '../../../values/motion/laws/closed.js';
import type { ClosedIn, LandsAfterIn, Space } from '../../../values/motion/laws/spaces.js';
import type { Member } from './members.js';

/** A run of a `vec`'s axes a motion solves at once: in a member's space, or straight. */
interface Stretch {
  at: number;
  axes: number;
  space: Space | null;
}

/**
 * The space a motion on a `vec` moves in where some member has one of its own: each such member
 * solved whole in its space, as a `quat` turns on its sphere, and the axes between them each on its
 * own line. A stretch lands once every part has.
 */
export function spaceOfMembers(
  members: readonly Member[],
  spaceOf: (member: Member) => Space | undefined,
): Space | undefined {
  const parts: Stretch[] = [];
  let widest = 0;
  let any = false;
  for (const m of members) {
    // A member stored on more numbers than its space solves, as `ink` is, moves straight.
    const own = spaceOf(m) ?? null;
    const space = own !== null && own.axes === m.axes ? own : null;
    any ||= space !== null;
    const last = parts[parts.length - 1];
    if (space === null && last !== undefined && last.space === null) last.axes += m.axes;
    else parts.push({ at: m.at, axes: m.axes, space });
    widest = Math.max(widest, (parts[parts.length - 1] as Stretch).axes);
  }
  if (!any) return undefined;
  const xs = new Float64Array(widest);
  const vs = new Float64Array(widest);
  const last = members[members.length - 1] as Member;
  const inner = parts.filter((p) => p.space !== null).map((p) => (p.space as Space).is);
  const solve: ClosedIn = (
    law: Float64Array,
    ease: Curve | undefined,
    at: number,
    ms: number,
    x0: ArrayLike<number>,
    x: number,
    v0: ArrayLike<number>,
    v: number,
    to: ArrayLike<number>,
    g: number,
    t: number,
    xo: Float64Array,
    vo: Float64Array,
  ): boolean => {
    let still = true;
    for (const p of parts) {
      const o = p.at;
      const landed =
        p.space === null
          ? closed(law, ease, p.axes, at, ms, x0, x + o, v0, v + o, to, g + o, t, xs, vs)
          : p.space.closed(law, ease, at, ms, x0, x + o, v0, v + o, to, g + o, t, xs, vs);
      still &&= landed;
      for (let i = 0; i < p.axes; i++) {
        xo[o + i] = xs[i] as number;
        vo[o + i] = vs[i] as number;
      }
    }
    return still;
  };
  // A stretch lands once every part has, so it can land no sooner than its slowest part.
  const lands: LandsAfterIn = (law, x, xi, v, vi, to, ti) => {
    let most = 0;
    for (const p of parts) {
      const o = p.at;
      if (p.space !== null) {
        most = Math.max(
          most,
          (p.space.landsAfter as LandsAfterIn)(law, x, xi + o, v, vi + o, to, ti + o),
        );
        continue;
      }
      for (let i = 0; i < p.axes; i++) {
        xs[i] = (x[xi + o + i] as number) - (to[ti + o + i] as number);
        vs[i] = v[vi + o + i] as number;
      }
      most = Math.max(most, landsAfter(law, p.axes, xs, vs));
    }
    return most;
  };
  return {
    is: `holds a member that ${inner.join(' and a member that ')}`,
    values: `${last.at + last.axes} numbers, each member's in its own space`,
    axes: last.at + last.axes,
    closed: solve,
    ...(parts.every((p) => p.space === null || p.space.landsAfter !== undefined)
      ? { landsAfter: lands }
      : {}),
  };
}
