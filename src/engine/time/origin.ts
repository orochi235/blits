import { childTimeFor, ownTimeFor } from '../../values/motion/easing/remap.js';
import type { Earlier, Voice } from '../voice/voice.js';
import {
  backWith,
  type Clock,
  clockBoundary,
  crossingWith,
  elapsedWith,
  timeWith,
} from './clock.js';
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

/**
 * The mix time the latest clock a voice left since its last seek ran back to `elapsed` on, before
 * it was left; NaN where none did.
 */
export function pastRunBack<I, O>(voice: Voice<I, O>, elapsed: number): number {
  const past = voice.clocks;
  if (past === null) return Number.NaN;
  for (let i = past.length - 1; i >= 0; i--) {
    const p = past[i] as Past;
    if (p.sought) break;
    const t = ranBackOn(p, elapsed, p.until);
    if (!Number.isNaN(t)) return t;
  }
  return Number.NaN;
}

/** Whether the clock has a backward leg before it turns or ends. */
function canRunBack(clock: Clock): boolean {
  return clock.rate < 0 || (clock.ramp?.from ?? 0) < 0 || (clock.ramp?.to ?? 0) < 0;
}

/** A backward crossing on this clock, up to the time it was last read. */
export function ranBackOn(clock: Clock, elapsed: number, until: number): number {
  const t = crossingWith(clock, elapsed, -1);
  return Number.isFinite(t) && t <= until ? t : Number.NaN;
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
function fresh<I, O>(voice: Voice<I, O>): number {
  const past = voice.clocks;
  if (past === null) return 0;
  let i = 0;
  while (i < past.length && (past[i] as Past).rebuilds !== voice.rebuilds) i++;
  return i;
}

/**
 * Where a walk for a stateful record at `elapsed` starts after a seek back before it: the clock that
 * seek entered, since a subject sent back before its start starts afresh. Seeks made at mix time
 * `before` or later are passed over, for an origin on a clock the voice below had left by then.
 */
function backFrom<I, O>(
  voice: Voice<I, O>,
  past: readonly Past[],
  elapsed: number,
  before: number,
): number {
  for (let i = past.length - 1; i >= 0; i--) {
    const p = past[i] as Past;
    const to =
      p.landed ?? (p.sought ? (past[i + 1]?.anchorElapsed ?? voice.anchorElapsed) : Infinity);
    if (to < elapsed && !((p.leftAt ?? p.soughtAt ?? -Infinity) >= before)) return i + 1;
  }
  return 0;
}

/**
 * Where a walk starts for an origin on a clock the voice below took at a seek of an owner at mix time
 * `after`: the clock that seek entered, or the one it put this voice back on.
 */
function enteredAt(past: readonly Past[], after: number): number {
  if (after === -Infinity) return 0;
  for (let i = past.length - 1; i >= 0; i--) {
    const p = past[i] as Past;
    const at = p.leftAt ?? p.soughtAt;
    if (at !== undefined && at <= after) return i + 1;
  }
  return 0;
}

/**
 * The mix times a voice ran on the clock `found`, or its own for null, between seeks of its owners
 * that kept state and put it on another, within `span`: an origin on it is on its owners' clocks then.
 */
function ranOn<I, O>(voice: Voice<I, O>, found: Past | null, span: Span): Span {
  if (voice.clocks === null) return span;
  let { after, before } = span;
  let met = false;
  for (const list of [voice.originPrefix, voice.clocks])
    for (const p of list ?? []) {
      if (p === found) met = true;
      if (p.leftAt === undefined) continue;
      if (met)
        return after === span.after && p.leftAt >= before
          ? span
          : { after, before: Math.min(before, p.leftAt) };
      if (p.leftAt > after) after = p.leftAt;
    }
  return after === span.after ? span : { after, before };
}

interface Span {
  readonly after: number;
  readonly before: number;
}
const ALWAYS: Span = { after: -Infinity, before: Infinity };

/** The past clock the last `localOrigin` found its answer on, or null for the voice's own. */
let found: Past | null = null;

/**
 * The mix time a voice's clock first read `elapsed`, or will by its controls now, through its owners'
 * clocks. A clock entered already past it, by a seek, answers where that clock would have read it.
 * `rebuilt` starts from the last seek that rebuilt state, as a stateful record does.
 */
export function originOf<I, O>(voice: Voice<I, O>, elapsed: number, rebuilt: boolean): number {
  if (rebuilt && voice.owner !== null && !voice.beginless) {
    // Two reversing clocks can still carry a child forward on the mix clock.
    let backwards = 0;
    for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner) {
      if (v.rate < 0) backwards++;
    }
    if (backwards >= 2 && backwards % 2 === 0) {
      const first = forwardOrigin(voice, elapsed, 1);
      if (Number.isFinite(first)) return first;
    }
  }
  return origin(voice, elapsed, rebuilt, true);
}

function forwardOrigin<I, O>(voice: Voice<I, O>, elapsed: number, direction: number): number {
  const past = voice.clocks;
  const from = past === null ? 0 : Math.max(fresh(voice), backFrom(voice, past, elapsed, Infinity));
  const owner = voice.owner;
  let first = Infinity;
  if (from === 0)
    for (const p of voice.originPrefix ?? []) {
      if (p.rebuilds !== voice.rebuilds || (p.cut !== undefined && elapsed > p.cut)) continue;
      on(p, p.until);
    }
  for (let i = from; i <= (past?.length ?? 0); i++) {
    const p = past?.[i];
    on(p ?? voice, p?.until ?? Infinity);
  }
  function on(clock: Clock, until: number): void {
    for (const way of [direction, -direction]) {
      if (owner === null && way !== direction) continue;
      const at = crossingWith(clock, elapsed, way);
      if (at === Infinity || at > until) continue;
      const up = direction * way;
      const time = owner === null ? at : forwardOrigin(owner, ownTimeFor(owner, at, up < 0), up);
      if (time < first) first = time;
    }
  }
  return first;
}

function origin<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  rebuilt: boolean,
  subject: boolean,
  span = ALWAYS,
): number {
  // A voice with no first pass shows every subject from its start, whatever its stagger.
  const unread = subject && voice.beginless;
  const t = unread ? voice.start : localOrigin(voice, elapsed, rebuilt, span);
  const owner = voice.owner;
  if (owner === null) return t;
  const ran = rebuilt && !unread ? ranOn(voice, found, span) : span;
  return origin(owner, ownTimeFor(owner, t), rebuilt, false, ran);
}

/** `origin` in the voice's local time, which its owner's clock gives. */
export function localOrigin<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  rebuilt: boolean,
  span = ALWAYS,
): number {
  const past = voice.clocks;
  found = null;
  let t = Number.NaN;
  if (past !== null) {
    const afterSeek = rebuilt
      ? Math.max(backFrom(voice, past, elapsed, span.before), enteredAt(past, span.after))
      : 0;
    const prefix = voice.originPrefix;
    if (afterSeek === 0 && prefix != null)
      t = readingIn(prefix, 0, elapsed, rebuilt ? voice.rebuilds : undefined);
    if (Number.isNaN(t))
      t = readingIn(past, afterSeek, elapsed, rebuilt ? voice.rebuilds : undefined);
  }
  // Infinity where its clock will never read it: the subject waits for a clock that will.
  return Number.isNaN(t) ? timeWith(voice, elapsed) : t;
}

function readingIn(
  clocks: readonly Past[],
  from: number,
  elapsed: number,
  rebuilds: number | undefined,
): number {
  for (let i = from; i < clocks.length; i++) {
    const p = clocks[i] as Past;
    if (
      rebuilds !== undefined &&
      (p.rebuilds !== rebuilds || (p.cut !== undefined && elapsed > p.cut))
    )
      continue;
    const at = timeWith(p, elapsed);
    // Before its anchor where the clock was entered already past `elapsed`: by a seek, or by a rate
    // change after clocks this walk skipped, let go of, or saw an owner run back over.
    if (at <= p.until) {
      found = p;
      return at;
    }
  }
  return Number.NaN;
}

export function crossing<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  after: number,
  now: number,
  direction: number,
  historical = false,
): number {
  const past = voice.clocks;
  const from = past === null ? 0 : fresh(voice);
  let latest = after;
  function on(clock: Clock, until: number): void {
    for (const way of [direction, -direction]) {
      if (voice.owner === null && way !== direction) continue;
      let at = crossingWith(clock, elapsed, way);
      if (at === Infinity && clock === voice && voice.owner !== null && way < 0 && voice.backs)
        at = backWith(clock, elapsed);
      if (!Number.isFinite(at) || at > until) continue;
      if (voice.owner === null) {
        if (at <= now) latest = Math.max(latest, at);
      } else {
        const up = direction * way;
        latest = crossing(
          voice.owner,
          ownTimeFor(voice.owner, at, up < 0),
          latest,
          now,
          up,
          historical,
        );
      }
    }
  }
  if (voice.owner !== null && (historical || voice.earlier !== null || voice.later !== null)) {
    // Owned clocks change at a local anchor and are restored when the owner crosses it again.
    // A displaced clock still describes that portion of the owner's walk, unless a seek rebuilt
    // the voice's records since it ran on it: they start afresh, and crossed nothing on it.
    const ran = (clock: Earlier): boolean =>
      historical || clock.rebuilds === undefined || clock.rebuilds === voice.rebuilds;
    let until = Infinity;
    for (let later = voice.later; later !== null; later = later.prev) {
      if (historical) on(later, later.prev === null ? Infinity : clockBoundary(later.prev));
      if (later === voice.later) until = clockBoundary(later);
    }
    on(voice, until);
    until = clockBoundary(voice);
    for (let earlier = voice.earlier; earlier !== null; earlier = earlier.prev) {
      if (ran(earlier)) on(earlier, until);
      until = clockBoundary(earlier);
    }
  } else {
    for (let i = past?.length ?? 0; i >= from; i--) {
      const clock = past?.[i];
      on(clock ?? voice, clock?.until ?? Infinity);
      if (voice.owner === null && latest > after) return latest;
    }
    const old = (from === 0 && voice.originPrefix) || [];
    for (let i = old.length - 1; i >= 0; i--) {
      const clock = old[i] as Past;
      if (clock.rebuilds === voice.rebuilds) on(clock, clock.until);
      if (voice.owner === null && latest > after) break;
    }
  }
  return latest;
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

/** Finds the mix-time crossing on a clock that ran through an owner's clock. */
export function ownedRunBack<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  from: number,
  now: number,
): number {
  if (!(from < now && elapsedAt(voice, from) >= elapsed && elapsedAt(voice, now) <= elapsed))
    return Number.NaN;
  const recent = crossing(voice, elapsed, from, now, -1, true);
  if (recent > from) return recent;
  // A seek or a step in a remap can cross without ever reading exactly this elapsed time.
  let lo = from;
  let hi = now;
  for (;;) {
    const mid = lo + (hi - lo) / 2;
    if (!(mid > lo && mid < hi)) return hi;
    if (elapsedAt(voice, mid) >= elapsed) lo = mid;
    else hi = mid;
  }
}

interface Start {
  local: number;
  at: number;
  rebuilds: number[];
}

const started = new WeakMap<object, Start>();

/** A mix seek puts the voice back on a different set of clocks. */
export function forgetStart(voice: object): void {
  started.delete(voice);
}

export function copyStart(from: object, to: object): void {
  const start = started.get(from);
  if (start !== undefined) started.set(to, start);
}

/** The mix time a voice started, or will by its owners' controls now: where its clock read 0. */
export function startedAt<I, O>(voice: Voice<I, O>, now: number): number {
  const owner = voice.owner;
  if (owner === null) return voice.start;
  const had = started.get(voice);
  if (had?.local === voice.start && had.at <= now) {
    let o: Voice<I, O> | null = owner;
    let i = 0;
    while (o !== null && o.rebuilds === had.rebuilds[i]) {
      o = o.owner;
      i++;
    }
    if (o === null && i === had.rebuilds.length) return had.at;
  }
  const t = origin(owner, ownTimeFor(owner, voice.start), false, false);
  // An owner standing still reads the child's start at every mix time since it stopped; the child
  // started no earlier than its cue, so its fade in counts from there.
  const at = Math.max(
    voice.startFloor,
    t < voice.cuedAt && (voice.cueOwnerTime ?? ownerReadingAt(owner, voice.cuedAt)) === voice.start
      ? voice.cuedAt
      : t,
  );
  if (Number.isFinite(at) && at <= now) {
    const rebuilds: number[] = [];
    for (let o: Voice<I, O> | null = owner; o !== null; o = o.owner) rebuilds.push(o.rebuilds);
    started.set(voice, { local: voice.start, at, rebuilds });
  }
  return at;
}
