import { childTimeFor } from '../../values/motion/easing/remap.js';
import { noted } from '../history/history.js';
import type { Mixer } from '../mix/mixer.js';
import { nextFrame } from '../mix/move.js';
import { reorigin } from '../voice/records/held.js';
import type { Voice } from '../voice/voice.js';
import { clockBoundary, elapsedWith } from './clock.js';
import { clockAt, leave, ownerReadingBefore } from './origin.js';
import { descendants, heading, ownerReading } from './owner.js';
import { changeAhead, changeBehind, onto, type Stint } from './stints.js';

/**
 * Puts a child whose owner's clock ran back to before a fit or its handle changed its rate, or a fit
 * skipped it, back on the clock it ran on before, so it reads, run back over, what it read going
 * forward; and once the owner's clock reaches that change again, takes the change again. `kept` is
 * the owner above it a seek that keeps state has just moved, where one did.
 */
export function unfit<I, O>(
  mix: Mixer<I, O>,
  child: Voice<I, O>,
  now: number,
  kept?: Voice<I, O>,
): void {
  const owner = child.owner as Voice<I, O>;
  const t = ownerReading(owner, now);
  let moved = false;
  let i = changeBehind(child);
  if (kept !== undefined && i >= 0 && t < clockBoundary(child))
    leftBack(child, t, ownerReadingBefore(owner, kept, now), now);
  for (; i >= 0 && t < clockBoundary(child); i = changeBehind(child)) {
    // Run back, the owner's clock read all the child's did from the change on down; sought, none of it.
    listed(child, heading(owner, now, true) < 0 ? clockBoundary(child) : t);
    onto(child, i);
    moved = true;
  }
  for (i = changeAhead(child); i >= 0; i = changeAhead(child)) {
    const next = (child.stints as Stint[])[i] as Stint;
    if (!(t >= next.from)) break;
    if (child.clocks?.some((c) => c.leftAt !== undefined)) {
      // What it read between that seek back and here is on no other clock it keeps.
      leave(child, next.from, false, true, now, { landed: elapsedWith(next, next.from) });
    } else listed(child, next.from);
    onto(child, i);
    moved = true;
  }
  if (!moved) return;
  mix.frame = nextFrame();
  reorigin(mix, child, now);
  if (child.holding !== null) descendants(child, (voice) => reorigin(mix, voice, now));
  // A voice it held that has left is on no list a sync visits, and its marks read this clock too.
  mix.markIx.clockMoved(mix, child);
  noted(mix, child);
  mix.lanes?.refill();
}

/**
 * Lists the clock a child's owner takes it off at mix time `now` by a seek back to `t` that keeps
 * state: what it has stepped since a seek of its own counts from that clock, which it ran on until `u`.
 */
function leftBack<I, O>(child: Voice<I, O>, t: number, u: number, now: number): void {
  if (child.state === 'pending' || !Number.isFinite(u)) return;
  // With no seek of its own, its first clock dates all it stepped itself, but not what it holds did.
  if (child.holding === null && child.rebuilds === 0 && child.originPrefix === null)
    if (!child.clocks?.some((c) => c.sought)) return;
  const landed = elapsedWith(clockAt(child, t), t);
  leave(child, u, false, true, undefined, { landed, leftAt: now });
}

/**
 * Lists the clock a child is leaving at owner time `u`, where it is the first since a seek rebuilt
 * its records, which count from it.
 */
function listed<I, O>(child: Voice<I, O>, u: number): void {
  if (child.rebuilds > 0 && !child.clocks?.some((c) => c.rebuilds === child.rebuilds))
    leave(child, u);
}

/** A span's own clock at mix time `at`, from 0 while it has not started. */
export function clockOf<I, O>(span: Voice<I, O>, at: number, historical = false): number {
  const t = Number.isNaN(at) ? span.anchorElapsed : readingAt(span, at, historical);
  return Math.max(0, Number.isFinite(t) ? t : span.anchorElapsed);
}

/**
 * What a voice's clock reads at mix time `at` through its owners' clocks as they stand, inverting
 * `mixTime`: -Infinity where one yet to start has not reached its start. Unlike `ownerReading`, an
 * owner that has started reads on its clock before its start, where a seek of the owner put a time
 * its children left at.
 */
function readingAt<I, O>(voice: Voice<I, O>, at: number, historical: boolean): number {
  const t =
    voice.owner === null ? at : childTimeFor(voice.owner, readingAt(voice.owner, at, historical));
  if (t === Number.NEGATIVE_INFINITY || (voice.state === 'pending' && !(t >= voice.start)))
    return Number.NEGATIVE_INFINITY;
  return elapsedWith(historical ? clockAt(voice, t) : voice, t);
}
