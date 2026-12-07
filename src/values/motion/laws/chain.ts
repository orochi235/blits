import type { absent } from '../../../engine/subject/numbers.js';
import type { Motions } from '../motions.js';
import type { Change, Segment } from './stretch.js';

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

/** A change due by a read's time, at the time it takes effect then. */
export interface Due {
  a: number;
  change: Change;
}

/**
 * `list`'s changes due by `t`, in the order they take effect: one made in a sleep at the wake
 * `retimed` moves it to, and one no read has stamped from when it was made, as a read that frame
 * would stamp it: a trace reads a run of times, which must agree on one time for it.
 */
export function dueBy(
  list: readonly Change[],
  t: number,
  retimed: ReadonlyMap<object, number> | null,
): Due[] {
  const due: Due[] = [];
  for (const change of list) {
    const a = retimed?.get(change) ?? change.at ?? change.made;
    if (a !== undefined && a <= t) due.push({ a, change });
  }
  return due.sort((p, q) => p.a - q.a);
}

/** `seg`, at the wake `retimed` moves the change that released it to. */
export function retimedOf(seg: Segment, retimed: ReadonlyMap<object, number> | null): Segment {
  const moved = retimed === null || seg.change === undefined ? undefined : retimed.get(seg.change);
  return moved === undefined ? seg : { ...seg, at: moved };
}

/**
 * Lands `due` from index `from` on in `chain`, a subject's stretches in time order, as live reads
 * commit them, and answers the stretch playing at `t` then: each released from the stretch playing
 * when it lands, and every stretch after it released again on top of it.
 */
export function land<I>(
  motions: Motions<I>,
  subject: I | typeof absent,
  chain: Segment[],
  due: readonly Due[],
  from: number,
  t: number,
): Segment {
  for (let k = from; k < due.length; k++) {
    const { a, change } = due[k] as Due;
    const seg = motions.applied(subject, playingIn(chain, a), change, a);
    let i = chain.length;
    while (i > 0 && (chain[i - 1] as Segment).at > a) i--;
    chain.splice(i, 0, seg);
    rebuild(motions, subject, chain, i + 1);
  }
  return playingIn(chain, t);
}
