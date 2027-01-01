import { absent } from '../../../engine/subject/numbers.js';
import { Loans } from '../../../nest.js';
import type { Motions } from '../motions.js';
import { type Change, eventOrder, nextVersion, type Segment } from './stretch.js';

interface Release extends Due {
  motion: object | undefined;
  subject: unknown;
  previous: Release | undefined;
}

const emptyChange: Change = {};
const releaseFrames = new Loans<Release>(() => ({
  motion: undefined,
  subject: undefined,
  change: emptyChange,
  a: 0,
  previous: undefined,
}));

/** The stack is present only while a host callback can reenter a release. */
export let releasing: Release | undefined;

export function beginRelease<I>(
  motions: Motions<I>,
  subject: I | typeof absent,
  change: Change,
  a: number,
): Release | undefined {
  const previous = releasing;
  if (motions.shape.calls) {
    const frame = releaseFrames.take();
    frame.motion = motions;
    frame.subject = subject;
    frame.change = change;
    frame.a = a;
    frame.previous = previous;
    releasing = frame;
  }
  return previous;
}

export function endRelease(previous: Release | undefined): void {
  const frame = releasing;
  if (frame === undefined || frame === previous) return;
  releasing = previous;
  frame.motion = undefined;
  frame.subject = undefined;
  frame.change = emptyChange;
  frame.previous = undefined;
  releaseFrames.give();
}

export function releaseCutoff<I>(motions: Motions<I>, subject: I | typeof absent): Due | undefined {
  let first: Due | undefined;
  for (let active = releasing; active !== undefined; active = active.previous)
    if (
      active.motion === motions &&
      (active.subject === subject || Object.is(active.subject, subject)) &&
      (first === undefined || afterRelease(first.a, first.change, active))
    )
      first = active;
  return first;
}

export function afterRelease(a: number, change: Change, cutoff: Due): boolean {
  return change === cutoff.change || releaseOrder(a, change, cutoff.a, cutoff.change) >= 0;
}

function limitChain(chain: Segment[], cutoff: Due, hasSubject: boolean): void {
  const minimum = hasSubject ? 0 : 1;
  while (chain.length > minimum) {
    const { at, change } = chain[chain.length - 1] as Segment;
    if (change === undefined || !afterRelease(at, change, cutoff)) break;
    chain.pop();
  }
}

/** Inserts a stretch and releases the stretches after it from their new predecessors. */
export function insertStretch<I>(
  motions: Motions<I>,
  subject: I | typeof absent,
  chain: Segment[],
  segment: Segment,
  remember = false,
  committing = false,
): boolean {
  // The initial pose stands outside the editable timeline and supplies its first predecessor.
  const first = chain[0]?.change === undefined ? 1 : 0;
  let i = chain.length;
  while (i > first && stretchOrder(chain[i - 1] as Segment, segment.at, segment.change) > 0) i--;
  const by = remember ? segment.change : undefined;
  chain.splice(i, 0, segment);
  for (let j = i + 1; j < chain.length; j++) {
    const was = chain[j] as Segment;
    if (was.change === undefined) continue;
    for (let active = releasing; active !== undefined; active = active.previous)
      if (active.change === was.change) {
        if (!committing) chain.length = j;
        return false;
      }
    const next = motions.applied(subject, chain[j - 1] as Segment, was.change, was.at);
    chain[j] =
      by === undefined ? next : { ...next, prior: { by, segment: was, order: nextVersion() } };
  }
  return true;
}

/** Selects the version of a stretch that a frame could have seen. */
function stretchThen(segment: Segment, keeps: (change: Change) => boolean): Segment {
  let current = segment;
  while (current.prior !== undefined && !keeps(current.prior.by)) current = current.prior.segment;
  return current;
}

/** Restores the stretch chain a frame could have seen, releasing a changed suffix in order. */
export function chainThen<I>(
  motions: Motions<I>,
  subject: I | typeof absent,
  stretches: readonly Segment[],
  keeps: (change: Change) => boolean,
): Segment[] {
  const chain: Segment[] = [];
  const cutoff = releaseCutoff(motions, subject);
  let changed = false;
  for (const segment of stretches) {
    const kept = stretchThen(segment, keeps);
    const change = kept.change;
    if (change === undefined) {
      chain.push(kept);
      continue;
    }
    if (cutoff !== undefined && afterRelease(kept.at, change, cutoff)) continue;
    if (!keeps(change)) {
      changed = true;
      continue;
    }
    if (changed && chain.length === 0 && subject !== absent)
      chain.push(motions.freshRun(subject, false).stretches[0] as Segment);
    const previous = chain.at(-1);
    // A saved version supplies its original trajectory at the first edit. Changes after
    // that point may have inherited a different predecessor and need to land again.
    chain.push(
      changed && previous !== undefined
        ? motions.applied(subject, previous, change, kept.at)
        : kept,
    );
    changed ||= kept !== segment;
  }
  return chain;
}

/** The stretch of `chain`, in time order, playing at `t`: the latest released by then, else the first. */
export function playingIn(chain: readonly Segment[], t: number, before?: Change): Segment {
  let i = chain.length - 1;
  while (i > 0 && stretchOrder(chain[i] as Segment, t, before) > 0) i--;
  return chain[i] as Segment;
}

export function stretchOrder(seg: Segment, at: number, change: Change | undefined): number {
  return seg.change === undefined || change === undefined
    ? seg.at - at
    : releaseOrder(seg.at, seg.change, at, change);
}

/** A change due by a read's time, at the time it takes effect then. */
export interface Due {
  a: number;
  change: Change;
}

/** A sleeping change at a tied time takes its place in the frame that woke it. */
export function wakeOrder(a: Change, b: Change): number {
  if (a.wokeSeq === undefined && b.wokeSeq === undefined) return 0;
  const seqA = a.wokeSeq ?? a.seq ?? 0;
  const seqB = b.wokeSeq ?? b.seq ?? 0;
  return seqA - seqB || Number(a.wokeSeq === undefined) - Number(b.wokeSeq === undefined);
}

/** Orders releases by time and then by the wake that placed a tied change. */
export function releaseOrder(a: number, p: Change, b: number, q: Change): number {
  return a - b || eventOrder(p) - eventOrder(q) || wakeOrder(p, q);
}

export function dueOrder(p: Due, q: Due): number {
  return releaseOrder(p.a, p.change, q.a, q.change);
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
  unstamped = true,
): Due[] {
  const due: Due[] = [];
  for (const change of list) {
    const moved = retimed?.get(change);
    if (moved === undefined && change.dozing === true) continue;
    const a = moved ?? change.at ?? (unstamped ? change.firstAt : undefined);
    if (a !== undefined && a <= t) due.push({ a, change });
  }
  if (retimed === null) return due.sort(dueOrder);
  // Waking requeues each sleeping change after the changes already booked for that time.
  return due.sort((p, q) => {
    const heldP = retimed?.has(p.change) === true;
    const heldQ = retimed?.has(q.change) === true;
    return (
      p.a - q.a ||
      Number(heldP) - Number(heldQ) ||
      (heldP && heldQ
        ? eventOrder(p.change) - eventOrder(q.change) ||
          (p.change.seq ?? 0) - (q.change.seq ?? 0) ||
          (p.change.ord ?? 0) - (q.change.ord ?? 0)
        : releaseOrder(p.a, p.change, q.a, q.change))
    );
  });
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
  const cutoff = releaseCutoff(motions, subject);
  if (cutoff !== undefined) {
    limitChain(chain, cutoff, subject !== absent);
    if (chain.length === 0 && subject !== absent)
      chain.push(motions.freshRun(subject, false).stretches[0] as Segment);
  }
  for (let k = from; k < due.length; k++) {
    const { a, change } = due[k] as Due;
    if (cutoff !== undefined && afterRelease(a, change, cutoff)) break;
    const seg = motions.applied(subject, playingIn(chain, a, change), change, a);
    if (!insertStretch(motions, subject, chain, seg)) break;
  }
  return playingIn(chain, t);
}
