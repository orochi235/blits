import { childTimeFor } from '../../values/motion/easing/remap.js';
import { noted } from '../history/history.js';
import type { Mixer } from '../mix/mixer.js';
import { nextFrame } from '../mix/move.js';
import { reorigin } from '../voice/records/held.js';
import type { Earlier, Voice } from '../voice/voice.js';
import { clockBoundary, elapsedWith } from './clock.js';
import { MOST } from './limits.js';
import { clockAt, leave, ownerReadingBefore } from './origin.js';
import { descendants, heading, ownerReading } from './owner.js';
import { inForce, leaving, standing as standingOf } from './stints.js';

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
  const was = standingOf(child);
  if (kept !== undefined && child.earlier !== null && t < clockBoundary(child))
    leftBack(child, t, ownerReadingBefore(owner, kept, now), now);
  for (let e = child.earlier; e !== null && t < clockBoundary(child); e = child.earlier) {
    // Run back, the owner's clock read all the child's did from the change on down; sought, none of it.
    listed(child, heading(owner, now, true) < 0 ? clockBoundary(child) : t);
    child.later = { ...standing(child), prev: child.later };
    take(child, e);
    child.earlier = e.prev;
    moved = true;
  }
  for (let e = child.later; e !== null && t >= clockBoundary(e); e = child.later) {
    if (child.clocks?.some((c) => c.leftAt !== undefined)) {
      // What it read between that seek back and here is on no other clock it keeps.
      const u = clockBoundary(e);
      leave(child, u, false, true, now, { landed: elapsedWith(e, u) });
    } else listed(child, clockBoundary(e));
    child.earlier = { ...standing(child), prev: child.earlier };
    take(child, e);
    child.later = e.prev;
    moved = true;
  }
  if (!moved) return;
  if (child.stints !== null) {
    leaving(child, was);
    child.stint = inForce(child.stints, t).n;
  }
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

/**
 * Keeps a child's clock as it stands, `skipped` as a fit had it, for its owner's clock to run back
 * to before the change about to replace it, and lets go of the changes it would take again.
 */
export function replacing<I, O>(c: Voice<I, O>, skipped = c.skipped): void {
  c.earlier = { ...standing(c), skipped, prev: c.earlier };
  c.later = null;
  // An owner that runs back before the oldest kept clock runs the child on that one.
  let n = 0;
  for (let e: Earlier | null = c.earlier; e !== null && n <= MOST; e = e.prev) n++;
  if (n <= MOST) return;
  // Down to half, so the copy comes once every MOST / 2 writes, not on each.
  const kept: Earlier[] = [];
  for (let e: Earlier | null = c.earlier; kept.length < MOST / 2; e = (e as Earlier).prev)
    kept.push(e as Earlier);
  let out: Earlier | null = null;
  for (let i = kept.length - 1; i >= 0; i--) out = { ...(kept[i] as Earlier), prev: out };
  c.earlier = out;
}

/** A child's clock as it stands, and whether a fit skipped it. */
function standing<I, O>(c: Voice<I, O>): Omit<Earlier, 'prev'> {
  const {
    anchorNow,
    clockSince,
    lastWay,
    anchorElapsed,
    rate,
    ramp,
    skipped,
    rateWritten,
    pendingSeek,
    pendingKeep,
    clockRebuilds: rebuilds,
  } = c;
  return {
    anchorNow,
    clockSince,
    lastWay,
    anchorElapsed,
    rate,
    ramp,
    skipped,
    rateWritten,
    pendingSeek,
    pendingKeep,
    rebuilds,
  };
}

/** Puts a child on a clock it had, which jumps where a fit skipped it on one and not the other. */
function take<I, O>(c: Voice<I, O>, e: Earlier): void {
  c.anchorNow = e.anchorNow;
  c.clockSince = e.clockSince;
  c.lastWay = e.lastWay ?? (Math.sign(e.rate) || 1);
  c.pendingSeek = e.pendingSeek ?? false;
  c.pendingKeep = e.pendingKeep ?? false;
  c.anchorElapsed = e.anchorElapsed;
  c.rate = e.rate;
  c.ramp = e.ramp;
  c.rateWritten = e.rateWritten ?? false;
  c.clockRebuilds = e.rebuilds ?? c.rebuilds;
  if (c.skipped !== e.skipped) c.seeks++;
  c.skipped = e.skipped;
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
