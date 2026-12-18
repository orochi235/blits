import { ownTimeFor } from '../../values/motion/easing/remap.js';
import type { Voice } from '../voice/voice.js';
import {
  backWith,
  type Clock,
  clockBoundary,
  crossingWith,
  elapsedWith,
  rateWith,
  timeWith,
} from './clock.js';
import { elapsedAt, fresh, type Past } from './origin.js';
import { turnedBack } from './owner.js';

/**
 * When a voice's clock reads a time: the only module that turns a clock or a remap around, but for
 * the transport's own clocks of host time. Each query below differs in which of several answers it
 * wants, and in which clocks it may look at.
 */

/** The mix time an owner's clock reads `t`, by its controls now; Infinity where it never will. */
export function mixTime<I, O>(owner: Voice<I, O>, t: number, marked = false): number {
  // A time a clock below never reaches stays out of reach, however this clock runs.
  if (t === Number.POSITIVE_INFINITY) return t;
  const own = ownTimeFor(owner, t, marked ? owner.backs !== turnedBack(owner) : owner.backs);
  let up = owner.backs ? backWith(owner, own) : timeWith(owner, own);
  if (owner.turns && (marked || owner.remap !== null)) {
    const forward = crossingWith(owner, own, 1);
    const back = crossingWith(owner, ownTimeFor(owner, t, true), -1);
    const first = Math.min(forward, back);
    if (Number.isFinite(first)) up = first;
  }
  return owner.owner === null ? up : mixTime(owner.owner, up, marked);
}

/**
 * The mix time a voice's clock reads `elapsed`, by its controls now, through every owner above it;
 * Infinity where it never will. `back` reads its own clock as one running back.
 */
export function nextReach<I, O>(voice: Voice<I, O>, elapsed: number, back = false): number {
  const t = back ? backWith(voice, elapsed) : timeWith(voice, elapsed);
  return voice.owner === null ? t : mixTime(voice.owner, t);
}

/** The local time `clock` runs through `elapsed` in `direction`, once it was anchored; Infinity where it won't. */
export function runsThrough(clock: Clock, elapsed: number, direction: number): number {
  return crossingWith(clock, elapsed, direction);
}

/** How long after `now` `clock` runs up to `top` or down to `bottom`, whichever is sooner. */
export function untilEither(clock: Clock, top: number, bottom: number, now: number): number {
  const up = crossingWith(clock, top, 1);
  const down = crossingWith(clock, bottom, -1);
  return Math.min(up >= now ? up - now : Infinity, down >= now ? down - now : Infinity);
}

/** How long after its start a voice still waiting reads `elapsed`, in its local time. */
export function untilFromStart<I, O>(voice: Voice<I, O>, elapsed: number): number {
  const { anchorElapsed, rate, ramp } = voice;
  return timeWith({ anchorNow: 0, anchorElapsed, rate, ramp }, elapsed);
}

/** What an owner's own clock reads where its children's reads `t`, the way it runs now. */
export function ownerReads<I, O>(owner: Voice<I, O>, t: number): number {
  return ownTimeFor(owner, t, owner.backs);
}

/** Which clocks a search for a crossing looks at. */
type Scope =
  /** Those since the last seek that rebuilt state, for the first crossing; the rest are for the last. */
  | 'first'
  /** Those a voice stands on, at each time of its owner's, since that seek. */
  | 'standing'
  /** For an owned voice, those it stands on whatever seeks came between; else as `standing`. */
  | 'ran';

/**
 * The first or last mix time a voice's clock runs through `elapsed` in `direction` of mix time,
 * through its owners' clocks, or `best` where none beats it; the last is by `now`. A seek
 * past `elapsed` is no crossing.
 */
function crossed<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  direction: number,
  scope: Scope,
  best: number,
  now: number,
): number {
  const past = voice.clocks;
  let got = best;
  if (scope === 'first') {
    const from =
      past === null ? 0 : Math.max(fresh(voice), backFrom(voice, past, elapsed, Infinity));
    if (from === 0)
      for (const p of voice.originPrefix ?? []) {
        if (p.rebuilds !== voice.rebuilds || (p.cut !== undefined && elapsed > p.cut)) continue;
        got = crossedOn(voice, p, p.until, elapsed, direction, scope, got, now);
      }
    for (let i = from; i <= (past?.length ?? 0); i++) {
      const p = past?.[i];
      got = crossedOn(voice, p ?? voice, p?.until ?? Infinity, elapsed, direction, scope, got, now);
    }
    return got;
  }
  const ran = scope === 'ran';
  if (voice.owner !== null && (ran || voice.earlier !== null || voice.later !== null)) {
    // Owned clocks change at a local anchor and are restored when the owner crosses it again.
    // A displaced clock still describes that portion of the owner's walk, unless a seek rebuilt
    // the voice's records since it ran on it: they start afresh, and crossed nothing on it.
    let until = Infinity;
    for (let later = voice.later; later !== null; later = later.prev) {
      const to = later.prev === null ? Infinity : clockBoundary(later.prev);
      if (ran) got = crossedOn(voice, later, to, elapsed, direction, scope, got, now);
      if (later === voice.later) until = clockBoundary(later);
    }
    got = crossedOn(voice, voice, until, elapsed, direction, scope, got, now);
    until = clockBoundary(voice);
    for (let earlier = voice.earlier; earlier !== null; earlier = earlier.prev) {
      if (ran || earlier.rebuilds === undefined || earlier.rebuilds === voice.rebuilds)
        got = crossedOn(voice, earlier, until, elapsed, direction, scope, got, now);
      until = clockBoundary(earlier);
    }
    return got;
  }
  const from = past === null ? 0 : fresh(voice);
  for (let i = past?.length ?? 0; i >= from; i--) {
    const p = past?.[i];
    got = crossedOn(voice, p ?? voice, p?.until ?? Infinity, elapsed, direction, scope, got, now);
    if (voice.owner === null && got > best) return got;
  }
  const old = (from === 0 && voice.originPrefix) || [];
  for (let i = old.length - 1; i >= 0; i--) {
    const p = old[i] as Past;
    if (p.rebuilds === voice.rebuilds)
      got = crossedOn(voice, p, p.until, elapsed, direction, scope, got, now);
    if (voice.owner === null && got > best) break;
  }
  return got;
}

/** `crossed` on one clock of the voice's, until its local time `until`, either way an owner can turn it. */
function crossedOn<I, O>(
  voice: Voice<I, O>,
  clock: Clock,
  until: number,
  elapsed: number,
  direction: number,
  scope: Scope,
  best: number,
  now: number,
): number {
  const owner = voice.owner;
  let got = best;
  for (let way = direction, turn = 0; turn < (owner === null ? 1 : 2); way = -way, turn++) {
    let at = crossingWith(clock, elapsed, way);
    if (at === Infinity && scope !== 'first' && clock === voice && owner !== null)
      if (way < 0 && voice.backs) at = backWith(clock, elapsed);
    if (!Number.isFinite(at) || at > until) continue;
    if (owner !== null) {
      const up = direction * way;
      got = crossed(owner, ownTimeFor(owner, at, up < 0), up, scope, got, now);
    } else if (scope === 'first') got = Math.min(got, at);
    else if (at <= now) got = Math.max(got, at);
  }
  return got;
}

/**
 * The last mix time after `after` and by `now` a voice's clock ran through `elapsed` in `direction` of
 * mix time; `after` where it has not. With `ran`, seeks that rebuilt an owned voice's state don't
 * hide the clocks before them; they always do for a voice with no owner.
 */
export function crossing<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  after: number,
  now: number,
  direction: number,
  ran = false,
): number {
  return crossed(voice, elapsed, direction, ran ? 'ran' : 'standing', after, now);
}

/**
 * The mix time a voice's clock last ran back to `elapsed` by `now`, on the clock it runs on or one it
 * left since it was sought; NaN where it has not. An owned voice's is looked for after `from`, and is
 * NaN too where its clock is not past `elapsed` there and back to it by `now`.
 */
export function lastRunBack<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  from: number,
  now: number,
): number {
  if (voice.owner !== null) return ownedRunBack(voice, elapsed, from, now);
  const past = voice.clocks;
  let clock: Clock = voice;
  let until = now;
  for (let i = past?.length ?? 0; ; ) {
    const at = crossingWith(clock, elapsed, -1);
    if (Number.isFinite(at) && at <= until) return at;
    const p = past?.[--i];
    if (p === undefined || p.sought) return Number.NaN;
    clock = p;
    until = p.until;
  }
}

/** Finds the mix-time crossing on a clock that ran through an owner's clock. */
function ownedRunBack<I, O>(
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
      const first = crossed(voice, elapsed, 1, 'first', Infinity, Infinity);
      if (Number.isFinite(first)) return first;
    }
  }
  return origin(voice, elapsed, rebuilt, true);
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
function localOrigin<I, O>(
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

/** The mix time the children of `owner` first read `t`, or will by its controls now. */
export function firstUnder<I, O>(owner: Voice<I, O>, t: number): number {
  return origin(owner, ownTimeFor(owner, t), false, false);
}

interface KeptEnd {
  local: number;
  at?: number;
  until?: number;
}

function keptLocalEnd<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  direction: number,
): KeptEnd | undefined {
  const past = voice.clocks;
  if (past === null || (voice.anchorElapsed - elapsed) * direction < 0) return undefined;
  let at = voice.anchorNow;
  for (let i = past.length - 1; i >= 0; i--) {
    const p = past[i];
    if (p === undefined || p.until !== at) return undefined;
    if (p.rebuilds !== voice.rebuilds) return enteredPast(past[i + 1], elapsed, direction);
    const end = endOn(p, elapsed, at, direction, (p.n ?? i) === 0);
    if (end !== null) return end;
    at = p.anchorNow;
  }
  // Of the clocks let go of, the last one short of each end it freezes at is kept.
  const old = voice.originPrefix;
  if (direction < 0) return undefined;
  if (old === null) return enteredPast(past[0], elapsed, direction);
  for (let i = old.length - 1; i >= 0; i--) {
    const p = old[i] as Past;
    if (p.rebuilds !== voice.rebuilds) return undefined;
    const end = endOn(p, elapsed, at, direction, p.n === 0);
    if (end !== null) return end;
    at = p.anchorNow;
  }
  return undefined;
}

/**
 * The stretch of `owner`'s own clock that dates `child` reading from `from` to `to`, its start
 * included; null where it has read neither.
 */
export function ownerZone<I, O>(
  owner: Voice<I, O>,
  child: Voice<I, O>,
  from: number,
  to: number,
): [from: number, to: number] | null {
  const a = localOrigin(child, from, true);
  if (a === Infinity) return null;
  const b = localOrigin(child, to, true);
  // A child standing still short of it dates nothing more until its clock moves.
  const until = b === Infinity ? child.anchorNow : b;
  return [
    ownTimeFor(owner, Math.min(a, child.start)),
    ownTimeFor(owner, Math.max(a, until, child.start)),
  ];
}

/**
 * Where a clock a seek entered already past `elapsed`, rebuilding the records, would have read it:
 * they were stepped there whole, whatever clocks the voice has run on past it since.
 */
function enteredPast(p: Past | undefined, elapsed: number, direction: number): KeptEnd | undefined {
  if (p === undefined || direction < 0) return undefined;
  const at = timeWith(p, elapsed);
  return at <= p.until ? { local: at, until: p.soughtAt } : undefined;
}

/** Where `p` got to `elapsed`, the clocks after it, from `at` on, being past it; null where `p` is too. */
function endOn(
  p: Past,
  elapsed: number,
  at: number,
  direction: number,
  oldest: boolean,
): KeptEnd | null | undefined {
  const last = elapsedWith(p, p.until);
  if ((last - elapsed) * direction < 0) return p.sought ? { local: at, at: p.soughtAt } : undefined;
  const hit = crossingWith(p, elapsed, direction);
  if (hit <= p.until) return { local: hit, until: p.soughtAt };
  if (p.anchorElapsed === elapsed && last === elapsed && rateWith(p, p.anchorNow) === 0)
    return { local: oldest ? p.anchorNow : p.until, until: p.soughtAt };
  return null;
}

/**
 * The mix time a voice reached its frozen edge through a keep-state seek or a previous clock
 * segment. A seek crossing the edge lands there at the write, even when no clock read it exactly.
 */
export function keptEnd<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  now: number,
  direction = 1,
): number {
  const end = keptLocalEnd(voice, elapsed, direction);
  if (end?.at !== undefined) return end.at;
  const owner = voice.owner;
  if (owner === null) return end?.local ?? Number.NaN;
  const forward = end?.local ?? crossingWith(voice, elapsed, direction);
  const backward = end === undefined ? crossingWith(voice, elapsed, -direction) : Infinity;
  const up = backward < forward ? -1 : 1;
  const local = Math.min(forward, backward);
  const own = ownTimeFor(owner, Number.isFinite(local) ? local : timeWith(voice, elapsed), up < 0);
  const kept = keptEnd(owner, own, now, up);
  if (!Number.isNaN(kept) || end === undefined) return kept;
  const bound = end.until ?? now;
  const first = crossing(owner, own, -Infinity, bound, up);
  const latest = crossing(owner, own, first, bound, -up);
  return Number.isFinite(latest) ? latest : originOf(owner, own, true);
}

/** The latest forward crossing of an owned voice's end after a prior subject step. */
export function endOrigin<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  now: number,
  stepped: number,
): number {
  const first = originOf(voice, elapsed, true);
  if (!(stepped < now) || (first > stepped && first <= now)) return first;
  const recent = crossing(voice, elapsed, stepped, now, 1);
  return recent > stepped ? recent : first;
}

/** The mix time a subject `end` into a voice got past its last pass, where it steps to frozen after. */
export function endReached<I, O>(
  voice: Voice<I, O>,
  end: number,
  now: number,
  stepped: number,
): number {
  // On a clock from before the seek that rebuilt its records, an end it kept is one the records
  // the seek replaced reached, not these.
  const kept = voice.clockRebuilds === voice.rebuilds ? keptEnd(voice, end, now) : Number.NaN;
  if (voice.owner === null) return Number.isNaN(kept) ? nextReach(voice, end) : kept;
  return kept > stepped && kept <= now ? kept : endOrigin(voice, end, now, stepped);
}
