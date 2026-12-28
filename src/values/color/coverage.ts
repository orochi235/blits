import { membersOf } from '../../engine/fold/vec/members.js';
import type { Channel } from '../../types.js';
import { between } from '../motion/easing/tweened.js';
import { isFreeTag } from './blend-modes.js';
import { lerpsCoverage, roundsHue } from './color.js';
import { blends } from './stacked-modes.js';

/** The color among a motion's axes, from `at` to its coverage at `last`. */
interface Covered {
  readonly at: number;
  readonly last: number;
  /** A blend mode's channel, where the fourth number can be a folded layer's tag instead. */
  readonly layer: boolean;
}

/** Where the values a motion hands a channel hold color with its coverage, on `axes` axes in all. */
export interface Coverage {
  readonly axes: number;
  readonly colors: readonly Covered[];
}

/** Where a motion on `channel` moves colors with coverage; null where it moves none. */
export function coverageOf(channel: Channel<unknown>): Coverage | null {
  // Asked before its members: `color()` is a `vec` of four sums too.
  const layer = blends.has(channel);
  if (layer || lerpsCoverage(channel) || roundsHue(channel))
    return { axes: 4, colors: [{ at: 0, last: 3, layer }] };
  const colors: Covered[] = [];
  let axes = 0;
  for (const m of membersOf(channel) ?? []) {
    axes = m.at + m.axes;
    const own = coverageOf(m.of);
    if (own === null) continue;
    if (own.axes === m.axes)
      for (const c of own.colors) colors.push({ ...c, at: m.at + c.at, last: m.at + c.last });
    // Ink packs the chroma it holds before its coverage. An ordered blend's member holds layers,
    // each with an opacity of its own.
    else if (m.axes === 5) colors.push({ at: m.at, last: axes - 1, layer: false });
  }
  return colors.length === 0 ? null : { axes, colors };
}

/**
 * What a motion's sample `xs` contributes, in place: a color whose coverage is not above 0 becomes
 * none at all, as every color channel's `lerp` gives it, where the motion itself, its `read` and a
 * retarget keep the signed numbers. On a blend mode's channel a layer the motion rests on stays as
 * it stands: `x0` at `x` and `to` at `g` are the ends of the stretch it plays.
 */
export function cover(
  coverage: Coverage,
  xs: Float64Array,
  x0: ArrayLike<number>,
  x: number,
  to: ArrayLike<number>,
  g: number,
): void {
  const { colors } = coverage;
  for (let c = 0; c < colors.length; c++) {
    const { at, last, layer } = colors[c] as Covered;
    const w = xs[last] as number;
    if (!(w <= 0)) continue;
    if (
      layer &&
      (w === to[g + last] || w === x0[x + last]) &&
      isFreeTag(w) &&
      // No layer holds a number below 0, where a visible color of negative coverage does.
      (xs[at] as number) >= 0 &&
      (xs[at + 1] as number) >= 0 &&
      (xs[at + 2] as number) >= 0
    )
      continue;
    for (let i = at; i <= last; i++) xs[i] = 0;
  }
}

/** Whether `cover` would change a tween's sample with `share` of the way left, before it is made. */
export function uncovers(
  coverage: Coverage,
  x0: ArrayLike<number>,
  x: number,
  to: ArrayLike<number>,
  g: number,
  share: number,
): boolean {
  const { colors } = coverage;
  for (let c = 0; c < colors.length; c++) {
    const { at, last } = colors[c] as Covered;
    if (!(between(x0[x + last] as number, to[g + last] as number, share) <= 0)) continue;
    for (let i = at; i <= last; i++)
      if (between(x0[x + i] as number, to[g + i] as number, share) !== 0) return true;
  }
  return false;
}
