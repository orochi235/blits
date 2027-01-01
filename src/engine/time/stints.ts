import type { Voice } from '../voice/voice.js';
import { type Clock, clockBoundary } from './clock.js';
import { MOST } from './limits.js';
import { trimmed } from './trim.js';

/** A voice's clock as its fields hold it, and what a write or a fit had made of it. */
export interface Standing extends Clock {
  /** The voice's `clockRebuilds` while it ran on this clock. */
  readonly rebuilds: number;
  readonly skipped: boolean;
  readonly rateWritten: boolean;
  readonly pendingSeek: boolean;
  readonly openingElapsed?: number;
  readonly pendingKeep: boolean;
}

/**
 * A clock a voice ran on, or will where its owner's clock reaches it. A voice's are listed in the
 * order they were written, so the one in force at any time is the newest written by then that covers
 * what its owner's clock read. The one it runs on is as the voice's own fields have it, and brought
 * up to date in the list as it is left.
 */
export interface Stint extends Standing {
  /**
   * The local time it applies from: its owner's clock, or mix time with no owner. -Infinity for the
   * first, and for one written while its owner ran back, which covers all its owner can run back to.
   */
  readonly from: number;
  /** The mix time it was written. */
  readonly since: number;
  /** How many were written before it, those let go of included. */
  readonly n: number;
  /**
   * When it was written among all voices' stints, for those of an owner and what it holds written at one
   * mix time. Absent from a store written before it was kept: see `orderOf`.
   */
  readonly order?: number;
  /** Whether a seek put the voice on it, or will where its owner's clock reaches it. */
  readonly sought: boolean;
  /** An owned write explicitly took effect behind its own clock boundary. */
  readonly held?: true;
  /**
   * For one that jumps where an earlier seek had it jump: listed again as a ramp turned the voice
   * short of it, or written where that seek applies from and in its place. See `soughtThen`.
   */
  readonly again?: true;
  /** The mix time of the last one a seek made, of it and those before it, or later; -Infinity for none. */
  readonly soughtBy: number;
  /** For one written in a sleep, as it was before the sync that ended it. */
  readonly asleep?: Stint;
}

/** Whether a seek was made at a stint's `since`, and not before it: `sought` says only that it jumps there. */
export function soughtThen(stint: Stint): boolean {
  return stint.sought && stint.again !== true;
}

/**
 * Which writes made at the mix time asked of count: `false` for all, `true` for none, or those up to
 * the one of this `order`.
 */
export type Before = boolean | number;

/** The order of the last stint written, of any voice. */
let written = 0;

/** The order of the last stint written so far, of any voice's. */
export function lastOrder(): number {
  return written;
}

/** Where a stint was written among all voices'. One kept without it stands in its own list, before any since. */
export function orderOf(stint: Stint): number {
  return stint.order ?? stint.n - Number.MAX_SAFE_INTEGER / 2;
}

/** Reserve the write orders in a restored list before any voice writes again. */
export function restoredOrders(stints: readonly Stint[] | null): void {
  if (stints === null) return;
  for (const stint of stints) written = Math.max(written, orderOf(stint));
}

/** The next order, past that of the last stint in a list, which another session's store can put ahead. */
function nextOrder(last: Stint | undefined): number {
  written = Math.max(written, last === undefined ? 0 : orderOf(last)) + 1;
  return written;
}

/** What a voice's controls say of its clock, with what one written before it was kept leaves out. */
export function standingOf(
  c: Clock & { rebuilds: number; clockRebuilds?: number } & Partial<Omit<Standing, 'rebuilds'>>,
): Standing {
  return {
    anchorNow: c.anchorNow,
    ...(c.clockSince !== undefined && { clockSince: c.clockSince }),
    ...(c.lastWay !== undefined && { lastWay: c.lastWay }),
    anchorElapsed: c.anchorElapsed,
    rate: c.rate,
    ramp: c.ramp,
    rebuilds: c.clockRebuilds ?? c.rebuilds,
    skipped: c.skipped ?? false,
    rateWritten: c.rateWritten ?? false,
    pendingSeek: c.pendingSeek ?? false,
    ...(c.openingElapsed === undefined ? {} : { openingElapsed: c.openingElapsed }),
    pendingKeep: c.pendingKeep ?? false,
  };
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
    openingElapsed: c.openingElapsed,
    pendingKeep: c.pendingKeep,
  };
}

/**
 * The stint in force at local time `t`, of those written by mix time `by`, less what `before` leaves out;
 * the oldest before them all.
 */
export function inForce(
  stints: readonly Stint[],
  t: number,
  by = Number.POSITIVE_INFINITY,
  before: Before = false,
): Stint {
  let i = writtenBy(stints, by, before) - 1;
  while (i > 0 && !(t >= (stints[i] as Stint).from)) i--;
  return stints[Math.max(0, i)] as Stint;
}

/** How many of a list were written by mix time `by`, or with `before` sooner. */
export function writtenBy(stints: readonly Stint[], by: number, before: Before = false): number {
  if (typeof before === 'number') {
    let i = writtenBy(stints, by);
    while (
      i > 0 &&
      (stints[i - 1] as Stint).since === by &&
      orderOf(stints[i - 1] as Stint) > before
    )
      i--;
    return i;
  }
  let lo = 0;
  let hi = stints.length;
  // Most ask about now.
  if (
    hi > 0 &&
    (before ? (stints[hi - 1] as Stint).since < by : (stints[hi - 1] as Stint).since <= by)
  )
    return hi;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    const { since } = stints[mid] as Stint;
    if (before ? since < by : since <= by) lo = mid + 1;
    else hi = mid;
  }
  return lo;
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

/** What a voice's controls say of the stint they ran on, besides its clock. */
export interface Ran {
  /** The local time it applies from where that is not where its clock began; null for -Infinity, which a store can lose. */
  readonly applies?: number | null;
  /** The mix time it was written, where the controls were made later. */
  readonly wrote?: number;
  readonly sought?: true;
  readonly held?: true;
  readonly again?: true;
}

/** What controls made at mix time `at` say of the stint a voice runs on. */
export function ranOn<I, O>(voice: Voice<I, O>, at: number): Ran | undefined {
  if (voice.stints === null) return undefined;
  const { from, since, sought, again, held } = voice.stints[running(voice, voice.stints)] as Stint;
  const moved = from !== clockBoundary(voice);
  const later = since !== at && Number.isFinite(since);
  if (!moved && !later && !sought && !held) return undefined;
  return {
    ...(moved && { applies: from === Number.NEGATIVE_INFINITY ? null : from }),
    ...(later && { wrote: since }),
    ...(sought && { sought }),
    ...(held && { held }),
    ...(again && { again }),
  };
}

/** Has controls say again what stint they ran on, once the one a voice runs on was moved under them. */
export function restate<I, O>(
  voice: Voice<I, O>,
  c: { at: number; stint?: number; ran?: Ran },
): void {
  if (c.stint !== voice.stint) return;
  const ran = ranOn(voice, c.at);
  if (ran !== undefined) c.ran = ran;
  else delete c.ran;
}

/**
 * A list as it stood by a voice's controls `c`, made at mix time `at` where that is kept, with the stint
 * they ran on in it.
 */
export function stintsBy(
  stints: Stint[],
  c: Clock & { given?: number; stint?: number; rebuilds: number; at?: number; ran?: Ran },
): Stint[] | null {
  const count = c.given ?? 0;
  const list = stintsAt(stints, count);
  if (list === null) return list;
  const n = c.stint ?? count - 1;
  let i = list.length - 1;
  while (i >= 0 && (list[i] as Stint).n > n) i--;
  const found = list[i];
  // Only a store's controls reach back past the stints kept whole, to where some are joined or gone.
  if (stintCount(list) === count && found?.n === n && found.from < Number.POSITIVE_INFINITY)
    return list;
  const { applies, wrote, sought = false, again, held } = c.ran ?? {};
  const from = applies === undefined ? clockBoundary(c) : (applies ?? Number.NEGATIVE_INFINITY);
  const since = wrote ?? c.at ?? from;
  const before = list.slice(0, found?.n === n ? i : i + 1);
  const soughtBy = before[before.length - 1]?.soughtBy ?? Number.NEGATIVE_INFINITY;
  const stint: Stint = {
    ...standingOf(c),
    from,
    since,
    n,
    sought,
    ...(again && { again }),
    ...(held && { held }),
    soughtBy: sought && !again ? since : soughtBy,
  };
  const out = [...before, found?.n === n && found.from < Number.POSITIVE_INFINITY ? found : stint];
  for (const s of list.slice(i + 1)) out.push(s);
  // Those written after it that were let go of still count, so none written from here on is taken for
  // one of them: one that never applies stands for them.
  if (stintCount(out) < count)
    out.push({
      ...(out[out.length - 1] as Stint),
      from: Number.POSITIVE_INFINITY,
      n: count - 1,
      sought: false,
    });
  return out;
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
 * Lets go of a voice's older stints once it has been given `before` and some more: see `trimmed`. None
 * goes that a seek back within history would bring back. The work comes once every `MOST / 2` stints,
 * not on each, and at a count its id sets, so voices written every frame together don't do it in one.
 */
function trim<I, O>(voice: Voice<I, O>, before: number): void {
  const stints = voice.stints as Stint[];
  const turn = (n: number) => Math.floor((n - (voice.id % (MOST / 2))) / (MOST / 2));
  const given = stintCount(stints);
  if (turn(given) === turn(before)) return;
  compactPause(voice, stints);
  let keep = given - MOST / 2;
  // Older ones its controls ran on, its owner having run back, are for `trimmed` to keep.
  const oldest = voice.log?.[0];
  if (oldest !== undefined) keep = Math.min(keep, (oldest.given ?? 0) - 1);
  let count = 0;
  while (count < stints.length && (stints[count] as Stint).n < keep) count++;
  if (count > 1) voice.stints = [...trimmed(voice, stints, count), ...stints.slice(count)];
}

/** Drop superseded rates at a single paused time once no retained control can name them. */
function compactPause<I, O>(voice: Voice<I, O>, stints: Stint[]): void {
  const last = stints[stints.length - 1] as Stint;
  if (stints[stints.length - 2]?.since !== last.since || !Number.isNaN(voice.dozedAt)) return;
  let first = stints.length - 1;
  while (first > 0 && stints[first - 1]?.since === last.since) first--;
  const named = new Set<number>([voice.stint]);
  const log = voice.log;
  if (log !== null) {
    for (let i = log.length - 1; i >= 0; i--) {
      const c = log[i] as (typeof log)[number];
      if (c.at < last.since) break;
      if (c.stint !== undefined) named.add(c.stint);
      if (c.given !== undefined) named.add(c.given - 1);
    }
  }
  let keep = first;
  for (let i = first; i < stints.length - 1; i++) {
    const s = stints[i] as Stint;
    const next = stints[i + 1] as Stint;
    // A write on another clock between these two can still date a read on the earlier one.
    if (
      !named.has(s.n) &&
      !s.sought &&
      !next.sought &&
      s.from === next.from &&
      clockBoundary(s) === clockBoundary(next) &&
      orderOf(next) === orderOf(s) + 1
    )
      continue;
    stints[keep++] = s;
  }
  stints[keep] = last;
  stints.length = keep + 1;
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
  keepReach = false,
): void {
  const before = stintCount(voice.stints);
  add(voice, was, from, now, sought, keepReach);
  trim(voice, before);
}

function add<I, O>(
  voice: Voice<I, O>,
  was: Standing,
  from: number,
  now: number,
  sought: boolean,
  keepReach: boolean,
): void {
  if (voice.stints === null) {
    const first = Number.NEGATIVE_INFINITY;
    voice.stints = [{ ...was, from: first, since: first, n: 0, sought: false, soughtBy: first }];
    voice.stint = 0;
  } else leaving(voice, was);
  const stints = voice.stints as Stint[];
  const n = stintCount(stints);
  // Before the mix first plays there is no mix time to give.
  const last = stints[stints.length - 1] as Stint;
  const since = now > last.since ? now : last.since;
  // Written where the clock it left began, under an owner, it takes that one's place before there too.
  const left = stints[running(voice, stints)] as Stint;
  const replaces = voice.owner !== null && clockBoundary(was) === from && (keepReach || !left.held);
  const held =
    voice.owner !== null &&
    ((from === Number.NEGATIVE_INFINITY && !keepReach) || (keepReach && left.held));
  const jumps = replaces && left.sought && !sought;
  const stint: Stint = {
    ...standing(voice),
    from: replaces ? left.from : from,
    since,
    n,
    order: nextOrder(last),
    sought: sought || jumps,
    ...(held && { held: true as const }),
    ...(jumps && { again: true }),
    soughtBy: sought ? since : last.soughtBy,
  };
  stints.push(stint);
  voice.stint = n;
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
  const before = stintCount(stints);
  if (stints !== null && voice.owner !== null) {
    const on = running(voice, stints);
    for (let i = stints.length - 1; i > on; i = nextBelow(stints, i))
      if ((stints[i] as Stint).from > from) ahead.push(stints[i] as Stint);
  }
  add(voice, was, from, now, false, true);
  const list = voice.stints as Stint[];
  const { since, soughtBy } = list[list.length - 1] as Stint;
  for (let i = ahead.length - 1; i >= 0; i--)
    list.push({
      ...(ahead[i] as Stint),
      since,
      n: stintCount(list),
      order: nextOrder(list[list.length - 1]),
      again: true,
      soughtBy,
    });
  trim(voice, before);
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
  voice.openingElapsed = s.openingElapsed ?? voice.openingFor(s);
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

/**
 * Lets go of the changes a voice would take again further on, its clock running on as it is; with
 * `from` at -Infinity, of those it would go back to as well.
 */
export function keepOn<I, O>(voice: Voice<I, O>, from: number, now: number): void {
  const stints = voice.stints;
  if (stints === null) return;
  const back = from === Number.NEGATIVE_INFINITY;
  if (changeAhead(voice) < 0 && !(back && changeBehind(voice) >= 0)) return;
  const { from: on } = stints[running(voice, stints)] as Stint;
  entered(voice, standing(voice), back ? from : on, now, false, !back);
}

/**
 * Counts the stints a voice was given in a sleep from mix time `now`, its local time `at`, where they
 * were anchored at `was`. Gives the mix time they were written; NaN where it has no list.
 */
export function wokeStints<I, O>(voice: Voice<I, O>, was: number, at: number, now: number): number {
  const stints = voice.stints;
  if (stints === null) return Number.NaN;
  const { since } = stints[stints.length - 1] as Stint;
  // Those the sleep wrote, at the mix time it stood still at; one written then before it began stays.
  for (let i = stints.length - 1; i > 0; i--) {
    const s = stints[i] as Stint;
    if (s.since !== since || s.n < voice.dozedStints) break;
    stints[i] = {
      ...s,
      from: s.from === was ? at : s.from,
      since: now,
      soughtBy: s.soughtBy === since ? now : s.soughtBy,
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
  const { since } = stints[stints.length - 1] as Stint;
  // A projection's copy can still hold the live voice's list.
  let own: Stint[] | null = null;
  for (let i = stints.length - 1; i > 0; i--) {
    const { since: woke, asleep, n } = stints[i] as Stint;
    if (n < voice.dozedStints || woke !== since || asleep === undefined) break;
    own ??= stints.slice();
    own[i] = asleep;
  }
  if (own !== null) voice.stints = own;
}

/** Takes a voice's stints away, its clock having been set outright. */
export function unlisted<I, O>(voice: Voice<I, O>): void {
  voice.returnFrom = Infinity;
  voice.stints = null;
  voice.stint = 0;
}
