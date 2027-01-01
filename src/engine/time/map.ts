import {
  childSpeed,
  childStands,
  childTimeFor,
  ownTimeFor,
} from '../../values/motion/easing/remap.js';
import type { Voice } from '../voice/voice.js';
import {
  backsWith,
  backWith,
  type Clock,
  crossingWith,
  elapsedWith,
  rampTurn,
  rateWith,
  timeWith,
  turnsAround,
} from './clock.js';
import { clockAt, elapsedAt, ownerReadingAt } from './origin.js';
import { turnedBack } from './owner.js';
import {
  type Before,
  inForce,
  nextBelow,
  orderOf,
  type Stint,
  shifts,
  soughtThen,
  writtenBy,
} from './stints.js';

/**
 * When a clock reads a time, a voice's or a transport's own: the only module that turns a clock or a
 * remap around. Each query below differs in which of several answers it wants, and in which clocks it
 * may look at.
 */

/**
 * The mix time an owner's clock reads `t`, by its controls now; Infinity where it never will. A time
 * already passed is dated as the clock ran up to its anchor, but `marked` meets a ramp's turn as
 * `nextReach` does.
 */
export function mixTime<I, O>(owner: Voice<I, O>, t: number, marked = false): number {
  return through(owner, t, marked, false);
}

/** A child’s start projected through its owner clocks and their absolute opening floors. */
export function mixStart<I, O>(
  owner: Voice<I, O>,
  t: number,
  marked: boolean,
  floor: number,
): number {
  return through(owner, t, marked, false, floor);
}

/**
 * The mix time a voice's clock reads `elapsed`, by its controls now, through every owner above it;
 * Infinity where it never will. `back` reads its own clock as one running back.
 */
export function nextReach<I, O>(voice: Voice<I, O>, elapsed: number, back = false): number {
  const ramp = rampForProjection(voice);
  if (voice.owner !== null && ramp.ramp !== null && turnsAround(ramp.ramp)) {
    const at = mappedTurn(ramp, voice.stopsAt, voice.owner, elapsed, elapsed);
    if (Number.isFinite(at)) return at;
  }
  const t = readsAt(voice, elapsed, back, elapsed, true);
  if (t > voice.stopsAt) return Number.POSITIVE_INFINITY;
  return voice.owner === null ? t : through(voice.owner, t, false, true);
}

/** The mix time an edge is reached on the opening leg of a ramp that reverses. */
export function firstLegReach<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  back: boolean,
  reachable = false,
): number {
  const at = crossingWith(voice, elapsed, back ? -1 : 1);
  if (!Number.isFinite(at) || at > voice.stopsAt) return Number.POSITIVE_INFINITY;
  if (voice.owner === null) return at;
  return reachable ? reachableThrough(voice.owner, at) : through(voice.owner, at, false, true);
}

/** `mixTime`, or with `next`, when each owner next reads what the one below it is to. */
function through<I, O>(
  owner: Voice<I, O>,
  t: number,
  marked: boolean,
  next: boolean,
  floor?: number,
): number {
  // A time a clock below never reaches stays out of reach, however this clock runs.
  if (t === Number.POSITIVE_INFINITY) return t;
  // Where its remap holds `t`, the edge its clock meets first in mix time, which the owners above it
  // turn too: `own` as it runs, or forward on a ramp that turns it, and `turned` on that ramp's way back.
  const flipped = owner.remap !== null && turnedBack(owner);
  const own = ownTimeFor(owner, t, owner.backs !== flipped);
  const turned = ownTimeFor(owner, t, !flipped);
  const above = owner.owner;
  if (floor !== undefined) floor = Math.max(floor, owner.startFloor);
  const ramp = rampForProjection(owner);
  if (
    above !== null &&
    ramp.ramp !== null &&
    turnsAround(ramp.ramp) &&
    (next || marked || owner.remap !== null)
  ) {
    const opening = ramp === owner ? own : ownTimeFor(owner, t, backsWith(ramp) !== flipped);
    const at = mappedTurn(ramp, owner.stopsAt, above, opening, turned, floor);
    if (Number.isFinite(at)) return at;
  }
  const up = next
    ? readsAt(owner, own, owner.backs, turned, true)
    : owner.turns && (marked || owner.remap !== null)
      ? turnAt(owner, own, turned)
      : owner.backs
        ? backWith(owner, own)
        : timeWith(owner, own);
  return above === null
    ? Math.max(floor ?? -Infinity, up)
    : through(above, up, marked, next, floor);
}

/** A split ramp can reach its opening leg again only through an owner that can run back. */
function rampForProjection<I, O>(voice: Voice<I, O>): Clock {
  const opening = voice.ramp?.opening;
  if (opening !== undefined) {
    for (let owner = voice.owner; owner !== null; owner = owner.owner)
      if (owner.backs || owner.turns) return opening;
  }
  return voice;
}

/** Map both reachable crossings before comparing them. */
function mappedTurn<I, O>(
  clock: Clock,
  stopsAt: number,
  above: Voice<I, O>,
  own: number,
  turned: number,
  floor?: number,
): number {
  const first = crossingWith(clock, own, 1);
  const second = crossingWith(clock, turned, -1);
  return Math.min(
    first <= stopsAt ? reachableThrough(above, first, floor) : Infinity,
    second <= stopsAt ? reachableThrough(above, second, floor) : Infinity,
  );
}

/** A crossing that every clock above reaches after its own anchor. */
function reachableThrough<I, O>(owner: Voice<I, O>, t: number, floor?: number): number {
  if (t === Infinity) return t;
  const above = owner.owner;
  if (floor !== undefined) floor = Math.max(floor, owner.startFloor);
  const flipped = owner.remap !== null && turnedBack(owner);
  const clock = rampForProjection(owner);
  const own = ownTimeFor(owner, t, (clock === owner ? owner.backs : backsWith(clock)) !== flipped);
  if (clock.ramp !== null && turnsAround(clock.ramp)) {
    const turned = ownTimeFor(owner, t, !flipped);
    if (above !== null) return mappedTurn(clock, owner.stopsAt, above, own, turned, floor);
    const at = Math.min(crossingWith(clock, own, 1), crossingWith(clock, turned, -1));
    return at <= owner.stopsAt ? Math.max(at, floor ?? -Infinity) : Infinity;
  }
  const at = crossingWith(owner, own, owner.backs ? -1 : 1);
  if (at > owner.stopsAt) return Infinity;
  return above === null ? Math.max(at, floor ?? -Infinity) : reachableThrough(above, at, floor);
}

/**
 * When `clock` next reads `elapsed`, `turned` where a ramp has turned it back, by its controls now:
 * the sooner of the two ways a ramp that turns runs through it, else a time it ran at the rate it had
 * before it was anchored. A ramp from rest never reads what lies behind where it starts. Infinity
 * where it never will.
 */
function readsAt(
  clock: Clock,
  elapsed: number,
  back: boolean,
  turned: number,
  next: boolean,
): number {
  const r = clock.ramp;
  if (r !== null && turnsAround(r)) return turnAt(clock, elapsed, turned);
  if (next && r !== null && r.from === 0 && (elapsed - clock.anchorElapsed) * (back ? -1 : 1) < 0)
    return Number.POSITIVE_INFINITY;
  return back ? backWith(clock, elapsed) : timeWith(clock, elapsed);
}

/** The sooner of the two ways a clock whose ramp turns runs through `elapsed`, or `turned` back; else as `timeWith` has it. */
function turnAt(clock: Clock, elapsed: number, turned: number): number {
  const first = Math.min(crossingWith(clock, elapsed, 1), crossingWith(clock, turned, -1));
  return Number.isFinite(first) ? first : timeWith(clock, elapsed);
}

/** The local time `clock` runs through `elapsed` in `direction`, once it was anchored; Infinity where it won't. */
export function runsThrough(clock: Clock, elapsed: number, direction: number): number {
  return crossingWith(clock, elapsed, direction);
}

/**
 * When `clock` next reads `elapsed` from `now` on, whichever way it has to run to get there; Infinity
 * where it won't.
 */
export function nextRead(clock: Clock, now: number, elapsed: number): number {
  const here = elapsedWith(clock, now);
  if (elapsed === here) return now;
  return crossingFrom(clock, now, elapsed, elapsed < here ? -1 : 1);
}

/** A directional crossing on the original clock, including its approach before the anchor. */
export function crossingFrom(clock: Clock, now: number, elapsed: number, way: number): number {
  if (now < clock.anchorNow && (clock.ramp?.from ?? clock.rate) * way > 0) {
    const before = way > 0 ? timeWith(clock, elapsed) : backWith(clock, elapsed);
    if (before < clock.anchorNow && before >= now) return before;
  }
  const at = crossingWith(clock, elapsed, way);
  return at >= now ? at : Infinity;
}

/** When `clock` reads `t` running forward, a time before its anchor as it ran up to it. */
export function forwardRead(clock: Clock, t: number): number {
  const r = clock.ramp;
  return r !== null && r.from < 0 && r.to > 0 ? runsThrough(clock, t, 1) : timeWith(clock, t);
}

/** The first rate a clock moves at, or zero if it stays at rest. */
export function openingRate(c: Clock): number {
  return c.ramp === null ? c.rate : c.ramp.from || c.ramp.to;
}

/** A retained clock may remember its original successor's anchor across a gap in the log. */
export interface ReadClock extends Clock {
  readonly left?: Pick<Clock, 'anchorNow' | 'anchorElapsed'>;
}

/** Whether `c` reads `elapsed` between its anchor and that of `next`, or the jump to `next` passes over it. */
function readsBefore(
  c: ReadClock,
  next: Pick<Clock, 'anchorNow' | 'anchorElapsed'>,
  elapsed: number,
): boolean {
  next = c.left ?? next;
  const from = c.anchorElapsed;
  const to = next.anchorElapsed;
  if (elapsed === from || (elapsed > from ? elapsed <= to : elapsed >= to)) return true;
  const between = (at: number) => (elapsed > from ? elapsed <= at : elapsed >= at);
  if (between(elapsedWith(c, next.anchorNow))) return true;
  const r = c.ramp;
  if (r === null || !turnsAround(r)) return false;
  const turn = rampTurn(c, r);
  return turn < next.anchorNow && between(elapsedWith(c, turn));
}

/**
 * Which of `log` first reads `elapsed`, either way it runs, where each clock runs on from the one
 * before until the next is anchored; the last where none does. A time behind a first clock that starts
 * forward is taken as read before it, at the rate it starts at.
 */
export function firstOn(log: readonly ReadClock[], elapsed: number, extrapolate = true): number {
  const oldest = log[0] as Clock;
  if (extrapolate && elapsed < oldest.anchorElapsed && openingRate(oldest) >= 0) return 0;
  let i = 0;
  while (i + 1 < log.length && !readsBefore(log[i] as Clock, log[i + 1] as Clock, elapsed)) i++;
  return i;
}

/** When `log`, as `firstOn` takes it, first reads `elapsed`; Infinity where it never will. */
export function firstReadOn(log: readonly ReadClock[], elapsed: number, first = false): number {
  const oldest = log[0] as Clock;
  const fromRest = first && (oldest.ramp?.from ?? oldest.rate) === 0;
  const i = firstOn(log, elapsed, !fromRest);

  const c = log[i] as ReadClock;
  const back = elapsed < c.anchorElapsed && (fromRest || i > 0 || openingRate(c) < 0);
  const at = back ? backWith(c, elapsed) : timeWith(c, elapsed);
  // A time a jump passed over is reached where the jump lands.
  const next = c.left ?? log[i + 1];
  return next !== undefined && at > next.anchorNow ? next.anchorNow : at;
}

/**
 * How long after `now` `clock` leaves by running up to `top` or back to `bottom`; Infinity where it
 * never does. It leaves at once at or past the edge it runs toward now, or last ran toward where it
 * stands still, and as a ramp turns it where that is toward an edge it is past.
 */
export function untilOut(clock: Clock, top: number, bottom: number, now: number): number {
  const out = (at: number, way: number): boolean => (way > 0 ? at >= top : at <= bottom);
  const r = clock.ramp;
  if (out(elapsedWith(clock, now), rateWith(clock, now) || r?.to || clock.lastWay || 1)) return 0;
  let at = Math.min(crossingFrom(clock, now, top, 1), crossingFrom(clock, now, bottom, -1));
  if (r !== null && turnsAround(r)) {
    const turn = rampTurn(clock, r);
    if (turn >= now && turn < at && out(elapsedWith(clock, turn), r.to)) at = turn;
  }
  return at - now;
}

/**
 * When `clock`, reading between `bottom` and `top` at `now`, next runs up to `top` or down to
 * `bottom`, by its ramp or its rate; Infinity where it does neither.
 */
export function leavesAt(clock: Clock, now: number, top: number, bottom: number): number {
  const { rate, ramp } = clock;
  if (ramp === null) {
    if (rate === 0) return Number.POSITIVE_INFINITY;
    return Math.max(now, rate > 0 ? timeWith(clock, top) : backWith(clock, bottom));
  }
  return Math.min(crossingFrom(clock, now, top, 1), crossingFrom(clock, now, bottom, -1));
}

/** How long after its start a voice still waiting reads `elapsed`, in its local time. */
export function untilFromStart<I, O>(voice: Voice<I, O>, elapsed: number): number {
  const { anchorElapsed, rate, ramp } = voice;
  return timeWith({ anchorNow: 0, anchorElapsed, rate, ramp }, elapsed);
}

/**
 * What an owner's own clock reads where its children's reads `t`, run the way `backs` says: where a
 * remap holds `t` over a stretch, the edge the owner's clock comes to first that way, or with `leaves`
 * the one it moves on from.
 */
export function ownerReads<I, O>(
  owner: Voice<I, O>,
  t: number,
  backs: boolean,
  leaves = false,
): number {
  return ownTimeFor(owner, t, backs !== leaves);
}

/** What a search is for, the same at every owner. */
interface Sought {
  /** The first or the last. */
  readonly first: boolean;
  /** Whether a voice's owner crosses what lies between as it takes it over a seek, or back past its start. */
  readonly jumps: boolean;
  /** Whether an owner running back past its start counts, which takes what it holds to -Infinity. */
  readonly shuts: boolean;
  /** Whether one sought back to just that time, from past it, is passed over. */
  readonly arrives?: boolean;
  /** Which clocks written at the last mix time looked at are left out. */
  readonly before?: Before;
  /** Whether it dates a clock entered past the time, read on before an owner's start as it would have run. */
  readonly dates?: boolean;
}
const FIRST: Sought = { first: true, jumps: true, shuts: false };
const FIRST_RUN: Sought = { first: true, jumps: false, shuts: false };
const LAST: Sought = { first: false, jumps: false, shuts: false };
const LAST_DATED: Sought = { ...LAST, dates: true };
const LAST_BEFORE: Sought = { ...LAST_DATED, before: true };
/** `LAST_DATED` less what `before` leaves out. */
const datedBy = (before: Before): Sought =>
  before === false ? LAST_DATED : before === true ? LAST_BEFORE : { ...LAST_DATED, before };
/** The last, or where an owner took it past over a seek. */
const LAST_ARRIVED: Sought = { first: false, jumps: true, shuts: false, arrives: true };
/** Asked only of a voice running back, which is the way to -Infinity. */
const LAST_OR_JUMPED: Sought = { first: false, jumps: true, shuts: true };

/** An owner only reads for its children while the clock above it is at its start or beyond. */
export function clockVisible<I, O>(voice: Voice<I, O>, at: number): boolean {
  return voice.holding === null || !(at < voice.start);
}

/**
 * The first or last mix time from `lo` to `hi` a voice's clock runs through `elapsed` in `direction`
 * of mix time, through its owners' clocks, or `got` where none beats it. With `leaves`, where a remap
 * holds what it reads there, it is timed as it moves on from there, not as it gets there.
 */
function search<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  direction: number,
  lo: number,
  hi: number,
  by: Sought,
  got: number,
  leaves = false,
): number {
  const { stints, owner, start } = voice;
  // What an owner holds reads -Infinity from where it runs back past its start, whichever way it ran.
  const shuts = by.shuts && voice.holding !== null;
  // And before it, so nothing it runs through there is read, but where a clock is dated. A voice itself plays on once begun.
  const hides = by.dates !== true;
  let best = got;
  const floor = voice.startFloor;
  if (hides && voice.holding !== null && Number.isFinite(floor) && floor >= lo) {
    if (floor > hi) return got;
    lo = floor;
    // A floor can reveal a held reading without either clock moving through it.
    if (
      direction > 0 &&
      !leaves &&
      (by.first ? floor < best : floor > best) &&
      elapsedAt(voice, floor, by.before) === elapsed
    ) {
      if (by.first) return floor;
      best = floor;
    }
  }
  if (stints === null) {
    for (let way = direction, turn = 0; turn < (owner === null ? 1 : 2); way = -way, turn++) {
      const at = readAt(voice, voice, elapsed, way);
      if (!hides || clockVisible(voice, at))
        best = met(voice, at, direction * way, lo, hi, by, best, leaves);
    }
    if (shuts && (elapsedWith(voice, start) - elapsed) * direction < 0)
      best = met(voice, start, -1, lo, hi, by, best, true);
    return best;
  }
  // With no owner, or owners that only ever ran forward, each ran only until the next was written.
  const alone = owner === null || plain(owner);
  const begin = alone && by.first ? Math.max(0, writtenBy(stints, lo) - 1) : 0;
  for (let k = begin; k < stints.length; k++) {
    // Each took over after those before it were written.
    if (by.first && k > 0 && best <= (stints[k] as Stint).since) break;
    const i = by.first ? k : stints.length - 1 - k;
    const stint = stints[i] as Stint;
    const { from } = stint;
    if (stint.since > hi) {
      if (by.first) break;
      continue;
    }
    if (alone && !by.first && k > 0 && (stints[i + 1] as Stint).since < lo) break;
    // The list has the clock a voice runs on as it was entered.
    const clock = clockOf(voice, stint);
    const { ramp, rate } = clock;
    let clear = false;
    if (alone && ramp === null && !shuts) {
      // Ruled out here where it is clear of the stretch it ran for, as most are.
      const near = clock.anchorNow + (elapsed - clock.anchorElapsed) / rate;
      const until = i + 1 < stints.length ? (stints[i + 1] as Stint).from : Infinity;
      clear =
        !(rate * direction > 0) ||
        near < from - 1e-6 * Math.max(1, Math.abs(from)) ||
        near > until + 1e-6 * Math.max(1, Math.abs(until));
      // An owner running on is past where a seek applies from as it is made, but for one that waited.
      if (clear && !(by.jumps && stint.sought && owner !== null && from <= start)) continue;
    }
    for (
      let way = direction, turn = clear ? 2 : 0;
      turn < (owner === null ? 1 : 2);
      way = -way, turn++
    ) {
      // With no ramp it runs one way.
      if (ramp === null && !(rate * way > 0)) continue;
      const at = readAt(voice, clock, elapsed, way);
      // Sought back to just here, it was already past it.
      if (by.arrives && stint.sought && at === from && backTo(stints, i, elapsed, direction))
        continue;
      if (at >= from && (!hides || clockVisible(voice, at)))
        best = metOn(voice, i, at, direction * way, lo, hi, by, best, alone, false, leaves);
    }
    if (shuts && start >= from && (elapsedWith(clock, start) - elapsed) * direction < 0)
      best = metOn(voice, i, start, -1, lo, hi, by, best, alone, true, true);
    if (by.jumps && stint.sought && owner !== null) {
      const below = stints[nextBelow(stints, i)];
      const a = below === undefined ? Number.NaN : elapsedWith(below, from) - elapsed;
      const b = elapsedWith(clock, from) - elapsed;
      const way = direction * Math.sign(b);
      // Not forward as the seek was written, which `lastJump` reads for itself.
      const after = Math.max(lo, stint.since + 1e-9 * Math.max(1, Math.abs(stint.since)));
      if (a * b < 0 && way < 0)
        best = metOn(voice, i, from, way, lo, hi, by, best, alone, true, true);
      for (let least = after, most = hi; a * b < 0 && way > 0; ) {
        const at = metOn(voice, i, from, way, least, most, by, best, alone, true);
        // Its owner can move on from standing there, which takes it over nothing.
        if (at === best || ownerReadingAt(owner, wellShortOf(at)) < from) {
          best = at;
          break;
        }
        if (by.first) least = past(at);
        else most = shortOf(at);
      }
    }
    // Each then ran after those before it.
    if (alone && best !== got) break;
  }
  return best;
}

/** Whether the clock before the stint at `i`, as it was left, was past `elapsed` in `direction`. */
function backTo(stints: readonly Stint[], i: number, elapsed: number, direction: number): boolean {
  const below = stints[nextBelow(stints, i)];
  if (below === undefined) return false;
  return !arrivesFrom(elapsedWith(below, (stints[i] as Stint).from), elapsed, direction);
}

/** `met`, within the mix times the stint at `i` was the one in force at local time `at`. */
function metOn<I, O>(
  voice: Voice<I, O>,
  i: number,
  at: number,
  up: number,
  lo: number,
  hi: number,
  by: Sought,
  got: number,
  alone: boolean,
  edge = false,
  leaves = false,
): number {
  const stints = voice.stints as readonly Stint[];
  const from = Math.max(lo, (stints[i] as Stint).since);
  const { before = false } = by;
  if (before !== false && past(from) >= hi)
    if (before === true ? from > lo : orderOf(stints[i] as Stint) > before) return got;
  let to = hi;
  for (let j = i + 1; j < stints.length; j++) {
    const next = stints[j] as Stint;
    if (at < next.from) {
      // None is written behind where owners that only run on have got to.
      if (alone) break;
      continue;
    }
    // Where the clock was left as it read this, the time can round past where it was left.
    if (!edge && !next.sought && at <= past(next.from)) {
      at = next.from;
      continue;
    }
    // Written since, and it covers this time, so it took this one's place then.
    if (next.since <= from) return got;
    if (next.since < to) {
      to = next.since;
      // An owner written after it in that frame ran only what took this one's place.
      if (voice.owner !== null && !plain(voice.owner)) by = { ...by, before: orderOf(next) - 1 };
    }
    break;
  }
  return met(voice, at, up, from, to, by, got, leaves);
}

/**
 * The first or last mix time from `lo` to `hi` a voice's local time runs through `at`, forward for `up`
 * above 0. With `leaves`, it is timed as the voice moves on from `at`, as one run back leaves what
 * applies from there: where an owner's remap holds it, at the far side of the stretch.
 */
function met<I, O>(
  voice: Voice<I, O>,
  at: number,
  up: number,
  lo: number,
  hi: number,
  by: Sought,
  got: number,
  leaves = false,
): number {
  if (!Number.isFinite(at) || at > voice.stopsAt || !(lo <= hi)) return got;
  const owner = voice.owner;
  if (owner !== null)
    return search(owner, ownTimeFor(owner, at, up < 0 !== leaves), up, lo, hi, by, got, leaves);
  return at >= lo && at <= hi && (by.first ? at < got : at > got) ? at : got;
}

/**
 * The local time `clock`, one of a voice's, runs through `elapsed` in `direction`; Infinity where it
 * won't. Its owner can run back to before it was anchored, where it reads on at the rate it had there.
 */
function readAt<I, O>(
  voice: Voice<I, O>,
  clock: Clock,
  elapsed: number,
  direction: number,
): number {
  const at = crossingWith(clock, elapsed, direction);
  if (at !== Infinity || voice.owner === null) return at;
  const rate = clock.ramp === null ? clock.rate : clock.ramp.from;
  const before = clock.anchorNow + (elapsed - clock.anchorElapsed) / rate;
  return rate * direction > 0 && before < clock.anchorNow ? before : Infinity;
}

/** Whether landing on an edge can start an arrival, given the reading before the seek. */
export function arrivesFrom(left: number, edge: number, way: number): boolean {
  return !((left - edge) * way > 0);
}

/** A seek crosses an edge strictly after departure and through landing in its direction. */
export function jumpsThrough(left: number, landed: number, at: number, way: number): boolean {
  return (left - at) * way < 0 && (landed - at) * way >= 0;
}

/**
 * The last mix time after `after` and by `now` a voice's clock ran through `elapsed` in `direction` of
 * mix time; `after` where it has not. A seek that rebuilt its state hides what it ran through before:
 * sought back, it runs again. With `ran`, so does one of any clock above it.
 */
export function crossing<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  after: number,
  now: number,
  direction: number,
  ran = false,
): number {
  let from = Math.max(after, voice.rebuiltAt);
  if (ran) for (let o = voice.owner; o !== null; o = o.owner) from = Math.max(from, o.rebuiltAt);
  return search(voice, elapsed, direction, from, now, LAST, after);
}

/**
 * The first mix time from `from` on a voice's clock runs forward through `elapsed`, by every clock it
 * was given and its controls now; Infinity where it never will. Like `crossing` with `ran`, it looks
 * no further back than a seek of the voice or of one above it.
 */
export function nextForward<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  from: number,
  to = Infinity,
): number {
  return nextRun(voice, elapsed, from, to, 1);
}

/** As `nextForward`, running back. A clock that stood at `elapsed` runs back through it as it turns back there. */
export function nextBackward<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  from: number,
  to = Infinity,
): number {
  return nextRun(voice, elapsed, from, to, -1);
}

function nextRun<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  from: number,
  to: number,
  direction: number,
  by = FIRST_RUN,
): number {
  let lo = from;
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner) lo = Math.max(lo, v.rebuiltAt);
  return search(voice, elapsed, direction, lo, to, by, Infinity);
}

/** The first mix time from `from` on an owner takes what it holds through its local time `t`, either way; Infinity for none. */
export function nextTook<I, O>(owner: Voice<I, O>, t: number, from: number): number {
  const on = search(owner, ownTimeFor(owner, t, false), 1, from, Infinity, FIRST_RUN, Infinity);
  return search(owner, ownTimeFor(owner, t, true), -1, from, Infinity, FIRST_RUN, on);
}

/** The last mix time from `from` to `to` an owner took what it holds through its local time `t`, either way; -Infinity for none. */
export function lastTook<I, O>(owner: Voice<I, O>, t: number, from: number, to: number): number {
  const on = search(owner, ownTimeFor(owner, t, false), 1, from, to, LAST, -Infinity);
  return search(owner, ownTimeFor(owner, t, true), -1, from, to, LAST, on);
}

/** What a voice's owner reads as it reads `elapsed`, on a clock it has only run straight on; NaN for any other. */
function ownedAt<I, O>(voice: Voice<I, O>, elapsed: number): number {
  const { owner, stints, ramp, rate } = voice;
  if (owner === null || owner.remap !== null || stints !== null || ramp !== null || !(rate > 0))
    return Number.NaN;
  const t = voice.anchorNow + (elapsed - voice.anchorElapsed) / rate;
  // Short of its start, what it holds reads nothing.
  return voice.holding !== null && !(t >= voice.start) ? Number.NaN : t;
}

/** Whether the seek that made the stint at `i` plainly left a clock on the side of `elapsed` it was on. */
function stays<I, O>(
  voice: Voice<I, O>,
  stints: readonly Stint[],
  i: number,
  elapsed: number,
  direction: number,
): boolean {
  const s = stints[i] as Stint;
  const was = stints[i - 1];
  const { from, since } = s;
  // One made while it waited applies from its start, not from where it was made.
  // Only where each is the one in force, before the writes made then and after them.
  if (was === undefined || !(was.since < since) || !(was.from <= from && from > voice.start))
    return false;
  if (s.anchorNow !== from) return false;
  if (i + 1 < stints.length && (stints[i + 1] as Stint).since === since) return false;
  const near = 1e-6 * Math.max(1, Math.abs(elapsed));
  const left = (elapsedWith(clockOf(voice, was), from) - elapsed) * direction;
  return left > near || (elapsedWith(clockOf(voice, s), from) - elapsed) * direction < -near;
}

/**
 * The last mix time after `after` and by `now` a seek, the voice's own or one above it, took its
 * clock past `elapsed` in `direction` without running through it; `after` where none did. `before`
 * says which made at `now` to leave out.
 */
function lastJump<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  after: number,
  now: number,
  direction: number,
  before: Before = false,
): number {
  let best = after;
  // What `v` reads as the voice reads `elapsed`, while every clock between only runs straight on.
  let own = elapsed;
  for (let v: Voice<I, O> | null = voice; v !== null; own = ownedAt(v, own), v = v.owner) {
    const stints = v.stints;
    if (stints === null) continue;
    for (let i = stints.length - 1; i >= 0; i--) {
      const s = stints[i] as Stint;
      const { since } = s;
      if (s.soughtBy <= best || since <= best) break;
      if (!soughtThen(s) || since > now) continue;
      const order = orderOf(s);
      if (since === now && before !== false && (before === true || order > before)) continue;
      if (stays(v, stints, i, own, direction)) continue;
      const left = elapsedAt(voice, since, order - 1);
      const landed = elapsedAt(voice, since, order);
      if (jumpsThrough(left, landed, elapsed, direction)) best = since;
    }
  }
  return best;
}

/**
 * The last mix time by `now` a voice's clock ran back to `elapsed`. With no owner it is looked for
 * since its last seek. Else it is after `from`, a seek that took the clock back past `elapsed` counts
 * too, and it is NaN where the clock is not past `elapsed` at `from` and back to it by `now`.
 */
export function lastRunBack<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  from: number,
  now: number,
): number {
  if (voice.owner === null) {
    const stints = voice.stints ?? [];
    let i = stints.length - 1;
    while (i > 0 && !(stints[i] as Stint).sought) i--;
    const since = stints[i]?.since ?? -Infinity;
    const at = search(voice, elapsed, -1, since, now, LAST, -Infinity);
    return at > -Infinity ? at : Number.NaN;
  }
  if (!(from < now && elapsedAt(voice, from) >= elapsed && elapsedAt(voice, now) <= elapsed))
    return Number.NaN;
  // At `from` itself where its owner, read there, goes on to run back over a seek.
  // Held there by a remap, it steps until its clock moves on.
  const ran = search(voice, elapsed, -1, from, now, LAST_OR_JUMPED, -Infinity, true);
  const at = lastJump(voice, elapsed, Math.max(from, ran), now, -1);
  return at > from || ran === from ? at : Number.NaN;
}

/** A voice's clock on one of its stints: its own fields have the one it runs on. */
function clockOf<I, O>(voice: Voice<I, O>, stint: Stint): Clock {
  return stint.n === voice.stint ? voice : stint;
}

function rebuildsOf<I, O>(voice: Voice<I, O>, stint: Stint): number {
  return stint.n === voice.stint ? voice.clockRebuilds : stint.rebuilds;
}

/** The writes a voice is dated by at one mix time, and the one that started its record over. */
interface Moment {
  /** Those left out: see `Before`. */
  readonly made: Before;
  /** The order of the seek its record starts over from; Infinity for none. */
  readonly fresh: number;
}
/** Before every write made then, and after them. */
const BEFORE: Moment = { made: true, fresh: Number.POSITIVE_INFINITY };
const AFTER: Moment = { made: false, fresh: Number.POSITIVE_INFINITY };

/**
 * Which writes made at mix time `by`, of a voice's and its owners' and less what `cap` leaves out, a
 * clock past `elapsed` by then is dated by: those up to the first seek to take it past, or with
 * `restarts`, the first since one that rebuilt its records or landed short of it. State kept over a later
 * seek made then is state from that one. `'short'` starts over only from those that landed short.
 */
function momentAt<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  by: number,
  restarts: boolean | 'short',
  cap: Before = false,
): Moment {
  let least = Number.POSITIVE_INFINITY;
  const seeks: { order: number; rebuilt: boolean }[] = [];
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner) {
    const stints = v.stints ?? [];
    for (let i = writtenBy(stints, by, cap) - 1; i > 0; i--) {
      const s = stints[i] as Stint;
      if (s.since !== by) break;
      const order = orderOf(s);
      if (order < least) least = order;
      if (!soughtThen(s)) continue;
      seeks.push({ order, rebuilt: rebuiltBy(v, s) });
    }
  }
  if (seeks.length > 1) seeks.sort((a, b) => a.order - b.order);
  // None of the writes before the first seek moved it, so it had read what it reads there on the clock before.
  const first = seeks[0]?.order ?? least;
  if (first === Number.POSITIVE_INFINITY) return AFTER;
  let on: number | null = elapsedAt(voice, by, first - 1) >= elapsed ? first - 1 : null;
  let fresh = Number.POSITIVE_INFINITY;
  for (const { order, rebuilt } of seeks) {
    const past = elapsedAt(voice, by, order) >= elapsed;
    if (restarts && ((rebuilt && restarts !== 'short') || !past)) {
      fresh = order;
      on = null;
    }
    if (on === null && past) on = order;
  }
  return { made: on ?? cap, fresh };
}

/** Whether a voice, or one of its owners, was sought at mix time `by` by the writes from `fresh` up to `made`. */
function soughtFrom<I, O>(voice: Voice<I, O>, by: number, { made, fresh }: Moment): boolean {
  if (fresh === Number.POSITIVE_INFINITY) return false;
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner) {
    const stints = v.stints ?? [];
    for (let i = writtenBy(stints, by, made) - 1; i > 0; i--) {
      const s = stints[i] as Stint;
      if (s.since !== by || orderOf(s) < fresh) break;
      if (soughtThen(s)) return true;
    }
  }
  return false;
}

/**
 * How fast what `owner` holds was taken through its local time at mix time `at`, below 0 for back: -0
 * where a remap holds it, or comes to rest, on a clock running back, and 0 for a clock paused.
 */
function speedUnder<I, O>(owner: Voice<I, O>, at: number, made: Before): number {
  const above = owner.owner;
  const under = above === null ? 1 : speedUnder(above, at, made);
  const t = above === null ? at : ownerReadingAt(above, at, made);
  const clock = clockAt(owner, t, at, made);
  const rate = rateWith(clock, t);
  if (rate === 0) return 0;
  const speed = under * rate;
  if (owner.remap === null) return speed;
  return speed * childSpeed(owner.remap, elapsedWith(clock, t), below0(speed));
}

/** Whether a speed is below 0, or is -0. */
function below0(speed: number): boolean {
  return speed < 0 || Object.is(speed, -0);
}

/**
 * When the clock a voice was on at mix time `by`, entered past `elapsed` by then, would have read it:
 * no later than `by`, which answers for one that runs only away from it. Its owners are asked what
 * they read after `since`, where they were sought then; but a clock written as they ran back only ever
 * ran on from there, so it is dated along the way they ran then. Where one of them was sought to start the
 * record over, what it ran through before is let go of, and it is dated by the clocks it was put on.
 */
function datedOn<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  by: number,
  moment: Moment,
  since = Number.NEGATIVE_INFINITY,
): number {
  const owner = voice.owner;
  const { made } = moment;
  const local = owner === null ? by : ownerReadingAt(owner, by, made);
  const stint = voice.stints === null ? null : inForce(voice.stints, local, by, made);
  const clock = stint === null ? voice : clockOf(voice, stint);
  const under = owner !== null && stint?.since === by ? speedUnder(owner, by, made) : 1;
  if (owner !== null && below0(under)) {
    // Its local time came down to here, so it read `elapsed` above, where its owner ran back through.
    const t = crossingWith(clock, elapsed, -1);
    if (!Number.isFinite(t)) return by;
    const at = search(
      owner,
      ownTimeFor(owner, t, true),
      -1,
      since,
      past(by),
      datedBy(made),
      -Infinity,
    );
    if (at > -Infinity) return Math.min(at, by);
    // From before its owner turned back, on as it ran when this was written.
    const speed = under * rateWith(clock, local);
    return speed > 0 ? by - Math.max(0, elapsedWith(clock, local) - elapsed) / speed : by;
  }
  const t = timeWith(clock, elapsed);
  if (!Number.isFinite(t)) return by;
  if (owner === null) return Math.min(t, by);
  if (t > local) {
    // Taken back before its start, it waits for it again, whatever it was set to there. From there on
    // it was past `elapsed` already, and its clock only comes back to it later.
    if (!(local < voice.start)) return by;
    return firstPast(owner, ownTimeFor(owner, Math.max(t, voice.start)), by);
  }
  const own = ownTimeFor(owner, t);
  const { rebuiltAt } = owner;
  if (soughtFrom(owner, by, moment)) return datedOn(owner, own, by, moment, since);
  const from = (made === true ? rebuiltAt < by : rebuiltAt <= by)
    ? Math.max(since, rebuiltAt)
    : since;
  // A crossing at `by` itself can round to just past it.
  const ran = search(owner, own, 1, from, past(by), datedBy(made), -Infinity);
  const jumped = lastJump(owner, own, Math.max(ran, from), by, 1, made);
  if (jumped > Math.max(ran, from)) {
    const then = momentAt(owner, own, jumped, false, jumped === by ? made : false);
    return datedOn(owner, own, jumped, then, since);
  }
  if (ran > -Infinity) return ran;
  if (from > -Infinity)
    return ownerReadingAt(owner, from) > -Infinity
      ? datedOn(owner, own, from, momentAt(owner, own, from, true, from === by ? made : false))
      : datedOn(owner, own, by, moment, from);
  const opened = openedAt(owner);
  return opened <= by ? datedFrom(owner, own, opened, BEFORE) : by;
}

/** The latest mix time an anchor holds a voice, or one of its owners, to; -Infinity for none. */
function floorOf<I, O>(voice: Voice<I, O>, by = Infinity): number {
  let floor = Number.NEGATIVE_INFINITY;
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner)
    if (v.startFloor <= by && v.startFloor > floor) floor = v.startFloor;
  return floor;
}

/** As `datedOn`, for a voice as it opened at mix time `opened`. */
function datedFrom<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  opened: number,
  moment: Moment,
  since?: number,
): number {
  const at = datedOn(voice, elapsed, opened, moment, since);
  const floor = floorOf(voice);
  if (!(at < floor)) return at;
  // The clock an anchor held it on had read this before it started, and stood still since: what it read as
  // it started is dated then, and anything short of that as far back from there as the clock ran.
  const from = moment.made === true ? floor : opened;
  const read = elapsedAt(voice, from, moment.made);
  if (elapsed >= read) return from;
  return from - Math.max(0, datedOn(voice, read, from, moment, since) - at);
}

/**
 * What the children of `owner` read at mix time `at`, by the clocks it ran on then: before it opened, back
 * from there on the one it opened on, as `datedFrom` dates that. An owner that ran back past its start
 * reads on as well.
 */
export function ownerRead<I, O>(owner: Voice<I, O>, at: number): number {
  return readBeforeOpening(owner, at, Infinity);
}

function readBeforeOpening<I, O>(owner: Voice<I, O>, at: number, by: number): number {
  const above = owner.owner;
  const opened = openedAt(owner);
  let then = at;
  if (at < opened) {
    const floor = floorOf(owner, by);
    const read = at < floor ? elapsedAt(owner, floor, true) : Number.NEGATIVE_INFINITY;
    // Once removed, an inherited hold is past the dates that owners above may compensate for.
    if (read > Number.NEGATIVE_INFINITY) {
      by = datedOn(owner, read, floor, BEFORE);
      then -= Math.max(0, floor - by);
    }
  }
  const t = above === null ? then : readBeforeOpening(above, then, by);
  const clock =
    at < opened
      ? clockAt(owner, above === null ? opened : ownerReadingAt(above, opened, true), opened, true)
      : clockAt(owner, t, at);
  return childTimeFor(owner, elapsedWith(clock, t));
}

/** The mix time a voice first read anything; Infinity where it has yet to and won't by its controls now. */
export function openedAt<I, O>(voice: Voice<I, O>): number {
  const { owner, start, startFloor, cuedAt } = voice;
  if (owner === null) return start;
  const under = openedAt(owner);
  if (!(cuedAt >= under)) return openingFrom(owner, start, Math.max(startFloor, under), true);
  // It was cued playing, though a call in that frame may have moved its owner since.
  if (voice.begunSeq === voice.cuedSeq) return cuedAt;
  return openingFrom(owner, start, Math.max(startFloor, cuedAt));
}

/** The first eligible start on an owner clock, measured from when the child can start. */
export function openingFrom<I, O>(
  owner: Voice<I, O>,
  start: number,
  from: number,
  before = false,
): number {
  if (!Number.isFinite(from)) return from;
  if (
    (before && eligibleOpening(owner, start, from, true)) ||
    eligibleOpening(owner, start, from, false)
  )
    return from;
  const elapsed = ownTimeFor(owner, start);
  const run = search(owner, elapsed, 1, from, Infinity, FIRST, Infinity);
  return firstReturn(owner, elapsed, from, firstJump(owner, elapsed, from, run), true);
}

function eligibleOpening<I, O>(
  owner: Voice<I, O>,
  start: number,
  at: number,
  before: boolean,
): boolean {
  const reading = ownerReadingAt(owner, at, before);
  return reading > start || (reading === start && openingWay(owner, at, before) >= 0);
}

/** Direction of the clock that children actually saw, including a remap holding it still. */
function openingWay<I, O>(owner: Voice<I, O>, at: number, before = false): number {
  const above = owner.owner;
  const way = above === null ? 1 : openingWay(above, at, before);
  if (way === 0) return 0;
  const t = above === null ? at : ownerReadingAt(above, at, before);
  const clock = clockAt(owner, t, at, before);
  if (t > owner.stopsAt || (t === owner.stopsAt && way >= 0)) return 0;
  const heading = Math.sign(rateWith(clock, t)) * way;
  return owner.remap !== null && childStands(owner.remap, elapsedWith(clock, t), heading < 0)
    ? 0
    : heading;
}

/** Direction a voice actually ran at a historical mix time. */
export function historicalWay<I, O>(voice: Voice<I, O>, at: number): number {
  const owner = voice.owner;
  const t = owner === null ? at : ownerReadingAt(owner, at);
  const way = owner === null ? 1 : openingWay(owner, at);
  return way * Math.sign(rateWith(clockAt(voice, t, at), t));
}

/** A moment past `t`, where what began at `t` has begun whichever way `t` was rounded. */
export const past = (t: number): number => t + 1e-9 * Math.max(1, Math.abs(t));
/** A moment short of `t`, as `past` is past it. */
export const shortOf = (t: number): number => t - 1e-9 * Math.max(1, Math.abs(t));
/** Short of `t` by enough to see a clock that comes to rest there still on its way: by a square of this. */
const wellShortOf = (t: number): number => t - Math.max(1e-3, 1e-9 * Math.abs(t));

/** Whether a voice that began to read again at `at` is past `elapsed` there, whichever way it runs from it. */
function readsPast<I, O>(voice: Voice<I, O>, elapsed: number, at: number): boolean {
  return elapsedAt(voice, at) >= elapsed || elapsedAt(voice, past(at)) >= elapsed;
}

/** The first mix time after `after` and before `best` that a seek took a voice past `elapsed`; `best` for none. */
function firstJump<I, O>(voice: Voice<I, O>, elapsed: number, after: number, best: number): number {
  let first = best;
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner) {
    const stints = v.stints ?? [];
    if (stints.length > 0 && (stints[stints.length - 1] as Stint).soughtBy <= after) continue;
    for (let i = writtenBy(stints, after); i < stints.length; i++) {
      const s = stints[i] as Stint;
      const { since } = s;
      if (since >= first) break;
      if (!soughtThen(s)) continue;
      const order = orderOf(s);
      if (
        jumpsThrough(elapsedAt(voice, since, order - 1), elapsedAt(voice, since, order), elapsed, 1)
      )
        first = since;
    }
  }
  return first;
}

/**
 * The first mix time after `after` and before `best` that the owners of a voice they had taken back
 * before a start brought it on again, reading past `elapsed`; `best` for none.
 */
function firstReturn<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  after: number,
  best: number,
  opening = false,
): number {
  let first = best;
  for (
    let v = opening && voice.holding !== null ? voice : voice.owner;
    v !== null && v.owner !== null;
    v = v.owner
  ) {
    const owner = v.owner;
    const own = ownTimeFor(owner, v.start);
    for (let from = after; ; ) {
      const at = search(owner, own, 1, from, first, FIRST, Infinity);
      if (!(at < first)) break;
      from = past(at);
      // A first opening exactly on the edge while moving backward leaves the child waiting.
      if (
        v === voice
          ? elapsedAt(voice, at) > elapsed || elapsedAt(voice, from) >= elapsed
          : readsPast(voice, elapsed, at)
      )
        first = at;
    }
  }
  return first;
}

/** The last mix time after `after` a seek put a voice short of `elapsed`, which sends a record there back before its start. */
function lastShort<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  after: number,
  landed = false,
): number {
  let best = after;
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner) {
    const stints = v.stints ?? [];
    for (let i = stints.length - 1; i >= 0; i--) {
      const s = stints[i] as Stint;
      const { since } = s;
      if (s.soughtBy <= best || since <= best) break;
      // It can have landed short where another made then took it on from there.
      if (soughtThen(s)) {
        const at = elapsedAt(voice, since, orderOf(s));
        if (at < elapsed || (landed && at === elapsed)) best = since;
      }
    }
  }
  return best;
}

/** Whether a voice's clock, and each above it, has only ever run forward as it does now. */
export function plain<I, O>(voice: Voice<I, O>): boolean {
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner)
    if (v.stints !== null || v.ramp !== null || !(v.rate > 0)) return false;
  return true;
}

/**
 * The mix time a voice's clock first read `elapsed`, or will by its controls now, through its owners'
 * clocks. A clock entered already past it, by a seek, answers where that clock would have read it.
 * `rebuilt` starts from the last seek that rebuilt state or landed short of it, as a stateful record does.
 */
export function originOf<I, O>(voice: Voice<I, O>, elapsed: number, rebuilt: boolean): number {
  const { owner, start } = voice;
  if (!voice.beginless) return firstRead(voice, elapsed, rebuilt);
  // A voice with no first pass shows every subject from its start, whatever its stagger.
  return owner === null ? start : firstRead(owner, ownTimeFor(owner, start), rebuilt);
}

/** The mix time the children of `owner` first read `t`, or will by its controls now. */
export function firstUnder<I, O>(owner: Voice<I, O>, t: number): number {
  return firstRead(owner, ownTimeFor(owner, t), false);
}

/**
 * The mix time the clocks `owner` ran on came to the start of `voice`, which has played on them, or will
 * again where a seek since put them back to it; Infinity where they never do.
 */
export function startUnder<I, O>(owner: Voice<I, O>, voice: Voice<I, O>): number {
  const { start, cuedAt } = voice;
  const opened = atWrite(owner, openedAt(voice));
  if (!Number.isFinite(opened)) return opened;
  const sent = lastSent(owner, voice, opened);
  if (sent !== null) {
    const { since, order, way } = sent;
    if (way < 0) return nextTook(owner, start, since);
    const own = ownTimeFor(owner, start);
    if (elapsedAt(owner, since, order) === own) return since;
    if (elapsedAt(owner, since) >= own)
      return datedOn(owner, own, since, momentAt(owner, own, since, 'short'));
    const at = firstSince(owner, own, since);
    // Where an earlier seek took the clock on just as it got there, it only ever reads up to it.
    return Number.isFinite(at) ? at : firstSince(owner, shortOf(own), since);
  }
  // A clock that opened running back comes down to it.
  if (headed(owner, opened, openedAfter(owner, voice, opened)) < 0)
    return nextTook(owner, start, opened);
  // Cued to wait for a clock its owner had taken back, it played the start as that next came by.
  const at = firstUnder(owner, start);
  return !voice.joinedPlaying && at < cuedAt && ownerReadingAt(owner, cuedAt) < start
    ? openingFrom(owner, start, cuedAt)
    : at;
}

/** `at`, or the mix time a clock of `voice` or of one above it was written, where a search for that rounded to `at`. */
export function atWrite<I, O>(voice: Voice<I, O>, at: number): number {
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner) {
    if (v.stints === null) continue;
    const s = v.stints[writtenBy(v.stints, past(at)) - 1];
    if (s !== undefined && s.since >= shortOf(at)) return s.since;
  }
  return at;
}

/** Which of its owners' writes made at `opened` came before a voice opened then: see `Before`. */
function openedAfter<I, O>(owner: Voice<I, O>, voice: Voice<I, O>, opened: number): Before {
  if (voice.joinedPlaying && opened === voice.cuedAt && voice.cuedAfter !== undefined)
    return voice.cuedAfter;
  return momentAt(owner, ownTimeFor(owner, voice.start), opened, false).made;
}

/** A seek, by when it was made, and the way the clock ran from where it landed. */
interface Sent {
  readonly since: number;
  readonly order: number;
  readonly way: 1 | -1;
}

/**
 * The last seek since a voice opened at `opened` that put `owner` at the voice's start, or where it has yet to
 * reach it, the way it ran from there; null for none.
 */
function lastSent<I, O>(owner: Voice<I, O>, voice: Voice<I, O>, opened: number): Sent | null {
  let best: Sent | null = null;
  let since = opened;
  let after: Before | undefined;
  for (let v: Voice<I, O> | null = owner; v !== null; v = v.owner) {
    const stints = v.stints ?? [];
    for (let i = stints.length - 1; i >= 0; i--) {
      const s = stints[i] as Stint;
      if (s.soughtBy < since || s.since < since) break;
      if (!soughtThen(s)) continue;
      const order = orderOf(s);
      if (s.since === since) {
        after ??= openedAfter(owner, voice, opened);
        const least: Before = best === null ? after : best.order;
        if (typeof least !== 'number' || order < least) continue;
        // One that opened the voice counts too, but not one it was cued after.
        if (order === least && (best !== null || voice.joinedPlaying)) continue;
      }
      // By all the writes of its frame, whichever came first.
      const way = headed(owner, s.since, false);
      const to = ownTimeFor(owner, voice.start, way < 0);
      if ((elapsedAt(owner, s.since, order) - to) * way > 0) continue;
      best = { since: s.since, order, way };
      since = s.since;
      break;
    }
  }
  return best;
}

/** A seek, by when it was made and its place among all writes. */
export interface Jump {
  readonly since: number;
  readonly order: number;
}

/** The last seek from mix time `from` to `to`, of a voice or of one above it, that took it over `elapsed`, going `way`. */
export function jumpOver<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  from: number,
  to: number,
  way: 1 | -1,
): Jump | undefined {
  let best: Jump | undefined;
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner) {
    const stints = v.stints ?? [];
    for (let i = writtenBy(stints, to) - 1; i >= 0; i--) {
      const s = stints[i] as Stint;
      const { since } = s;
      const least = best?.since ?? from;
      if (s.soughtBy < least || since < least) break;
      if (!soughtThen(s)) continue;
      const order = orderOf(s);
      if (best !== undefined && since === best.since && order < best.order) continue;
      const left = elapsedAt(voice, since, order - 1);
      if (!jumpsThrough(left, elapsedAt(voice, since, order), elapsed, way)) continue;
      best = { since, order };
      break;
    }
  }
  return best;
}

/** The last seek after mix time `from` and before `to`, of a voice or of one above it. */
export function lastSeek<I, O>(voice: Voice<I, O>, from: number, to: number): Jump | undefined {
  let best: Jump | undefined;
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner) {
    const stints = v.stints ?? [];
    for (let i = writtenBy(stints, to, true) - 1; i >= 0; i--) {
      const s = stints[i] as Stint;
      if (s.since <= from) break;
      if (!soughtThen(s)) continue;
      const order = orderOf(s);
      if (
        best === undefined ||
        s.since > best.since ||
        (s.since === best.since && order > best.order)
      )
        best = { since: s.since, order };
      break;
    }
  }
  return best;
}

/** What an owner's clock read at mix time `at`, before any seek made then took it elsewhere. */
export function readingBefore<I, O>(owner: Voice<I, O>, at: number): number {
  let first = Number.POSITIVE_INFINITY;
  for (let v: Voice<I, O> | null = owner; v !== null; v = v.owner) {
    const stints = v.stints ?? [];
    for (let i = writtenBy(stints, at) - 1; i >= 0 && stints[i]?.since === at; i--)
      if (soughtThen(stints[i] as Stint)) first = Math.min(first, orderOf(stints[i] as Stint));
  }
  return ownerReadingAt(owner, at, first < Number.POSITIVE_INFINITY ? first - 1 : false);
}

/** The clock a seek left a voice on, the seek its own or one of an owner's. */
function clockOnto<I, O>(voice: Voice<I, O>, { since, order }: Jump): Clock {
  const t = voice.owner === null ? since : ownerReadingAt(voice.owner, since, order);
  return clockAt(voice, t, since, order);
}

/** The local time a voice reads `elapsed` by the clock a seek left it on. */
export function localOnto<I, O>(voice: Voice<I, O>, elapsed: number, jump: Jump): number {
  const clock = clockOnto(voice, jump);
  return backsWith(clock) ? backWith(clock, elapsed) : timeWith(clock, elapsed);
}

/** What an owner's clock reads at mix time `at` had it always run as a seek left it. */
export function readingOnto<I, O>(owner: Voice<I, O>, at: number, jump: Jump): number {
  const t = owner.owner === null ? at : readingOnto(owner.owner, at, jump);
  return childTimeFor(owner, elapsedWith(clockOnto(owner, jump), t));
}

/** The way what `owner` holds is taken at mix time `at`, a clock standing still by the way it last ran or is to. */
export function headed<I, O>(owner: Voice<I, O>, at: number, before: Before): 1 | -1 {
  const above = owner.owner;
  const t = above === null ? at : ownerReadingAt(above, at, before);
  const clock = clockAt(owner, t, at, before);
  const { ramp, lastWay } = clock;
  const own = rateWith(clock, t) || ramp?.to || ramp?.from || lastWay || 1;
  return own < 0 === (above !== null && headed(above, at, before) < 0) ? 1 : -1;
}

function firstRead<I, O>(voice: Voice<I, O>, elapsed: number, rebuilt: boolean): number {
  if (plain(voice)) {
    const at = nextReach(voice, elapsed);
    const floor = floorOf(voice);
    if (!(at < floor)) return at;
    // Held on a plateau of an owner's remap as an anchor opened it: see `datedFrom`.
    const read = elapsedAt(voice, floor);
    return elapsed >= read ? floor : floor - Math.max(0, nextReach(voice, read) - at);
  }
  const sent = rebuilt ? lastShort(voice, elapsed, voice.rebuiltAt) : -Infinity;
  const opened = openedAt(voice);
  if (!Number.isFinite(opened)) return opened;
  if (sent >= opened) {
    if (!(elapsedAt(voice, sent) >= elapsed)) return firstSince(voice, elapsed, sent);
    // One a seek before it started put partway in has its state built as it starts.
    const dated = sent === opened ? datedFrom : datedOn;
    return dated(voice, elapsed, sent, momentAt(voice, elapsed, sent, rebuilt));
  }
  // Nothing it was sought to while it waited is read before it opens.
  if (elapsedAt(voice, opened, true) >= elapsed)
    return datedFrom(voice, elapsed, opened, BEFORE, sent);
  if (elapsedAt(voice, opened) >= elapsed)
    return datedFrom(voice, elapsed, opened, momentAt(voice, elapsed, opened, rebuilt), sent);
  return firstSince(voice, elapsed, opened);
}

/** The mix time from `from`, where it was short of it, that a voice's clock first read `elapsed`. */
export function firstSince<I, O>(voice: Voice<I, O>, elapsed: number, from: number): number {
  const ran = search(voice, elapsed, 1, from, Infinity, FIRST, Infinity);
  const jumped = firstJump(voice, elapsed, from, ran);
  const back = firstReturn(voice, elapsed, from, jumped);
  if (back < jumped) return Math.min(back, datedOn(voice, elapsed, past(back), AFTER, from));
  return jumped < ran
    ? datedOn(voice, elapsed, jumped, momentAt(voice, elapsed, jumped, false))
    : ran;
}

/** Where the forward mark's search begins after the last seek that restarted it. */
export function forwardMarkFrom<I, O>(voice: Voice<I, O>, elapsed: number, from: number): number {
  return lastShort(voice, elapsed, from, true);
}

/** The first forward crossing a mark keeps, starting over only after a seek to it or short of it. */
export function forwardMark<I, O>(voice: Voice<I, O>, elapsed: number, from: number): number {
  if (!Number.isFinite(from)) return from;
  return firstSince(voice, elapsed, forwardMarkFrom(voice, elapsed, from));
}

/** The next crossing into a quiet voice's passes, through its full clock chain. */
export function passReturn<I, O>(voice: Voice<I, O>, now: number): number {
  const at = voice.elapsedAt(now);
  const start = voice.beginless ? -Infinity : (voice.out?.soon ?? voice.soonest);
  const end = voice.span + (voice.out?.late ?? voice.latest);
  let back = Number.isFinite(end) && at >= end;
  if (back ? plain(voice) : !(at <= start)) return Infinity;
  for (let from = now; ; ) {
    const reached = nextRun(voice, back ? end : start, from, Infinity, back ? -1 : 1, FIRST);
    if (!Number.isFinite(reached)) return Infinity;
    // On an owned clock switch, the old clock can still be in force at the boundary itself.
    const landed = elapsedAt(voice, reached);
    if (landed >= start && landed <= end) return reached;
    from = past(reached);
    const read = elapsedAt(voice, from);
    if (read >= start && read <= end) return reached;
    back = read > end;
  }
}

/**
 * Whether a clock running back at mix time `now` turns, by its controls or as an owner above takes it
 * onto another it had, to run forward through `t` for what `owner` holds.
 */
export function comesTo<I, O>(owner: Voice<I, O>, t: number, now: number): boolean {
  for (let o: Voice<I, O> | null = owner; o !== null; o = o.owner)
    if (o.turns || shifts(o))
      return search(owner, ownTimeFor(owner, t), 1, now, Infinity, FIRST, Infinity) < Infinity;
  return false;
}

/** The moment from `from` that a voice was first at `elapsed` or past it, however it got there. */
function firstPast<I, O>(voice: Voice<I, O>, elapsed: number, from: number): number {
  if (!Number.isFinite(from)) return from;
  if (elapsedAt(voice, from) >= elapsed) return from;
  const ran = search(voice, elapsed, 1, from, Infinity, FIRST, Infinity);
  return firstReturn(voice, elapsed, from, firstJump(voice, elapsed, from, ran));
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
  const a = originOf(child, from, true);
  if (a === Infinity) return null;
  const b = originOf(child, to, true);
  const start = ownTimeFor(owner, child.start);
  const first = elapsedAt(owner, a);
  // A child standing still short of it dates nothing more until its clock moves.
  const last = b === Infinity ? ownTimeFor(owner, child.anchorNow) : elapsedAt(owner, b);
  // Through mix time and back, each can round to the far side of the write it was made at.
  return [shortOf(Math.min(first, last, start)), past(Math.max(first, last, start))];
}

/** The mix times a ramp of a voice's clocks turned it around: each its owners took it through the turn, either way. */
export function turnsOf<I, O>(voice: Voice<I, O>): number[] {
  const { stints, owner } = voice;
  const out: number[] = [];
  const all = stints ?? [voice];
  for (let i = 0; i < all.length; i++) {
    const s = all[i] as Clock;
    const clock: Clock = stints === null ? voice : clockOf(voice, s as Stint);
    const { ramp } = clock;
    if (ramp === null || !turnsAround(ramp)) continue;
    const t = rampTurn(clock, ramp);
    // Until one written later applies from before the turn: one from the turn on turns there too.
    const since = stints === null ? -Infinity : (s as Stint).since;
    let until = Number.POSITIVE_INFINITY;
    for (let j = i + 1; stints !== null && j < stints.length; j++) {
      const later = stints[j] as Stint;
      if (later.from < t) {
        until = later.since;
        break;
      }
    }
    if (owner === null) {
      if (t < until) out.push(t);
    } else takenThrough(owner, t, since, until, false, (at) => out.push(at));
  }
  return out;
}

/**
 * Calls `each` with every mix time from `from` and before `until` that `owner` takes what it holds
 * through its local time `t`, either way; with `edge`, where something applies from `t` on.
 */
function takenThrough<I, O>(
  owner: Voice<I, O>,
  t: number,
  from: number,
  until: number,
  edge: boolean,
  each: (at: number) => void,
): void {
  for (const way of [1, -1]) {
    const leaves = edge && way < 0;
    const own = ownTimeFor(owner, t, way < 0 !== leaves);
    for (let lo = from; ; ) {
      const at = search(owner, own, way, lo, until, FIRST, Infinity, leaves);
      if (!(at < until)) break;
      each(at);
      lo = past(at);
    }
  }
}

/** The mix times from `from` and before `to` a voice's owner takes it through its start, either way. */
export function startsBetween<I, O>(voice: Voice<I, O>, from: number, to: number): number[] {
  const out: number[] = [];
  if (voice.owner !== null)
    takenThrough(voice.owner, voice.start, from, to, true, (at) => out.push(at));
  return out;
}

/** A mix time a voice's clock changed. */
export interface Change {
  readonly at: number;
  /** Whether a seek was made then. */
  readonly bySeek: boolean;
  /** Whether its owners took it onto another of its clocks there, which reads something else. */
  readonly jumped: boolean;
  /** When it was written among those made at one mix time: see `Stint.order`. Absent for one nothing wrote. */
  readonly order?: number;
  /** Whether it is a seek that rebuilt the voice's state. */
  readonly rebuilt?: boolean;
}

/** Whether the seek that made one of a voice's stints rebuilt its state. */
export function rebuiltBy<I, O>(voice: Voice<I, O>, s: Stint): boolean {
  const order = orderOf(s);
  const t = voice.owner === null ? s.since : ownerReadingAt(voice.owner, s.since, order);
  const was = inForce(voice.stints as readonly Stint[], t, s.since, order - 1);
  return rebuildsOf(voice, s) !== rebuildsOf(voice, was);
}

/**
 * Every mix time a voice's clock changes: where one was written, where a ramp turns it, and where its
 * owners take it back or forward onto another of those it was given. In no order.
 */
export function changesOf<I, O>(voice: Voice<I, O>): Change[] {
  const { stints, owner } = voice;
  const out: Change[] = turnsOf(voice).map((at) => ({ at, bySeek: false, jumped: false }));
  if (stints === null) return out;
  for (const s of stints) {
    if (!Number.isFinite(s.since)) continue;
    const bySeek = soughtThen(s);
    const rebuilt = bySeek && rebuiltBy(voice, s);
    out.push({ at: s.since, bySeek, jumped: false, order: orderOf(s), rebuilt });
  }
  if (owner === null) return out;
  const last = ranOnFrom(owner);
  for (let i = 1; i < stints.length; i++) {
    const { from, since } = stints[i] as Stint;
    // One written once its owners only run on is never left but by a write.
    if (!Number.isFinite(from) || since > last) continue;
    let until = Number.POSITIVE_INFINITY;
    for (let j = i + 1; j < stints.length; j++) {
      const later = stints[j] as Stint;
      if (later.from > from) continue;
      until = later.since;
      break;
    }
    const below = stints[nextBelow(stints, i)];
    const left = below === undefined ? Number.NaN : elapsedWith(clockOf(voice, below), from);
    const lands = elapsedWith(clockOf(voice, stints[i] as Stint), from);
    const jumped = Math.abs(left - lands) > 1e-6 * Math.max(1, Math.abs(lands));
    takenThrough(owner, from, past(since), until, true, (at) =>
      out.push({ at, bySeek: false, jumped }),
    );
  }
  return out;
}

/** A mix time from which a voice's clock, and each above it, only runs on: -Infinity for always, Infinity for none known. */
export function ranOnFrom<I, O>(voice: Voice<I, O>, from = -Infinity): number {
  const above = voice.owner === null ? -Infinity : ranOnFrom(voice.owner, from);
  const stints = voice.stints;
  for (let i = (stints?.length ?? 1) - 1; i >= 0; i--) {
    if (above <= from && (stints?.[i + 1]?.since ?? Infinity) <= from) break;
    const s = stints?.[i];
    const { rate, ramp } = s === undefined ? voice : clockOf(voice, s);
    const back = ramp === null ? rate < 0 : ramp.from < 0 || ramp.to < 0;
    if (!back && s?.sought !== true) continue;
    // Its owners can take it onto this one again.
    if (above > -Infinity) return Infinity;
    return back ? (stints?.[i + 1]?.since ?? Infinity) : (s as Stint).since;
  }
  return above;
}

/**
 * The mix time by `now` a voice's clock last got past `elapsed`, since a seek rebuilt its records: where
 * a subject `elapsed` into it steps to when held after its last pass. A seek past it counts when it was made. A clock
 * never short of it is dated as `originOf` has it, and one yet to reach it answers when it will.
 */
export function endReached<I, O>(voice: Voice<I, O>, elapsed: number, now: number): number {
  const { rebuiltAt } = voice;
  // Held at it by a remap, it steps until its clock moves on.
  const ran = search(voice, elapsed, 1, rebuiltAt, now, LAST_ARRIVED, -Infinity, true);
  const at = lastJump(voice, elapsed, Math.max(ran, rebuiltAt), now, 1);
  return ran > -Infinity || at > rebuiltAt ? at : originOf(voice, elapsed, true);
}
