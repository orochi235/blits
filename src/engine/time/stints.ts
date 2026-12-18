import type { Voice } from '../voice/voice.js';
import { type Clock, clockBoundary } from './clock.js';
import { MOST } from './limits.js';

/** A voice's clock as its fields hold it, and what a write or a fit had made of it. */
export interface Standing extends Clock {
  /** The voice's `clockRebuilds` while it ran on this clock. */
  readonly rebuilds: number;
  readonly skipped: boolean;
  readonly rateWritten: boolean;
  readonly pendingSeek: boolean;
  readonly pendingKeep: boolean;
}

/**
 * A clock a voice ran on, or will where its owner's clock reaches it. A voice's are listed in the
 * order they were written, so the one in force at any time is the newest written by then that covers
 * what its owner's clock read. The one it runs on is as the voice's own fields have it, and brought
 * up to date in the list as it is left.
 */
export interface Stint extends Standing {
  /** The local time it applies from: its owner's clock, or mix time with no owner. */
  readonly from: number;
  /** The mix time it was written. */
  readonly since: number;
  /** How many were written before it, those let go of included. */
  readonly n: number;
  /** Whether a seek put the voice on it. */
  readonly sought: boolean;
  /** Where it stopped applying, for one whose neighbor was let go of. */
  readonly until?: number;
  /** The elapsed time past which it no longer answers, since a seek back whose own stint was let go of. */
  readonly cut?: number;
  /** For one written in a sleep, as it was before the sync that ended it. */
  readonly asleep?: Stint;
}

/** A voice's clock, taken before a write changes it. */
export function standing<I, O>(c: Voice<I, O>): Standing {
  return {
    anchorNow: c.anchorNow,
    clockSince: c.clockSince,
    lastWay: c.lastWay,
    anchorElapsed: c.anchorElapsed,
    rate: c.rate,
    ramp: c.ramp,
    rebuilds: c.clockRebuilds,
    skipped: c.skipped,
    rateWritten: c.rateWritten,
    pendingSeek: c.pendingSeek,
    pendingKeep: c.pendingKeep,
  };
}

/**
 * The stint in force at local time `t`, of those written by mix time `by`, or with `before` sooner;
 * the oldest before them all.
 */
export function inForce(
  stints: readonly Stint[],
  t: number,
  by = Number.POSITIVE_INFINITY,
  before = false,
): Stint {
  for (let i = stints.length - 1; i > 0; i--) {
    const s = stints[i] as Stint;
    if ((before ? s.since < by : s.since <= by) && t >= s.from) return s;
  }
  return stints[0] as Stint;
}

/**
 * Of the stints that stand, the one that applies just before the one at `i` does; -1 for none. From
 * the newest, which applies last, it walks them all.
 */
export function nextBelow(stints: readonly Stint[], i: number): number {
  const { from } = stints[i] as Stint;
  let k = i - 1;
  while (k >= 0 && !((stints[k] as Stint).from < from)) k--;
  return k;
}

/** Whether a voice's owner can take it onto another of its clocks, by running back or forward. */
export function shifts<I, O>(voice: Voice<I, O>): boolean {
  const { stints } = voice;
  return voice.owner !== null && stints !== null && nextBelow(stints, stints.length - 1) >= 0;
}

/** How many stints a voice has been given, those let go of included. */
export function stintCount(stints: readonly Stint[] | null): number {
  return stints === null ? 0 : (stints[stints.length - 1] as Stint).n + 1;
}

/** A list as it stood when it had been given `count`. */
export function stintsAt(stints: Stint[], count: number): Stint[] | null {
  let keep = stints.length;
  while (keep > 0 && (stints[keep - 1] as Stint).n >= count) keep--;
  return keep === 0 ? null : keep === stints.length ? stints : stints.slice(0, keep);
}

/** Where in a voice's list the stint it runs on is. */
function running<I, O>(voice: Voice<I, O>, stints: readonly Stint[]): number {
  let i = stints.length - 1;
  while (i > 0 && (stints[i] as Stint).n > voice.stint) i--;
  return i;
}

/** Brings the stint a voice is leaving up to date with `was`, its clock until now. */
export function leaving<I, O>(voice: Voice<I, O>, was: Standing): void {
  const stints = voice.stints;
  if (stints === null) return;
  const i = running(voice, stints);
  stints[i] = { ...(stints[i] as Stint), ...was };
}

/**
 * Lets go of an owned voice's older stints: those hidden by others as old, and past the latest
 * `MOST / 2` the rest. None goes that a seek back within history would bring back. An owner that
 * runs back before the oldest kept runs the voice on that one.
 */
function prune<I, O>(voice: Voice<I, O>, stints: Stint[]): void {
  const oldest = voice.log?.[0]?.given;
  const free = oldest === undefined ? Infinity : oldest - 1 - (stints[0] as Stint).n;
  const spare = Math.min(stints.length - MOST / 4, free);
  // A part at a time, so the work comes once every so many writes, not on each.
  if (spare < MOST / 4) return;
  const kept: Stint[] = [];
  for (let i = spare - 1; i >= 0 && kept.length < MOST / 2; i = nextBelow(stints, i))
    kept.push(stints[i] as Stint);
  if (kept.length < spare) voice.stints = [...kept.reverse(), ...stints.slice(spare)];
}

/**
 * Lists the clock a voice was just put on at mix time `now`, which applies from local time `from`;
 * `was` is the one it left.
 */
export function entered<I, O>(
  voice: Voice<I, O>,
  was: Standing,
  from: number,
  now: number,
  sought = false,
): void {
  if (voice.stints === null) {
    const first = Number.NEGATIVE_INFINITY;
    voice.stints = [{ ...was, from: first, since: first, n: 0, sought: false }];
    voice.stint = 0;
  } else leaving(voice, was);
  const stints = voice.stints as Stint[];
  const n = stintCount(stints);
  // Before the mix first plays there is no mix time to give.
  const since = Number.isNaN(now) ? Number.NEGATIVE_INFINITY : now;
  // Written where the clock it left began, under an owner, it takes that one's place before there too.
  const replaces = voice.owner !== null && clockBoundary(was) === from;
  const { from: left } = stints[running(voice, stints)] as Stint;
  const stint: Stint = { ...standing(voice), from: replaces ? left : from, since, n, sought };
  stints.push(stint);
  voice.stint = n;
  if (voice.owner !== null && stints.length > MOST) prune(voice, stints);
}

/** Where in a voice's list the next change ahead of the stint it runs on is; -1 for none. */
export function changeAhead<I, O>(voice: Voice<I, O>): number {
  const stints = voice.stints;
  if (stints === null) return -1;
  const { from } = stints[running(voice, stints)] as Stint;
  let ahead = -1;
  let i = stints.length - 1;
  while (i >= 0 && (stints[i] as Stint).from > from) {
    ahead = i;
    i = nextBelow(stints, i);
  }
  return ahead;
}

/** Lists the clock a ramp turned a voice onto, as `entered` does, with the changes ahead of it still ahead. */
export function turned<I, O>(voice: Voice<I, O>, was: Standing, from: number, now: number): void {
  const ahead: Stint[] = [];
  const stints = voice.stints;
  if (stints !== null && voice.owner !== null) {
    const on = running(voice, stints);
    for (let i = stints.length - 1; i > on; i = nextBelow(stints, i))
      if ((stints[i] as Stint).from > from) ahead.push(stints[i] as Stint);
  }
  entered(voice, was, from, now);
  const list = voice.stints as Stint[];
  for (let i = ahead.length - 1; i >= 0; i--)
    list.push({ ...(ahead[i] as Stint), since: now, n: stintCount(list) });
}

/** Puts a voice on the stint at `i` in its list, which jumps where a fit skipped it on one and not the other. */
export function onto<I, O>(voice: Voice<I, O>, i: number): void {
  leaving(voice, standing(voice));
  const s = (voice.stints as Stint[])[i] as Stint;
  voice.stint = s.n;
  voice.anchorNow = s.anchorNow;
  voice.clockSince = s.clockSince;
  voice.lastWay = s.lastWay ?? (Math.sign(s.rate) || 1);
  voice.pendingSeek = s.pendingSeek;
  voice.pendingKeep = s.pendingKeep;
  voice.anchorElapsed = s.anchorElapsed;
  voice.rate = s.rate;
  voice.ramp = s.ramp;
  voice.rateWritten = s.rateWritten;
  voice.clockRebuilds = s.rebuilds;
  if (voice.skipped !== s.skipped) voice.seeks++;
  voice.skipped = s.skipped;
}

/** Where in a voice's list the stint that stands before the one it runs on is; -1 for none. */
export function changeBehind<I, O>(voice: Voice<I, O>): number {
  return voice.stints === null ? -1 : nextBelow(voice.stints, running(voice, voice.stints));
}

/** Lets go of the changes a voice would take again further on, its clock running on as it is. */
export function keepOn<I, O>(voice: Voice<I, O>, now: number): void {
  const stints = voice.stints;
  if (stints === null || changeAhead(voice) < 0) return;
  const { from } = stints[running(voice, stints)] as Stint;
  entered(voice, standing(voice), from, now);
}

/**
 * Counts the stints a voice was given in a sleep from mix time `now`, its local time `at`, where they
 * were anchored at `was`. Gives the mix time they were written; NaN where it has no list.
 */
export function wokeStints<I, O>(voice: Voice<I, O>, was: number, at: number, now: number): number {
  const stints = voice.stints;
  if (stints === null) return Number.NaN;
  const { since } = stints[running(voice, stints)] as Stint;
  // Nothing is written between a sleep's start and its end but in the sleep, whose mix time stands still.
  for (let i = stints.length - 1; i > 0; i--) {
    const s = stints[i] as Stint;
    if (s.since !== since) break;
    stints[i] = {
      ...s,
      from: s.from === was ? at : s.from,
      since: now,
      anchorNow: s.anchorNow === was ? at : s.anchorNow,
      clockSince: s.clockSince === was ? at : s.clockSince,
      asleep: s,
    };
  }
  return since;
}

/** Puts back the stints a voice was given in a sleep as they were before the wake that moved them. */
export function undozed<I, O>(voice: Voice<I, O>): void {
  const stints = voice.stints;
  if (stints === null) return;
  const { since } = stints[running(voice, stints)] as Stint;
  for (let i = stints.length - 1; i > 0; i--) {
    const { since: woke, asleep } = stints[i] as Stint;
    if (woke !== since || asleep === undefined) break;
    stints[i] = asleep;
  }
}

/** Takes a voice's stints away, its clock having been set outright. */
export function unlisted<I, O>(voice: Voice<I, O>): void {
  voice.stints = null;
  voice.stint = 0;
}
