import { membersOf } from '../../../engine/fold/vec/members.js';
import { spaceOfMembers } from '../../../engine/fold/vec/memberspace.js';
import { Loans } from '../../../nest.js';
import { release, shared } from '../../../shared.js';
import type { Channel } from '../../../types.js';
import { blendRuleOf } from '../../color/blend-modes.js';
import { roundsHue } from '../../color/color.js';
import {
  closedInk,
  closedLch,
  releaseInk,
  releaseLch,
  releaseRatesInk,
  releaseRatesLch,
} from '../../color/lch.js';
import { hasStack, prepareStackMotion, stackColor } from '../../color/stacked-modes.js';
import type { Curve } from '../easing/easing.js';
import { closed } from './closed.js';

/** Residual lengths in a space's solve coordinates, accumulated without snapping. */
export interface SettleMeasure {
  distance: number;
  speed: number;
  /** Dot product of the two residuals in undamped length-settle units. */
  dot?: number;
  /** The read asks whether later samples can leave tolerance. */
  permanent?: true;
  /** Defer snapping to the enclosing stretch without accumulating joint lengths. */
  snapOnly?: boolean;
}

/**
 * `closed` for a channel whose values are not points on a line: the stretch read from `x0`, `v0`
 * and `to` at `x`, `v` and `g`, solved in coordinates where it is one, and the position and
 * velocity at voice time `t` written back into `xo` and `vo` as the channel's own values.
 */
export type ClosedIn = (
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
  measure?: SettleMeasure,
  form?: number,
) => boolean;

/**
 * Whether a stretch of `closed`'s arguments, let go of at `t` toward the target at `ng` in `next`,
 * hands on the form it is solved in, as {@link Segment.form} holds it: a bit a member, 0 where the
 * value and target alone say how the next one starts.
 */
export type FormIn = (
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
  form: number,
  next: ArrayLike<number>,
  ng: number,
  deferSettle?: boolean,
) => number;

/** Applies drift settle at release, returning the velocity in the channel's stored coordinates. */
export type ReleaseVelocity = (
  law: readonly number[],
  value: number[],
  velocity: number[],
) => number[];

/**
 * The space a channel's values lie in, where a straight line through their numbers is not the way
 * the channel goes between them: a motion on it solves its stretches there instead.
 */
export interface Space {
  /** Identity of a stock solver across module copies of the same release. */
  readonly key?: string;
  /** What the channel is, finishing "channel x …", for an error. */
  readonly is: string;
  /** What a motion on it moves, for an error. */
  readonly values: string;
  readonly axes: number;
  /** For a packed color stack, how it moves: two of one width and way solve alike, built apart. */
  readonly stack?: 'hue' | 'straight';
  readonly closed: ClosedIn;
  /** Prepares numeric coordinates and a launch tangent, keeping authored layers in the stored stop. */
  readonly prepare?: (value: number[], at: number, velocity?: number[], stored?: number[]) => void;
  /** Restores any whole stack that a computed target holds at its starting color. */
  readonly holdLayers?: (value: number[], start: number[], stored: number[], at: number) => void;
  readonly releaseVelocity?: ReleaseVelocity;
  /** Drift launch velocity in solve coordinates, for a composite length decision. */
  readonly releaseRates?: (value: number[], velocity: number[]) => ArrayLike<number>;
  /** Optional. For a space where one value has two forms, which its numbers alone cannot tell apart. */
  readonly form?: FormIn;
  /** Optional. `closed` split where a crowd can keep its first half: each stretch's start placed once,
   *  as its row copies the stretch, and solved from there every frame. */
  readonly placed?: Placed;
  /** Optional. `landsAfter` in the space: the fewest ms before a motion at `x` from `xi`, moving at
   *  `v` from `vi` toward `to` from `ti`, can land. Without it, a motion in the space says 0. */
  readonly landsAfter?: LandsAfterIn;
  /** Writes the residual and rate used to estimate a joint landing bound. */
  readonly landingCoordinates?: (
    x: ArrayLike<number>,
    xi: number,
    v: ArrayLike<number>,
    vi: number,
    to: ArrayLike<number>,
    ti: number,
    distances: Float64Array,
    speeds: Float64Array,
    at: number,
  ) => number;
}

/** {@link Space.placed}: a stretch's start in `size` numbers, and `closed` read from them. */
export interface Placed {
  readonly size: number;
  /** Places the stretch at `x0` from `x`, moving at `v0` from `v` toward `to` from `g` under `law`,
   *  into `out` from `o`. */
  place(
    law: Float64Array,
    x0: ArrayLike<number>,
    x: number,
    v0: ArrayLike<number>,
    v: number,
    to: ArrayLike<number>,
    g: number,
    out: Float64Array,
    o: number,
  ): void;
  /** `closed` from a start `place` wrote at `o` in `placed`, under the same law. */
  closed(
    law: Float64Array,
    ease: Curve | undefined,
    at: number,
    ms: number,
    placed: Float64Array,
    o: number,
    t: number,
    xo: Float64Array,
    vo: Float64Array,
  ): boolean;
}

/** {@link Space.landsAfter}'s shape. */
export type LandsAfterIn = (
  law: Float64Array,
  x: ArrayLike<number>,
  xi: number,
  v: ArrayLike<number>,
  vi: number,
  to: ArrayLike<number>,
  ti: number,
) => number;

/** Round the hue, as `ink` travels. */
export const HUE: Space = {
  key: `hue@${release}`,
  is: 'goes round the hue',
  values: 'oklab() values, four numbers each',
  axes: 4,
  closed: closedLch,
  releaseVelocity: releaseLch,
  releaseRates: releaseRatesLch,
};

/** Ink's five-number form inside a packed vector. Standalone motion still takes compact stops. */
const PACKED_INK: Space = {
  ...HUE,
  key: `packed-ink@${release}`,
  values: 'five numbers holding premultiplied OKLab, chroma, and coverage',
  axes: 5,
  closed: closedInk,
  releaseVelocity: releaseInk,
  releaseRates: releaseRatesInk,
};

/** Packed stacks travel as compact colors and keep the authored layers at the stops. */
function packedStack(axes: number, round: boolean): Space {
  const scratch = new Loans(() => ({ start: [0, 0, 0, 0], goal: [0, 0, 0, 0] }));
  const stationary = [0, 0, 0, 0];
  const compact: ClosedIn = (law, ease, at, ms, x0, x, v0, v, to, g, t, xo, vo, measure) => {
    const still = round
      ? closedLch(law, ease, at, ms, x0, x, v0, v, to, g, t, xo, vo, measure)
      : closed(
          law,
          ease,
          4,
          at,
          ms,
          x0,
          x,
          v0,
          v,
          to,
          g,
          t,
          xo,
          vo,
          undefined,
          0,
          measure === undefined,
          measure,
        );
    xo.fill(0, 4, axes);
    vo.fill(0, 4, axes);
    return still;
  };
  const solve: ClosedIn = (law, ease, at, ms, x0, x, v0, v, to, g, t, xo, vo, measure) => {
    const fromStack = hasStack(x0, x, axes);
    const toStack = hasStack(to, g, axes);
    if (!fromStack && !toStack)
      return compact(law, ease, at, ms, x0, x, v0, v, to, g, t, xo, vo, measure);
    let same = fromStack && toStack;
    for (let i = 0; same && i < axes; i++) same = x0[x + i] === to[g + i] && v0[v + i] === 0;
    const { start, goal } = scratch.take();
    try {
      if (!same) {
        if (fromStack) stackColor(x0, x, axes, start);
        if (toStack) stackColor(to, g, axes, goal);
      }
      const still = compact(
        law,
        ease,
        at,
        ms,
        same ? stationary : fromStack ? start : x0,
        fromStack ? 0 : x,
        v0,
        v,
        same ? stationary : toStack ? goal : to,
        toStack ? 0 : g,
        t,
        xo,
        vo,
        measure,
      );
      if (measure === undefined && still && toStack) {
        for (let i = 0; i < axes; i++) xo[i] = to[g + i] as number;
      } else if (!measure?.permanent && fromStack && (same || t <= at)) {
        // The residual above is numeric even while a sibling needs the pose to stay unsnapped.
        for (let i = 0; i < axes; i++) xo[i] = x0[x + i] as number;
      }
      return still;
    } finally {
      scratch.give();
    }
  };
  return {
    ...(round ? HUE : {}),
    stack: round ? 'hue' : 'straight',
    is: round ? HUE.is : 'moves a stacked color through OKLab',
    values: 'ordered color stacks or padded OKLab values',
    axes,
    closed: solve,
    prepare: (value, at, velocity, stored) => prepareStackMotion(axes, value, at, velocity, stored),
    holdLayers: (value, start, stored, at) => {
      if (!hasStack(stored, at, axes)) return;
      for (let i = at; i < at + axes; i++) if (value[i] !== start[i]) return;
      for (let i = at; i < at + axes; i++) value[i] = stored[i] as number;
    },
    ...(round
      ? {
          releaseVelocity: (law, value, velocity) => {
            const kept = releaseLch(law, value, velocity);
            if (kept !== velocity) for (let i = 0; i < 4; i++) velocity[i] = kept[i] as number;
            return velocity;
          },
        }
      : {}),
  };
}

const spaces = shared<object, Space>('motion-space@1');

/** Gives a stock channel the space a motion on it moves in. */
export function movesIn(channel: Channel<unknown>, space: Space): void {
  spaces.set(channel, space);
}

/** The space a motion on `channel` moves in; undefined where its numbers are a line. */
export function spaceOf(channel: Channel<unknown>): Space | undefined {
  const own = spaces.get(channel) ?? (roundsHue(channel) ? HUE : undefined);
  if (own !== undefined) return own;
  const members = membersOf(channel);
  if (members === undefined || !members.some((m) => m.axes > 1)) return undefined;
  return spaceOfMembers(members, (m) => {
    const rule = blendRuleOf(m.of);
    if (rule?.kind === 'stack') return packedStack(m.axes, rule.round === true);
    const own = spaceOf(m.of);
    return m.axes === 5 && own === HUE ? PACKED_INK : own;
  });
}
