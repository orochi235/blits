import type { Voice } from '../voice/voice.js';
import { type Clock, clockBoundary } from './clock.js';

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
  /** Where it stops short of a change still ahead, for one a ramp's turn made. */
  readonly to?: number;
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

/** The stint in force at local time `t`, of those written by mix time `by`; the oldest before them all. */
export function inForce(stints: readonly Stint[], t: number, by = Number.POSITIVE_INFINITY): Stint {
  for (let i = stints.length - 1; i > 0; i--) {
    const s = stints[i] as Stint;
    if (s.since <= by && t >= s.from && (s.to === undefined || t < s.to)) return s;
  }
  return stints[0] as Stint;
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
 * Lists the clock a voice was just put on at mix time `now`, which applies from local time `from`;
 * `was` is the one it left.
 */
export function entered<I, O>(
  voice: Voice<I, O>,
  was: Standing,
  from: number,
  now: number,
  sought = false,
  to?: number,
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
  stints.push(to === undefined ? stint : { ...stint, to });
  voice.stint = n;
}

/** Where the stint a voice runs on gives way to a change still ahead; undefined for none. */
export function changeAhead<I, O>(voice: Voice<I, O>, t: number): number | undefined {
  const stints = voice.stints;
  if (stints === null) return undefined;
  const i = running(voice, stints);
  let ahead = (stints[i] as Stint).to ?? Number.POSITIVE_INFINITY;
  for (let k = i + 1; k < stints.length; k++) {
    const { from } = stints[k] as Stint;
    if (from > t && from < ahead) ahead = from;
  }
  return ahead === Number.POSITIVE_INFINITY ? undefined : ahead;
}

/** Lets go of the changes a voice would take again further on, its clock running on as it is. */
export function keepOn<I, O>(voice: Voice<I, O>, t: number, now: number): void {
  const stints = voice.stints;
  if (stints === null || changeAhead(voice, t) === undefined) return;
  const { from } = stints[running(voice, stints)] as Stint;
  entered(voice, standing(voice), from, now);
}

/** Moves where the stint a voice runs on applies from, as the wake that set its clock did. */
export function movedTo<I, O>(voice: Voice<I, O>, was: number, at: number): void {
  const stints = voice.stints;
  if (stints === null) return;
  const i = running(voice, stints);
  const s = stints[i] as Stint;
  if (s.from === was) stints[i] = { ...s, from: at };
}

/** Puts back where the stint a voice runs on applied from, sought to before the wake that moved it. */
export function undozed<I, O>(voice: Voice<I, O>, at: number): void {
  const stints = voice.stints;
  if (stints === null) return;
  const i = running(voice, stints);
  const s = stints[i] as Stint;
  if (i > 0 && s.from !== at) stints[i] = { ...s, from: at };
}

/** Takes a voice's stints away, its clock having been set outright. */
export function unlisted<I, O>(voice: Voice<I, O>): void {
  voice.stints = null;
  voice.stint = 0;
}
