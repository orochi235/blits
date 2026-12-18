import { childTimeFor } from '../../values/motion/easing/remap.js';
import type { Voice } from '../voice/voice.js';
import { type Clock, clockBoundary, elapsedWith } from './clock.js';
import { MOST } from './limits.js';
import { trimmed } from './trim.js';

/** A clock a voice ran on before its current one, until its local time `until`. */
export interface Past extends Clock {
  until: number;
  /** The voice's `rebuilds` while it ran on this clock. */
  rebuilds: number;
  /** Whether the voice left it by a seek. */
  sought: boolean;
  /** Mix time of the seek that left this clock, when it was recorded. */
  soughtAt?: number;
  /** How many clocks the voice had left before it, those let go included; absent from a store written before it was kept. */
  n?: number;
  /** For one in `originPrefix`: a later seek that kept state went back to here, and what lies past it starts afresh. */
  cut?: number;
  /**
   * What the voice's clock read once an owner's seek that kept state took it off this one, back to a
   * clock it ran on before, or once it took a later one again: what lies past it starts afresh.
   */
  landed?: number;
  /** Mix time of that seek. Origins on the clocks up to here are read on its owners' clocks before it. */
  leftAt?: number;
}

/**
 * Keeps the clock a voice is leaving at its local time `u`, ahead of a rate change, ramp or seek,
 * where a subject's origin could still be found on it.
 */
export function leave<I, O>(
  voice: Voice<I, O>,
  u: number,
  sought = false,
  kept = false,
  soughtAt?: number,
  back?: Pick<Past, 'landed' | 'leftAt'>,
): void {
  const past = voice.clocks;
  // Fixed steps may read the clock at any interval end, even between rate changes.
  const reach =
    voice.holding !== null ||
    voice.spec.stagger !== undefined ||
    voice.spec.marks !== undefined ||
    voice.patch.step !== undefined
      ? Number.POSITIVE_INFINITY
      : 0;
  // A seek that keeps state leaves the clock a frozen record's end is found on: see `keptEnd`.
  // Where `reach` has no end no clock reaches it, and looking would cost more the more are kept.
  if (
    reach === 0 &&
    !sought &&
    !kept &&
    !voice.freezesAfter &&
    past !== null &&
    !canRunBack(voice) &&
    reached(past, 0) >= reach &&
    reached(past, fresh(voice)) >= reach
  )
    return;
  const { anchorNow, anchorElapsed, rate, ramp, rebuilds } = voice;
  const n = leftCount(past);
  const left: Past = { anchorNow, anchorElapsed, rate, ramp, until: u, rebuilds, sought, n };
  if (soughtAt !== undefined) left.soughtAt = soughtAt;
  if (back !== undefined) Object.assign(left, back);
  if (past === null) voice.clocks = [left];
  else {
    // Half at a time, so the work comes once every MOST / 2 clocks, not on each; the first time
    // sooner by the voice's id, so voices written every frame together don't all do it in one.
    const early = voice.originPrefix === null ? voice.id % (MOST / 2) : 0;
    const spare = Math.min(past.length - MOST / 2, settled(voice, past));
    if (spare < MOST / 2 - early) past.push(left);
    else {
      voice.originPrefix = trimmed(voice, past, spare);
      voice.clocks = [...past.slice(spare), left];
    }
  }
}

/**
 * How many of a voice's oldest past clocks no seek back within history would take off again, less
 * one, which keeps its place in their count.
 */
function settled<I, O>(voice: Voice<I, O>, past: readonly Past[]): number {
  const oldest = voice.log?.[0];
  return oldest === undefined ? past.length : oldest.past - 1 - ((past[0] as Past).n ?? 0);
}

/** Whether the clock has a backward leg before it turns or ends. */
function canRunBack(clock: Clock): boolean {
  return clock.rate < 0 || (clock.ramp?.from ?? 0) < 0 || (clock.ramp?.to ?? 0) < 0;
}

/** How many clocks a voice has left, those let go included. */
export function leftCount(past: readonly Past[] | null): number {
  return past === null || past.length === 0
    ? 0
    : ((past[past.length - 1] as Past).n ?? past.length - 1) + 1;
}

/** A voice's past clocks as they stood when it had left `count`. */
export function pastAt(past: Past[], count: number): Past[] | null {
  if (leftCount(past) <= count) return past;
  const keep = past.findIndex((p, i) => (p.n ?? i) >= count);
  return keep <= 0 ? null : past.slice(0, keep);
}

/** The most a voice's past clocks from index `from` read before they were left. */
function reached(past: readonly Past[], from: number): number {
  let most = Number.NEGATIVE_INFINITY;
  for (let i = from; i < past.length; i++) {
    const p = past[i] as Past;
    const e = elapsedWith(p, p.until);
    if (e > most) most = e;
  }
  return most;
}

/** Where a walk for a record rebuilt by the voice's last seek starts: its first clock since. */
export function fresh<I, O>(voice: Voice<I, O>): number {
  const past = voice.clocks;
  if (past === null) return 0;
  let i = 0;
  while (i < past.length && (past[i] as Past).rebuilds !== voice.rebuilds) i++;
  return i;
}

/**
 * What an owner's clock reads at mix time `now`, through every owner above it: -Infinity before it
 * starts, where its children show nothing.
 */
export function ownerReading<I, O>(owner: Voice<I, O>, now: number): number {
  const t = owner.owner === null ? now : ownerReading(owner.owner, now);
  return t >= owner.start ? childTimeFor(owner, elapsedWith(owner, t)) : Number.NEGATIVE_INFINITY;
}

/** What an owner's clock read at mix time `now` just before the seek of `sought`, it or one above it. */
export function ownerReadingBefore<I, O>(
  owner: Voice<I, O>,
  sought: Voice<I, O>,
  now: number,
): number {
  const past = owner === sought ? owner.clocks?.at(-1) : undefined;
  const t =
    past?.until ?? (owner.owner === null ? now : ownerReadingBefore(owner.owner, sought, now));
  if (!(t >= owner.start)) return Number.NEGATIVE_INFINITY;
  return childTimeFor(owner, elapsedWith(past ?? clockAt(owner, t), t));
}

/** Reads an owner's clock for an anchor, whose mark may precede the owner's opening. */
export function ownerAnchor<I, O>(owner: Voice<I, O>, now: number): number {
  const t = owner.owner === null ? now : ownerAnchor(owner.owner, now);
  return childTimeFor(owner, elapsedWith(owner, t));
}

/** The clock a voice ran at local time `t`. */
export function clockAt<I, O>(voice: Voice<I, O>, t: number): Clock {
  if (voice.owner !== null) {
    if (t >= clockBoundary(voice)) {
      let clock: Clock = voice;
      for (let later = voice.later; later !== null && t >= clockBoundary(later); later = later.prev)
        clock = later;
      return clock;
    }
    let oldest: Clock | undefined;
    for (let earlier = voice.earlier; earlier !== null; earlier = earlier.prev) {
      if (t >= clockBoundary(earlier)) return earlier;
      oldest = earlier;
    }
    if (oldest !== undefined) return oldest;
  }
  if (t < voice.anchorNow && voice.clocks !== null) {
    for (let i = voice.clocks.length - 1; i >= 0; i--) {
      const past = voice.clocks[i] as Past;
      if (t >= past.anchorNow && t <= past.until) return past;
    }
  }
  return voice;
}

/** Reads the clock an owner ran at mix time `now`, through every owner above it. */
export function ownerReadingAt<I, O>(owner: Voice<I, O>, now: number): number {
  const t = owner.owner === null ? now : ownerReadingAt(owner.owner, now);
  return t >= owner.start
    ? childTimeFor(owner, elapsedWith(clockAt(owner, t), t))
    : Number.NEGATIVE_INFINITY;
}

/** What the voice clock read at an earlier mix time. */
export function elapsedAt<I, O>(voice: Voice<I, O>, now: number): number {
  const t = voice.owner === null ? now : ownerReadingAt(voice.owner, now);
  return t === Number.NEGATIVE_INFINITY ? t : elapsedWith(clockAt(voice, t), t);
}
