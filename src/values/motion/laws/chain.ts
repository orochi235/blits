import type { absent } from '../../../engine/subject/numbers.js';
import type { Motions } from '../motions.js';
import type { Segment } from './stretch.js';

/**
 * Releases each stretch of `chain` from index `from` on again, on top of the one before it at its
 * own time: a stretch put in ahead of them changes where each one starts. A subject's first
 * stretch, which no change released, stays as it is.
 */
export function rebuild<I>(
  motions: Motions<I>,
  subject: I | typeof absent,
  chain: Segment[],
  from: number,
): void {
  for (let j = Math.max(from, 1); j < chain.length; j++) {
    const seg = chain[j] as Segment;
    const c = seg.change;
    if (c !== undefined) chain[j] = motions.applied(subject, chain[j - 1] as Segment, c, seg.at);
  }
}

/** The stretch of `chain`, in time order, playing at `t`: the latest released by then, else the first. */
export function playingIn(chain: readonly Segment[], t: number): Segment {
  let i = chain.length - 1;
  while (i > 0 && (chain[i] as Segment).at > t) i--;
  return chain[i] as Segment;
}
