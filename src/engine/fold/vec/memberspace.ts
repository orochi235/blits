import { Loans } from '../../../nest.js';
import { shared } from '../../../shared.js';
import type { Curve } from '../../../values/motion/easing/easing.js';
import {
  COAST,
  closed,
  DRIFT,
  EASED,
  landsAfter,
  SPEED,
  UNDER,
  velocityFor,
  withinEnergy,
  withinOrbit,
} from '../../../values/motion/laws/closed.js';
import type {
  ClosedIn,
  FormIn,
  LandsAfterIn,
  ReleaseVelocity,
  SettleMeasure,
  Space,
} from '../../../values/motion/laws/spaces.js';
import { FORMS } from '../../../values/motion/laws/stretch.js';
import type { Member } from './members.js';

/** A run of a `vec`'s axes a motion solves at once: in a member's space, or straight. */
interface Stretch {
  at: number;
  axes: number;
  space: Space | null;
}

const stretches = shared<Space, readonly Stretch[]>('member-stretches@1');

/** Whether two stretches of one width solve alike: by one space, or as stacks moving one way. */
function sameSolver(x: Space | null, y: Space | null): boolean {
  return (
    x === y ||
    (x?.key !== undefined && x.key === y?.key) ||
    (x?.stack !== undefined && x.stack === y?.stack)
  );
}

/** Stock vector channels can build two equivalent spaces over the same member solvers. */
export function sameSpace(x: Space | null, y: Space | null): boolean {
  if (sameSolver(x, y)) return true;
  if (x === null || y === null) return false;
  const a = stretches.get(x) ?? [{ at: 0, axes: x.axes, space: x }];
  const b = stretches.get(y) ?? [{ at: 0, axes: y.axes, space: y }];
  return (
    a.length === b.length &&
    a.every((p, i) => {
      const q = b[i] as Stretch;
      return p.at === q.at && p.axes === q.axes && sameSolver(p.space, q.space);
    })
  );
}

/** Whether individual member snaps wait for joint settling. */
function settlesTogether(law: Float64Array): boolean {
  return law[1] !== 0 && law[0] !== EASED && !(law[0] === COAST && law[3] === SPEED);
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
  const append = (at: number, axes: number, space: Space | null) => {
    if (axes === 0) return;
    any ||= space !== null;
    const last = parts[parts.length - 1];
    if (space === null && last !== undefined && last.space === null) last.axes += axes;
    else parts.push({ at, axes, space });
    widest = Math.max(widest, (parts[parts.length - 1] as Stretch).axes);
  };
  for (const m of members) {
    const own = spaceOf(m);
    // A member whose stored width has no corresponding space moves straight.
    const space = own?.axes === m.axes ? own : null;
    const nested = space === null ? undefined : stretches.get(space);
    if (nested === undefined) append(m.at, m.axes, space);
    else for (const part of nested) append(m.at + part.at, part.axes, part.space);
  }
  if (!any) return undefined;
  const straight = parts.filter((p) => p.space === null);
  const formed = parts.filter((p) => p.space?.form !== undefined).slice(0, FORMS);
  const formOf = (p: Stretch, form: number): number => {
    const i = form === 0 ? -1 : formed.indexOf(p);
    return i < 0 ? 0 : (form >>> i) & 1;
  };
  const width = parts.reduce((n, p) => n + p.axes, 0);
  const distances = new Float64Array(width);
  const speeds = new Float64Array(width);
  const straightDistances = new Float64Array(widest);
  const straightSpeeds = new Float64Array(widest);
  const last = members[members.length - 1] as Member;
  const inner = parts.filter((p) => p.space !== null).map((p) => (p.space as Space).is);
  const scratch = new Loans(() => ({
    xs: new Float64Array(widest),
    vs: new Float64Array(widest),
    settling: { distance: 0, speed: 0, snapOnly: false },
  }));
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
    asked?: SettleMeasure,
    form = 0,
  ): boolean => {
    const settle = -(law[1] as number);
    const { xs, vs, settling } = scratch.take();
    const own = asked === undefined && settlesTogether(law) ? settling : undefined;
    if (own !== undefined) {
      own.distance = own.speed = 0;
      own.snapOnly = settle <= 0;
    }
    const measure = asked ?? own;
    try {
      let straightStill = true;
      let innerStill = true;
      for (const p of parts) {
        const o = p.at;
        if (p.space === null) {
          const landed = closed(
            law,
            ease,
            p.axes,
            at,
            ms,
            x0,
            x + o,
            v0,
            v + o,
            to,
            g + o,
            t,
            xs,
            vs,
            undefined,
            0,
            false,
            measure,
          );
          straightStill &&= landed;
        } else {
          const landed = p.space.closed(
            law,
            ease,
            at,
            ms,
            x0,
            x + o,
            v0,
            v + o,
            to,
            g + o,
            t,
            xs,
            vs,
            measure,
            formOf(p, form),
          );
          innerStill &&= landed;
        }
        for (let i = 0; i < p.axes; i++) {
          xo[o + i] = xs[i] as number;
          vo[o + i] = vs[i] as number;
        }
      }
      if (asked?.permanent)
        return (
          straightStill &&
          innerStill &&
          (settle <= 0 ||
            (law[0] === UNDER && law[2] === 0
              ? withinOrbit(law, asked.distance, asked.speed, asked.dot ?? 0)
              : withinEnergy(law, asked.distance, asked.speed)))
        );
      if (measure !== undefined) {
        if (
          !straightStill ||
          !innerStill ||
          (settle > 0 && (measure.distance > settle || measure.speed > settle))
        )
          return false;
        for (const p of parts)
          if (p.space !== null) {
            const o = p.at;
            const own = formOf(p, form);
            p.space.closed(
              law,
              ease,
              at,
              ms,
              x0,
              x + o,
              v0,
              v + o,
              to,
              g + o,
              t,
              xs,
              vs,
              undefined,
              own,
            );
            for (let i = 0; i < p.axes; i++) {
              xo[o + i] = xs[i] as number;
              vo[o + i] = vs[i] as number;
            }
          }
      }
      if (straightStill && law[0] !== EASED)
        for (const p of straight)
          for (let i = p.at; i < p.at + p.axes; i++) {
            xo[i] = to[g + i] as number;
            vo[i] = 0;
          }
      return straightStill && innerStill;
    } finally {
      scratch.give();
    }
  };
  const formScratch = new Loans(() => ({
    pose: new Float64Array(width),
    rate: new Float64Array(width),
  }));
  const forms: FormIn = (law, ease, at, ms, x0, x, v0, v, to, g, t, form, next, ng) => {
    const joint = law[0] !== COAST && law[0] !== DRIFT && settlesTogether(law);
    if (joint) {
      const { pose, rate } = formScratch.take();
      try {
        if (solve(law, ease, at, ms, x0, x, v0, v, to, g, t, pose, rate, undefined, form)) return 0;
      } finally {
        formScratch.give();
      }
    }
    let out = 0;
    formed.forEach((p, i) => {
      const o = p.at;
      const own = p.space?.form?.(
        law,
        ease,
        at,
        ms,
        x0,
        x + o,
        v0,
        v + o,
        to,
        g + o,
        t,
        (form >>> i) & 1,
        next,
        ng + o,
        joint,
      );
      if (own) out |= 1 << i;
    });
    return out;
  };
  // A stretch lands once every part has, so it can land no sooner than its slowest part.
  const lands: LandsAfterIn = (law, x, xi, v, vi, to, ti) => {
    let most = 0;
    let axis = 0;
    const length = (law[1] as number) < 0;
    const spring = law[0] !== COAST && law[0] !== DRIFT;
    for (const p of parts) {
      const o = p.at;
      if (p.space !== null) {
        most = Math.max(
          most,
          (p.space.landsAfter as LandsAfterIn)(law, x, xi + o, v, vi + o, to, ti + o),
        );
        if (spring)
          axis +=
            p.space.landingCoordinates?.(
              x,
              xi + o,
              v,
              vi + o,
              to,
              ti + o,
              distances,
              speeds,
              axis,
            ) ?? 0;
        continue;
      }
      for (let i = 0; i < p.axes; i++) {
        distances[axis] = straightDistances[i] =
          (x[xi + o + i] as number) - (to[ti + o + i] as number);
        speeds[axis++] = straightSpeeds[i] = v[vi + o + i] as number;
      }
      if (!length)
        most = Math.max(most, landsAfter(law, p.axes, straightDistances, straightSpeeds));
    }
    return axis === 0 ? most : Math.max(most, landsAfter(law, axis, distances, speeds));
  };
  const release: ReleaseVelocity = (law, values, velocities) => {
    const settle = law[1] as number;
    if (settle < 0) {
      let speed = 0;
      for (const part of parts) {
        const rates = part.space?.releaseRates;
        const end = part.at + part.axes;
        if (rates === undefined) {
          for (let i = part.at; i < end; i++) speed = Math.hypot(speed, velocities[i] as number);
        } else {
          const own = rates(values.slice(part.at, end), velocities.slice(part.at, end));
          for (let i = 0; i < own.length; i++) speed = Math.hypot(speed, own[i] as number);
        }
      }
      return speed <= -settle ? velocities.map(() => 0) : velocities;
    }
    const out = velocities.slice();
    const straightAxes: number[] = [];
    for (const part of parts) {
      const end = part.at + part.axes;
      const own = part.space?.releaseVelocity;
      if (own === undefined) {
        for (let i = part.at; i < end; i++) straightAxes.push(i);
        continue;
      }
      const v = own(law, values.slice(part.at, end), velocities.slice(part.at, end));
      for (let i = 0; i < part.axes; i++) out[part.at + i] = v[i] as number;
    }
    const straight = velocityFor(
      law,
      straightAxes.map((i) => velocities[i] as number),
    );
    for (let i = 0; i < straightAxes.length; i++)
      out[straightAxes[i] as number] = straight[i] as number;
    return out;
  };
  const prepared = parts.filter((p) => p.space?.prepare !== undefined);
  const prepare: NonNullable<Space['prepare']> = (value, at, velocity, stored) => {
    for (const part of prepared) part.space?.prepare?.(value, at + part.at, velocity, stored);
  };
  const holdLayers: NonNullable<Space['holdLayers']> = (value, start, stored, at) => {
    for (const part of prepared) part.space?.holdLayers?.(value, start, stored, at + part.at);
  };
  const space: Space = {
    ...(prepared.length === 0 ? {} : { prepare, holdLayers }),
    is: `holds a member that ${inner.join(' and a member that ')}`,
    values: `${last.at + last.axes} numbers, each member's in its own space`,
    axes: last.at + last.axes,
    closed: solve,
    ...(parts.some((p) => p.space?.releaseVelocity !== undefined)
      ? { releaseVelocity: release }
      : {}),
    ...(formed.length > 0 ? { form: forms } : {}),
    ...(parts.every((p) => p.space === null || p.space.landsAfter !== undefined)
      ? { landsAfter: lands }
      : {}),
  };
  stretches.set(space, parts);
  return space;
}
