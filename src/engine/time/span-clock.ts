import { childTimeFor } from '../../values/motion/easing/remap.js';
import { noted } from '../history/history.js';
import type { Mixer } from '../mix/mixer.js';
import { nextFrame } from '../mix/move.js';
import { reorigin } from '../voice/records/held.js';
import type { Voice } from '../voice/voice.js';
import { clockBoundary, elapsedWith } from './clock.js';
import { clockAt } from './origin.js';
import { descendants, ownerReading } from './owner.js';
import { changeAhead, changeBehind, onto, type Stint } from './stints.js';

/**
 * Puts a child whose owner's clock ran back to before a fit or its handle changed its rate, or a fit
 * skipped it, back on the clock it ran on before, so it reads, run back over, what it read going
 * forward; and once the owner's clock reaches that change again, takes the change again. A change its
 * handle made while the owner ran back holds instead: it applies from before every other.
 */
export function unfit<I, O>(mix: Mixer<I, O>, child: Voice<I, O>, now: number): void {
  const owner = child.owner as Voice<I, O>;
  const t = ownerReading(owner, now);
  let moved = false;
  let i = changeBehind(child);
  for (; i >= 0 && t < clockBoundary(child); i = changeBehind(child)) {
    onto(child, i);
    moved = true;
  }
  for (i = changeAhead(child); i >= 0; i = changeAhead(child)) {
    if (!(t >= ((child.stints as Stint[])[i] as Stint).from)) break;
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

/** A span's own clock at mix time `at`, from 0 while it has not started. */
export function clockOf<I, O>(span: Voice<I, O>, at: number, historical = false): number {
  const t = Number.isNaN(at) ? span.anchorElapsed : readingAt(span, at, historical);
  return Math.max(0, Number.isFinite(t) ? t : span.anchorElapsed);
}

/**
 * What a voice's clock reads at mix time `at` through its owners' clocks as they stand, or with
 * `historical` as they stood by then, whatever was written after. Inverts `mixTime`: -Infinity where one yet to start has not reached its start. Unlike `ownerReading`, an
 * owner that has started reads on its clock before its start, where a seek of the owner put a time
 * its children left at.
 */
function readingAt<I, O>(voice: Voice<I, O>, at: number, historical: boolean): number {
  const t =
    voice.owner === null ? at : childTimeFor(voice.owner, readingAt(voice.owner, at, historical));
  if (t === Number.NEGATIVE_INFINITY || (voice.state === 'pending' && !(t >= voice.start)))
    return Number.NEGATIVE_INFINITY;
  return elapsedWith(historical ? clockAt(voice, t, at) : voice, t);
}
