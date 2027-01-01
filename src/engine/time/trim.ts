import { arcBoundaries, datesAtRelease } from '../marks/arcs.js';
import { markElapsed, markStart } from '../marks/marks.js';
import type { Voice } from '../voice/voice.js';
import { type Clock, elapsedWith, rampTurn, turnsAround } from './clock.js';
import { LIMIT, MOST } from './limits.js';
import {
  arrivesFrom,
  type Change,
  changesOf,
  clockVisible,
  forwardMarkFrom,
  jumpsThrough,
  openedAt,
  ownerZone,
  past,
  rebuiltBy,
  shortOf,
  startsBetween,
} from './map.js';
import { heldAt, ownerReadingAt } from './origin.js';
import { descendants } from './owner.js';
import { startOf } from './place.js';
import { markedStart } from './started.js';
import { type Before, nextBelow, orderOf, type Stint, soughtThen, stintCount } from './stints.js';

/** A stretch of elapsed time, its ends included. */
type Zone = [from: number, to: number];

/**
 * A stretch of play on one stint: its owner's clock ran from `a` to `b`, and its own read `first` to
 * `last`, between `low` and `peak`.
 */
interface Leg {
  /** Where in the list its stint is. */
  readonly on: number;
  /** Where in the list the last stint written by then is. */
  readonly in: number;
  /** The mix time it began, and the latest it could have ended. */
  readonly at: number;
  readonly to: number;
  readonly a: number;
  readonly b: number;
  readonly first: number;
  readonly last: number;
  readonly low: number;
  readonly peak: number;
  /** Whether a seek, its own or an owner's, put it where it begins. */
  readonly landed: boolean;
  /** Whether that seek rebuilt its state. */
  readonly rebuilt: boolean;
  /** A seek landed while an owner was closed. True if it rebuilt the state. */
  readonly hiddenSeek?: boolean | undefined;
}

/** The elapsed times a stint dates: past `base`, up to `peak`. */
interface Answer {
  readonly on: number;
  readonly base: number;
  peak: number;
  /** For one a seek back began on, which a record of any time past `base` starts over from. */
  readonly reset?: true;
}

/**
 * Elapsed times read by when the clock last went through them, forward in mix time for a `way` of 1
 * and back for -1: what `endReached`, `lastRunBack` and `crossing` are asked of a voice.
 */
interface Ask {
  readonly way: 1 | -1;
  /** In order and apart. */
  readonly zones: Zone[];
  /** Whether being taken past one by a seek counts as going through it. */
  readonly jumps: boolean;
  /** Whether nothing before the voice's last seek is looked at. */
  readonly sinceSeek: boolean;
  readonly first?: boolean;
  /** Mix time from which the crossing is read, if this ask starts partway through play. */
  readonly from?: number;
}

/** A stretch of an ask's times, and which leg last went through it; -1 for none. */
interface Passed {
  readonly from: number;
  readonly to: number;
  readonly leg: number;
}

/** An ask, and what answers it now and at the first leg past the stints let go of, both in order. */
interface Asked {
  readonly ask: Ask;
  readonly now: readonly Passed[];
  readonly cut: readonly Passed[];
}

/** What a clock read as it ran on. */
type Run = Pick<Leg, 'first' | 'last' | 'low' | 'peak'>;

/** Whether reading `runs` in place of what was played up to a leg would answer an ask that leg does not. */
type Misread = (runs: readonly Run[], from: number, to: number) => boolean;

/**
 * What a voice keeps of its first `count` stints as it lets go of the rest: those that date an elapsed
 * time, for a record that counts from the voice's first reading or for a stateful one since the last
 * rebuild and seek back, those it last went through an end or a mark on, and those a seek back within
 * history can put it on. Each run of others it played through becomes one stint that reads what the
 * first began at and the last ended at.
 *
 * Past `MOST`, neighbors are joined, so a voice whose rate is written every frame keeps no more the
 * longer it plays: docs/decisions.md says what that gives up.
 */
export function trimmed<I, O>(
  voice: Voice<I, O>,
  stints: readonly Stint[],
  count: number,
): Stint[] {
  const whole = stints.slice(0, count);
  const opened = openedAt(voice);
  if (!Number.isFinite(opened)) return whole;
  // The earliest rebuild a seek back within history could return to.
  const rebuiltAt = (voice.log?.[0] ?? voice).rebuiltAt ?? Number.NEGATIVE_INFINITY;
  const ending = new Set<number>();
  const legs = legsOf(voice, stints, opened, ending);
  // What it reads now, and what it read when the last of these was in force, where a seek back can go.
  const later = legs.findIndex((leg) => leg.in >= count);
  const played = later < 0 ? legs.length : later;
  const { answers, reached } = dating(legs, rebuiltAt, played);
  const marks = marksOf(voice);
  const asked = asksOf(voice, marks.at).map((ask): Asked => {
    const cut = passes(voice, legs, played, stints, ask, rebuiltAt, ending);
    // Only an owner takes a voice onto one of these once it was given all of them.
    if (voice.owner === null) return { ask, now: cut, cut };
    return { ask, now: passes(voice, legs, legs.length, stints, ask, rebuiltAt, ending), cut };
  });
  const misread: Misread = (runs, from, to) =>
    misreads(asked, legs, stints, played, runs, from, to);
  // The lowest it read, which says which pass its marks are read in once it turns forward.
  if (marks.startedBack) {
    let lowest: Leg | undefined;
    for (const leg of legs) {
      const forward = wayOf(leg, 1);
      if (forward !== null) {
        if (forward[0] < leg.first && leg.low < (lowest?.low ?? Infinity)) lowest = leg;
        ending.add(leg.on);
        break;
      }
      if (leg.low < (lowest?.low ?? Infinity)) lowest = leg;
    }
    if (lowest !== undefined) ending.add(lowest.on);
  }
  if (voice.holding !== null) startsOn(voice, legs, ending);
  const needed = new Array<boolean>(stints.length).fill(false);
  needed[0] = true;
  for (const { on } of answers) needed[on] = true;
  for (const on of ending) needed[on] = true;
  const held = heldBy(voice, stints, count);
  for (const i of held) needed[i] = true;

  const items = thinned(stints, count, legs, needed, reached, rebuiltAt, misread);
  if (items.length <= MOST) return items.map(({ stint }) => stint);
  const zones = zonesOf(voice);
  const dates = new Set([...ending, ...held]);
  for (const { on, base, peak } of answers) if (within(zones, base, peak)) dates.add(on);
  let out = joined(items, MOST, dates, count, misread);
  if (out.length > LIMIT) {
    let essential = boundaries(out, dates, misread);
    if (essential.size > LIMIT) {
      // The dates and the clocks that bound them exceed the hard limit by themselves.
      out = joined(out, LIMIT, held, count, misread);
      essential = boundaries(out, dates, misread);
    }
    const keeps = new Set<number>([0]);
    for (let i = 1; i < out.length; i++) if (held.has((out[i] as Item).first)) keeps.add(i);
    for (let i = out.length - 1; i > 0 && keeps.size < LIMIT; i--)
      if (essential.has(i)) keeps.add(i);
    for (let i = out.length - 1; i > 0 && keeps.size < LIMIT; i--) keeps.add(i);
    out = out.filter((_, i) => keeps.has(i));
  }
  return out.map(({ stint }) => stint);
}

/** Adds to `pinned` the stints a voice ran on as what it holds, at any depth, played its start. */
function startsOn<I, O>(voice: Voice<I, O>, legs: readonly Leg[], pinned: Set<number>): void {
  descendants(voice, (child) => {
    if (!Number.isFinite(child.begunSeq)) return;
    const at = markedStart(child);
    // Within rounding of the end of one, a search can find it on either.
    for (const leg of legs) if (leg.at <= past(at) && leg.to >= shortOf(at)) pinned.add(leg.on);
  });
}

/** The local time a voice stood at; -Infinity where its owner had yet to start, or had run back out of its start. */
function localAt<I, O>(voice: Voice<I, O>, at: number, before: Before): number {
  const t = voice.owner === null ? at : heldAt(voice, ownerReadingAt(voice.owner, at, before));
  return clockVisible(voice, t) ? t : -Infinity;
}

/** A mix time an owner's clock changed, or the one above it took it through its start. */
interface Break extends Change {
  readonly edge: boolean;
}

/**
 * The local time a voice stood at just before mix time `at`, or with `after` just after it, where
 * `breaks` from `next` on have those made then. Which of the two a clock reads at the very time it
 * jumps depends on the way it was taken there, so it is read a moment to that side.
 */
function beside<I, O>(
  voice: Voice<I, O>,
  breaks: readonly Break[],
  next: number,
  at: number,
  after: boolean,
): number {
  let jumped = false;
  let edge = false;
  for (let k = next; k < breaks.length && (breaks[k] as Break).at <= past(at); k++) {
    jumped ||= (breaks[k] as Break).jumped;
    edge ||= (breaks[k] as Break).edge;
  }
  const t = jumped ? Number.NEGATIVE_INFINITY : localAt(voice, at, !after);
  if (Number.isFinite(t) && !edge) return t;
  const near = localAt(voice, after ? past(at) : shortOf(at), !after);
  return Number.isFinite(near) && Number.isFinite(t) ? t : near;
}

/** What a voice played since it opened at `opened`, in order; nothing while an owner of its was closed. */
function legsOf<I, O>(
  voice: Voice<I, O>,
  stints: readonly Stint[],
  opened: number,
  closing: Set<number>,
): Leg[] {
  const legs: Leg[] = [];
  const breaks = breaksOf(voice, opened, (stints[stints.length - 1] as Stint).since);
  let next = 0;
  let hiddenSeek: boolean | undefined;
  const remember = (at: number, landed: boolean, rebuilt: boolean) => {
    if (at === Number.NEGATIVE_INFINITY && landed) hiddenSeek = (hiddenSeek ?? false) || rebuilt;
  };
  const reopen = (first: number) => {
    if (hiddenSeek === undefined || first >= legs.length) return;
    legs[first] = { ...(legs[first] as Leg), hiddenSeek };
    hiddenSeek = undefined;
  };
  // Where the write of `order` left it, which another made at the same mix time took it on from.
  const moment = (i: number, at: number, order: number, landed: boolean, rebuilt: boolean) => {
    const t = localAt(voice, at, order);
    remember(t, landed, rebuilt);
    if (Number.isFinite(t)) {
      const first = legs.length;
      legs.push(legOn(stints, covering(stints, i, t), i, at, at, t, t, landed, rebuilt));
      reopen(first);
    }
  };
  for (let i = 0; i < stints.length; i++) {
    const { since, from } = stints[i] as Stint;
    const order = orderOf(stints[i] as Stint);
    const sought = soughtThen(stints[i] as Stint);
    const rebuilt = sought && rebuiltBy(voice, stints[i] as Stint);
    const to = (stints[i + 1] as Stint | undefined)?.since ?? since;
    if (to < opened) continue;
    let at = Math.max(since, opened);
    // Those made as it began, or within rounding of that, are its own as well as the last one's.
    while (next > 0 && (breaks[next - 1] as Break).at >= shortOf(at)) next--;
    while (next < breaks.length && (breaks[next] as Break).at < shortOf(at)) next++;
    // Its owners' seeks made then, those between the write before this one and this among them.
    const prior = stints[i - 1];
    const least = prior?.since === since ? orderOf(prior) : Number.NEGATIVE_INFINITY;
    if (at === since)
      for (const seek of seeksAt(breaks, next, since))
        if (seek.order > least && seek.order < order)
          moment(i - 1, since, seek.order, true, seek.rebuilt);
    if (!(to > since)) {
      // One of several writes at one time, read for that moment where it applied there.
      const t = localAt(voice, since, order);
      remember(t, sought, rebuilt);
      if (Number.isFinite(t) && from <= t) {
        const first = legs.length;
        legs.push(legOn(stints, i, i, since, since, t, t, sought, rebuilt));
        reopen(first);
      }
      continue;
    }
    // An owner's seek made as it begins puts it there as well as its own does.
    let seeks = seeksAt(breaks, next, at);
    if (at === since) {
      seeks = seeks.filter((seek) => seek.order > order);
      if (seeks.length > 0) moment(i, at, order, sought, rebuilt);
    }
    let landed = seeks.length > 0 || (sought && at === since);
    let fresh = seeks[seeks.length - 1]?.rebuilt ?? (at === since && rebuilt);
    for (;;) {
      for (const seek of seeks.slice(0, -1)) moment(i, at, seek.order, true, seek.rebuilt);
      const a = beside(voice, breaks, next, at, true);
      const then = localAt(voice, at, false);
      remember(then, landed, fresh);
      const first = legs.length;
      if (landed && Number.isFinite(then) && then !== a) {
        // It landed there for that moment, and was taken on from it at once.
        legs.push(legOn(stints, covering(stints, i, then), i, at, at, then, then, true, fresh));
        landed = false;
        fresh = false;
      }
      while (next < breaks.length && (breaks[next] as Break).at <= past(at)) next++;
      const cut = breaks[next];
      const until = cut !== undefined && cut.at < to ? cut.at : to;
      const b = beside(voice, breaks, next, until, false);
      if (Number.isFinite(a) && Number.isFinite(b)) {
        across(legs, stints, i, at, until, a, b, landed, fresh);
        // A backward search for a child's reading can end at this owner's closing edge,
        // even when its own clock did not pass that reading.
        if (voice.holding !== null && a > b && b <= past(voice.start))
          closing.add((legs[legs.length - 1] as Leg).on);
      }
      reopen(first);
      if (until === to) break;
      at = until;
      seeks = seeksAt(breaks, next, at);
      landed = seeks.length > 0;
      fresh = seeks[seeks.length - 1]?.rebuilt ?? false;
    }
  }
  return legs;
}

/** An owner's seek, as the order it was made in and whether it rebuilt its state. */
interface Seek {
  readonly order: number;
  readonly rebuilt: boolean;
}

const NONE: readonly Seek[] = [];

/** The owners' seeks, of `breaks` from `next` on, made at mix time `at`, in the order they were made. */
function seeksAt(breaks: readonly Break[], next: number, at: number): readonly Seek[] {
  let out: Seek[] | null = null;
  for (let k = next; k < breaks.length && (breaks[k] as Break).at <= at; k++) {
    const { at: made, bySeek, order = 0, rebuilt = false } = breaks[k] as Break;
    if (made !== at || !bySeek) continue;
    out ??= [];
    out.push({ order, rebuilt });
  }
  return out ?? NONE;
}

/** Adds what the first `i + 1` stints read as their owner's clock ran from `a` to `b`. */
function across(
  legs: Leg[],
  stints: readonly Stint[],
  i: number,
  at: number,
  to: number,
  a: number,
  b: number,
  landed: boolean,
  rebuilt: boolean,
): void {
  let t = a;
  let first = landed;
  for (let on = covering(stints, i, t); ; ) {
    let end = b;
    let then = -1;
    if (b > t) {
      for (let j = on + 1; j <= i; j++) {
        const { from } = stints[j] as Stint;
        if (from > t && from <= end) {
          end = from;
          then = j;
        }
      }
    } else if (b < (stints[on] as Stint).from && on > 0) {
      end = (stints[on] as Stint).from;
      then = on - 1;
      while (then > 0 && !((stints[then] as Stint).from < end)) then--;
    }
    legs.push(legOn(stints, on, i, at, to, t, end, first, first && rebuilt));
    if (then < 0) return;
    first = false;
    t = end;
    on = then;
  }
}

/** Where the newest of the first `i + 1` stints that applies at `t` is; the oldest before them all. */
function covering(stints: readonly Stint[], i: number, t: number): number {
  let k = i;
  while (k > 0 && !(t >= (stints[k] as Stint).from)) k--;
  return k;
}

function legOn(
  stints: readonly Stint[],
  on: number,
  within: number,
  at: number,
  to: number,
  a: number,
  b: number,
  landed: boolean,
  rebuilt: boolean,
): Leg {
  return { on, in: within, at, to, a, b, landed, rebuilt, ...rangeOf(stints[on] as Stint, a, b) };
}

/** What a clock read from `a` to `b`, either way round. */
function rangeOf(c: Clock, a: number, b: number): Pick<Leg, 'first' | 'last' | 'low' | 'peak'> {
  const first = elapsedWith(c, a);
  const last = elapsedWith(c, b);
  let low = Math.min(first, last);
  let peak = Math.max(first, last);
  const r = c.ramp;
  if (r !== null && turnsAround(r)) {
    const turn = rampTurn(c, r);
    if (turn > Math.min(a, b) && turn < Math.max(a, b)) {
      const e = elapsedWith(c, turn);
      low = Math.min(low, e);
      peak = Math.max(peak, e);
    }
  }
  return { first, last, low, peak };
}

/**
 * When a voice's owners' clocks changed, and from mix time `from` to `to` when one was taken through
 * its start, in order.
 */
function breaksOf<I, O>(voice: Voice<I, O>, from: number, to: number): Break[] {
  const out: Break[] = [];
  if (voice.holding !== null)
    for (const at of startsBetween(voice, from, past(to)))
      out.push({ at, bySeek: false, jumped: false, edge: true });
  for (let o = voice.owner; o !== null; o = o.owner) {
    for (const change of changesOf(o)) out.push({ ...change, edge: false });
    for (const at of startsBetween(o, from, past(to)))
      out.push({ at, bySeek: false, jumped: false, edge: true });
  }
  return out.sort((x, y) => x.at - y.at || (x.order ?? 0) - (y.order ?? 0));
}

/** How far a voice had read as each leg began: in all, and since a rebuild or the last seek back. */
interface Reached {
  readonly most: number[];
  readonly since: number[];
}

/** Which stints date which elapsed times: the first to read each, of all or since a seek back to before it. */
function dating(
  legs: readonly Leg[],
  rebuiltAt: number,
  played: number,
): { answers: Answer[]; reached: Reached } {
  const reached: Reached = { most: [], since: [] };
  const first: Answer[] = [];
  let since: Answer[] = [];
  // Any retained control can still read the answers in force at its time.
  let retained: Answer[] | undefined;
  const date = (answer: Answer) => {
    since.push(answer);
    retained?.push(answer);
  };
  let most = Number.NEGATIVE_INFINITY;
  let reach = Number.NEGATIVE_INFINITY;
  // Of several seeks made as it was rebuilt, those from the one that did it on count.
  const known = legs.some((leg) => leg.at === rebuiltAt && leg.rebuilt);
  for (let i = 0; i < legs.length; i++) {
    if (i === played) retained = boundedResets(since);
    const leg = legs[i] as Leg;
    const { on, peak } = leg;
    reached.most.push(most);
    if (peak > most) {
      first.push({ on, base: most, peak });
      most = peak;
    }
    if (leg.at === rebuiltAt && (leg.rebuilt || !known)) {
      since = [];
      reach = Number.NEGATIVE_INFINITY;
    }
    if (leg.hiddenSeek !== undefined) {
      reach = Number.NEGATIVE_INFINITY;
      since = [];
      if (!leg.hiddenSeek) date({ on, base: reach, peak: Infinity, reset: true });
    }
    if (leg.landed && leg.first < reach) {
      // It reads what lies past here again, so nothing before this dates that.
      while (since.length > 0 && (since[since.length - 1] as Answer).base >= leg.first) since.pop();
      reach = leg.first;
      date({ on, base: reach, peak: Infinity, reset: true });
    }
    reached.since.push(reach);
    if (!counts(leg, rebuiltAt) || !(peak > reach)) continue;
    date({ on, base: reach, peak });
    reach = peak;
  }
  return { answers: first.concat(retained ?? boundedResets(since)), reached };
}

/** The times each reset still dates after the later resets that already stood. */
function boundedResets(since: readonly Answer[]): Answer[] {
  let next = Infinity;
  const answers = since.slice();
  for (let i = since.length - 1; i >= 0; i--) {
    const answer = since[i] as Answer;
    if (answer.reset !== true) continue;
    answers[i] = { ...answer, peak: next };
    next = answer.base;
  }
  return answers;
}

/** Whether a leg was played since the records were rebuilt. */
function counts(leg: Leg, rebuiltAt: number): boolean {
  return leg.at >= rebuiltAt || leg.to > rebuiltAt;
}

/** End crossings kept for an after freeze or for a step to a held last frame. */
function endsOf<I, O>(voice: Voice<I, O>): Zone | null {
  const { span, soonest, latest } = voice;
  if ((!voice.freezesAfter && voice.patch.step === undefined) || !Number.isFinite(span))
    return null;
  return [span + Math.min(0, soonest), span + latest];
}

/** The times a voice is read by when its clock last went through them, by every reader that asks so. */
function asksOf<I, O>(voice: Voice<I, O>, marks: number[]): Ask[] {
  const { span, soonest, latest, arc } = voice;
  const asks: Ask[] = [];
  const add = (way: 1 | -1, zones: Zone[], how: { jumps?: boolean; sinceSeek?: boolean } = {}) => {
    const real = zones.filter(([from, to]) => Number.isFinite(from) && Number.isFinite(to));
    if (real.length > 0)
      asks.push({ way, zones: apart(real), jumps: false, sinceSeek: false, ...how });
  };
  // Where its subjects step to their last frames, as `endReached` reads them.
  const ends = endsOf(voice);
  if (ends !== null) add(1, [ends], { jumps: true });
  const owned = voice.owner !== null;
  // `ranBackTo` steps subjects back to their first frames; `leftUnstarted` dates a waiting child's
  // departure when its owner runs back out of its opening.
  const back: Zone[] = [];
  if (!voice.beginless && voice.patch.step !== undefined) back.push([Math.min(0, soonest), latest]);
  if (voice.holding !== null) back.push([0, 0]);
  if (back.length > 0) add(-1, back, { jumps: owned, sinceSeek: !owned });
  // Its marks, once it has turned forward from running back, and where it coasts and its arc ends.
  if (marks.length > 0)
    asks.push({
      way: 1,
      zones: apart(marks.map((e) => [e, e])),
      jumps: false,
      sinceSeek: false,
      first: true,
    });
  const through: Zone[] = [];
  if (voice.holding === null && voice.fitting === null) {
    through.push([span + latest, span + latest]);
    if (!voice.beginless) add(-1, [[soonest, soonest]]);
  }
  if (arc !== null) {
    const end = arc.enter + voice.hold + arc.exit;
    through.push([end, end]);
    // `leavesAt` can still read the first backward crossing while it dates the arc's marks.
    asks.push({ way: -1, zones: [[0, 0]], jumps: false, sinceSeek: false, first: true });
    if (voice.released !== null) {
      for (const [edge, held] of arcBoundaries(arc, voice.hold)) {
        if (!held || !Number.isFinite(edge) || datesAtRelease(voice, edge)) continue;
        asks.push({
          way: 1,
          zones: [[edge, edge]],
          jumps: true,
          sinceSeek: false,
          first: true,
          from: forwardMarkFrom(voice, edge, voice.released.at),
        });
      }
    }
  }
  add(1, through);
  return asks;
}

/** The elapsed times a run went through one way, where it did, by as many turns as a ramp makes. */
function wayOf({ first, last, low, peak }: Run, way: 1 | -1): Zone | null {
  const turn = peak > Math.max(first, last) ? peak : low < Math.min(first, last) ? low : last;
  if ((turn - first) * way > 0) return way > 0 ? [first, turn] : [turn, first];
  if ((last - turn) * way > 0) return way > 0 ? [turn, last] : [last, turn];
  return null;
}

/** A seek's arrival range, leaving a rounded departure for the leg that actually reached it. */
function jumpRange(left: number, landed: number, way: number): Zone | null {
  const from = way > 0 ? past(left) : shortOf(left);
  if (!jumpsThrough(left, landed, from, way)) return null;
  return way > 0 ? [from, landed] : [landed, from];
}

/**
 * Which of the first `count` legs last went through each of an ask's times, its stints added to
 * `pinned`: those it ran on, and the two a seek took it between.
 */
function passes<I, O>(
  voice: Voice<I, O>,
  legs: readonly Leg[],
  count: number,
  stints: readonly Stint[],
  { way, zones, jumps, sinceSeek, first, from = -Infinity }: Ask,
  rebuiltAt: number,
  pinned: Set<number>,
): Passed[] {
  const open = zones.map(([from, to]): Zone => [from, to]);
  const out: Passed[] = [];
  const take = (from: number, to: number, slack: number, leg: number, on: readonly number[]) => {
    let i = firstPast(open, from - slack);
    // Within rounding of an end of it, this can be what a search finds, or can not be.
    if (i < open.length && (open[i] as Zone)[0] <= to + slack) for (const k of on) pinned.add(k);
    for (; i < open.length && (open[i] as Zone)[0] <= to; ) {
      const [a, b] = open[i] as Zone;
      if (b < from) {
        i++;
        continue;
      }
      out.push({ from: Math.max(a, from), to: Math.min(b, to), leg });
      const left: Zone[] = [];
      if (a < from) left.push([a, from]);
      if (b > to) left.push([to, b]);
      open.splice(i, 1, ...left);
      i += left.length;
    }
  };
  for (let n = 0; n < count && open.length > 0; n++) {
    const i = first ? n : count - 1 - n;
    let leg = legs[i] as Leg;
    // A seek at the bound can itself be what restarted this crossing search.
    if (from !== -Infinity && leg.at <= past(from) && leg.to >= shortOf(from)) pinned.add(leg.on);
    if (leg.to < from || (leg.to === from && leg.at < from)) continue;
    if (leg.at < from) {
      const local = localAt(voice, from, true);
      // Where an owner's passage spans several of our clocks, clip each piece at the same date.
      if (leg.a <= leg.b ? local > leg.b : local < leg.b) continue;
      const a = leg.a <= leg.b ? Math.max(leg.a, local) : Math.min(leg.a, local);
      leg = { ...leg, at: from, a, ...rangeOf(stints[leg.on] as Stint, a, leg.b), landed: false };
    }
    if (!counts(leg, rebuiltAt)) {
      if (first) continue;
      break;
    }
    const prior = (legs[i] as Leg).at >= from ? legs[i - 1] : undefined;
    const sought = (legs[i] as Leg).at >= from && (stints[leg.on] as Stint).sought;
    // How far it reads within rounding of the time it was left.
    const slope = leg.b === leg.a ? 0 : (leg.last - leg.first) / (leg.b - leg.a);
    const slack = 1e-9 * (Math.max(1, Math.abs(leg.a), Math.abs(leg.b)) * Math.abs(slope) + 1);
    // Most are clear of all that is left.
    const least = (open[0] as Zone)[0] - slack;
    const most = (open[open.length - 1] as Zone)[1] + slack;
    const was = jumps && prior !== undefined ? prior.last : leg.first;
    if (
      !(sinceSeek && sought) &&
      (Math.max(leg.peak, was) < least || Math.min(leg.low, was) > most)
    )
      continue;
    const ran = wayOf(leg, way);
    const over = prior === undefined ? 0 : (leg.first - prior.last) * way;
    if (ran !== null) {
      // Sought back to just there, it was already past it.
      if (jumps && sought && prior !== undefined && !arrivesFrom(prior.last, leg.first, way)) {
        if (way > 0 && ran[0] === leg.first) ran[0] = past(ran[0]);
        if (way < 0 && ran[1] === leg.first) ran[1] = shortOf(ran[1]);
      }
      if (ran[0] <= ran[1]) take(ran[0], ran[1], slack, i, [leg.on]);
    }
    if (sinceSeek && sought) {
      pinned.add(leg.on);
      break;
    }
    if (!jumps || prior === undefined || !(over > 0) || !counts(prior, rebuiltAt)) continue;
    if (!leg.landed && !sought && !(stints[prior.on] as Stint).sought) continue;
    const left = prior.last;
    const edge = open[firstPast(open, shortOf(left))];
    if (edge !== undefined && edge[0] <= past(left)) {
      pinned.add(prior.on);
      pinned.add(leg.on);
    }
    const jumped = jumpRange(left, leg.first, way);
    if (jumped !== null) take(jumped[0], jumped[1], 0, i, [prior.on, leg.on]);
  }
  for (const [from, to] of open) out.push({ from, to, leg: -1 });
  return out.sort((x, y) => x.from - y.from || x.to - y.to);
}

/** Whether an ask's times between `from` and `to` were last gone through before the leg at `leg`. */
function misdated(
  passed: readonly Passed[],
  from: number,
  to: number,
  leg: number,
  first = false,
): boolean {
  let lo = 0;
  let hi = passed.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((passed[mid] as Passed).to < from) lo = mid + 1;
    else hi = mid;
  }
  for (; lo < passed.length && (passed[lo] as Passed).from <= to; lo++) {
    const p = passed[lo] as Passed;
    // A stretch that only touches this one is read from its own side.
    const displaced = first ? p.leg < 0 || p.leg >= leg : p.leg < leg;
    if (displaced && (p.from === p.to || (p.from < to && p.to > from))) return true;
  }
  return false;
}

/**
 * Whether `runs`, the last of them last, read in place of the legs from `from` to `to`, would go
 * through a time an ask has last gone through before them, or have the seek after them do so.
 */
function misreads(
  asked: readonly Asked[],
  legs: readonly Leg[],
  stints: readonly Stint[],
  played: number,
  runs: readonly Run[],
  from: number,
  to: number,
): boolean {
  const next = legs[to + 1];
  const { last } = runs[runs.length - 1] as Run;
  const nextStint = next === undefined ? undefined : stints[next.on];
  const lands = next !== undefined && (next.landed || nextStint?.sought === true);
  const below =
    nextStint?.sought === true && next !== undefined && next.a === nextStint.from
      ? stints[nextBelow(stints, next.on)]
      : undefined;
  const left =
    below === undefined || nextStint === undefined ? undefined : elapsedWith(below, nextStint.from);
  const lastLeg = legs[to] as Leg;
  for (const { ask, now, cut } of asked) {
    const { way, jumps } = ask;
    const bound = ask.from ?? -Infinity;
    if (lastLeg.to > bound || lastLeg.at >= bound) {
      for (const run of runs) {
        const ran = wayOf(run, way);
        if (ran === null) continue;
        // One that stops within rounding of a time would be found to have got there.
        if (misdated(from < played ? cut : now, shortOf(ran[0]), past(ran[1]), from, ask.first))
          return true;
      }
    }
    if (!jumps || !lands || next.at < bound) continue;
    if (left !== undefined) {
      const ran = wayOf(next, way);
      const edge = next.first;
      const zone = ask.zones[firstPast(ask.zones, shortOf(edge))];
      if (
        ran !== null &&
        ran[way > 0 ? 0 : 1] === edge &&
        zone !== undefined &&
        zone[0] <= past(edge) &&
        arrivesFrom(left, edge, way) !== arrivesFrom(last, edge, way)
      )
        return true;
    }
    const range = jumpRange(last, next.first, way);
    const passed = to + 1 < played ? cut : now;
    if (range !== null && misdated(passed, range[0], range[1], to + 1, ask.first)) return true;
  }
  return false;
}

/**
 * Of the first `count` stints, those a voice runs on now or did at a control its history keeps, and
 * those its owner had yet to bring it to then, which nothing written by then hid.
 */
function heldBy<I, O>(voice: Voice<I, O>, stints: readonly Stint[], count: number): Set<number> {
  const held = new Set<number>();
  if (voice.owner === null) return held;
  let given = -1;
  // The lowest local time one run on applies from, of the controls that had been given as many.
  let least = Infinity;
  const ahead = () => {
    if (least === Infinity) return;
    let k = numbered(stints, given - 1);
    for (; k >= 0 && (stints[k] as Stint).from > least; k = nextBelow(stints, k))
      if (k < count) held.add(k);
  };
  const add = (had: number | undefined, stint: number | undefined) => {
    if (had === undefined || stint === undefined) return;
    if (had !== given) {
      ahead();
      given = had;
      least = Infinity;
    }
    const on = numbered(stints, stint);
    if (on < 0 || on >= count || (stints[on] as Stint).n !== stint) return;
    held.add(on);
    least = Math.min(least, (stints[on] as Stint).from);
  };
  for (const c of voice.log ?? []) add(c.given, c.stint);
  add(stintCount(stints), voice.stint);
  ahead();
  return held;
}

/** Where in a list the last stint numbered no more than `n` is; -1 for none. */
function numbered(stints: readonly Stint[], n: number): number {
  let lo = 0;
  let hi = stints.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((stints[mid] as Stint).n <= n) lo = mid + 1;
    else hi = mid;
  }
  return lo - 1;
}

/** A stint as it is kept, and what it was played through as, where its owner's clock only ran on. */
interface Item {
  readonly stint: Stint;
  /** Where in the list the first it stands for is, and the last. */
  readonly first: number;
  readonly last: number;
  readonly leg: Pick<Leg, 'a' | 'b' | 'first' | 'last' | 'peak'> | null;
  /** The first and last of the legs it was played through. */
  readonly legs: readonly [first: number, last: number];
  readonly needed: boolean;
}

/** The first `count` stints less those not `needed`: let go of where those kept read no further there, else run together. */
function thinned(
  stints: readonly Stint[],
  count: number,
  legs: readonly Leg[],
  needed: readonly boolean[],
  reached: Reached,
  rebuiltAt: number,
  misread: Misread,
): Item[] {
  const played: number[][] = Array.from({ length: count }, () => []);
  // The least read after each leg, and the least a seek after it landed on.
  const least = new Array<number>(legs.length);
  const lands = new Array<number>(legs.length);
  let low = Infinity;
  let land = Infinity;
  for (let j = legs.length - 1; j >= 0; j--) {
    const leg = legs[j] as Leg;
    least[j] = low;
    lands[j] = land;
    low = Math.min(low, leg.low);
    if (leg.landed) land = Math.min(land, leg.first);
    if (leg.on < count) (played[leg.on] as number[]).unshift(j);
  }
  const out: Item[] = [];
  const kept: Stint[] = [];
  for (let i = 0; i < count; i++) {
    const { asleep: _, ...stint } = stints[i] as Stint;
    const mine = played[i] as number[];
    const only = mine.length === 1 ? (legs[mine[0] as number] as Leg) : null;
    const leg = only !== null && only.in === i && only.b >= only.a ? only : null;
    const j = mine[0] ?? -1;
    const item = { stint, first: i, last: i, leg, legs: [j, j], needed: needed[i] } as Item;
    if (!needed[i]) {
      const spare = mine.every((j) => {
        const l = legs[j] as Leg;
        const held = replaced(kept, l);
        if (held === null || held.peak > (reached.most[j] as number)) return false;
        if (!counts(l, rebuiltAt)) return true;
        const floor = Math.min(l.low, (l.landed ? lands[j] : least[j]) as number);
        if (held.peak > (reached.since[j] as number) || held.low < floor) return false;
        return !misread(held.runs, j, j);
      });
      if (spare) continue;
      const prior = out[out.length - 1];
      if (
        leg !== null &&
        prior?.leg &&
        !prior.needed &&
        prior.leg.b === leg.a &&
        !misread([straight(prior.leg.first, leg.last)], prior.legs[0], j)
      ) {
        out[out.length - 1] = join(prior, item, false);
        kept[kept.length - 1] = (out[out.length - 1] as Item).stint;
        continue;
      }
    }
    out.push(item);
    kept.push(stint);
  }
  return out;
}

/** Keeps dates and any clock needed to stop a retained clock from reading across the gap. */
function boundaries(
  items: readonly Item[],
  dates: ReadonlySet<number>,
  misread: Misread,
): Set<number> {
  const fixed = new Set<number>([0]);
  let from = 0;
  for (let to = 1; to < items.length; to++) {
    const right = items[to] as Item;
    if (to !== items.length - 1 && !dates.has(right.first)) continue;
    fixed.add(to);
    while (from + 1 < to) {
      const left = items[from] as Item;
      if (
        left.leg !== null &&
        right.stint.from >= left.leg.b &&
        !misread(
          [rangeOf(left.stint, left.leg.b, right.stint.from)],
          left.legs[1] + 1,
          right.legs[0] - 1,
        )
      )
        break;
      fixed.add(++from);
    }
    from = to;
  }
  return fixed;
}

/** What a clock run straight from `first` to `last` reads. */
function straight(first: number, last: number): Run {
  return { first, last, low: Math.min(first, last), peak: Math.max(first, last) };
}

/** What `kept` would read over a leg's stretch, with its own stint gone; null for what can't be said. */
function replaced(
  kept: readonly Stint[],
  { a, b }: Leg,
): { low: number; peak: number; runs: Run[] } | null {
  if (kept.length === 0) return null;
  const runs: Run[] = [];
  const from = Math.min(a, b);
  const to = Math.max(a, b);
  let low = Infinity;
  let peak = Number.NEGATIVE_INFINITY;
  for (let t = to; ; ) {
    const k = covering(kept, kept.length - 1, t);
    const s = kept[k] as Stint;
    const least = Math.max(from, s.from);
    const read = b < a ? rangeOf(s, t, least) : rangeOf(s, least, t);
    runs.push(read);
    low = Math.min(low, read.low);
    peak = Math.max(peak, read.peak);
    if (k === 0 || s.from <= from) return { low, peak, runs: b < a ? runs : runs.reverse() };
    // Just short of where it applies, the one before it does.
    const below = s.from - 1e-9 * Math.max(1, Math.abs(s.from));
    if (!(below < t)) return null;
    t = Math.max(from, below);
  }
}

/**
 * `items` with neighbors joined, the shortest pairs first, until no more than `most` are left: a
 * joined pair runs straight from where the first began to where the second ended, so an origin on it
 * is off by less than the pair lasted. Only neighbors with no stint let go of between them or after
 * them are joined, so a joined clock reads only where the two read. Those in `fixed`, by where they were
 * in the list, stay as they are, as do those `misread` joined; `count` were given in all.
 */
function joined(
  items: Item[],
  most: number,
  fixed: ReadonlySet<number>,
  count: number,
  misread: Misread,
): Item[] {
  let all = items;
  while (all.length > most) {
    const lasts: number[] = [];
    for (let i = 0; i + 1 < all.length; i++) {
      const p = all[i] as Item;
      const q = all[i + 1] as Item;
      const apart =
        p.leg === null ||
        q.leg === null ||
        fixed.has(p.first) ||
        fixed.has(q.first) ||
        // A seek back starts records afresh.
        (q.stint.sought && q.leg.first < p.leg.last) ||
        // A joined clock runs on to where the next kept applies from, so it would read on through
        // a stint let go of between them or after them instead of what that one read.
        q.first !== p.last + 1 ||
        ((all[i + 2] as Item | undefined)?.first ?? count) !== q.last + 1 ||
        q.leg.a !== p.leg.b ||
        misread([straight(p.leg.first, joinedTo(p.leg, q.leg))], p.legs[0], q.legs[1]);
      lasts.push(apart ? Infinity : (q.leg as Leg).b - (p.leg as Leg).a);
    }
    let over = all.length - most;
    const longest = [...lasts].sort((a, b) => a - b)[Math.min(over, lasts.length) - 1] as number;
    const out: Item[] = [];
    for (let i = 0; i < all.length; i++) {
      const last = lasts[i] ?? Infinity;
      if (over > 0 && last < Infinity && last <= longest) {
        out.push(join(all[i] as Item, all[++i] as Item, true));
        over--;
      } else out.push(all[i] as Item);
    }
    if (out.length === all.length) break;
    all = out;
  }
  return all;
}

/** What two neighbors joined read last: the most either did, or what the second ended at where neither read on. */
function joinedTo(p: NonNullable<Item['leg']>, q: NonNullable<Item['leg']>): number {
  const most = Math.max(p.peak, q.peak);
  return most > p.first ? most : q.last;
}

/** Two neighbors as one, straight from where the first began to where the second ended, or with `peak` to the most they read. */
function join(p: Item, q: Item, peak: boolean): Item {
  const from = p.leg as Leg;
  const to = q.leg as Leg;
  const last = peak ? joinedTo(from, to) : to.last;
  const over = to.b - from.a;
  const { clockSince: _, again: __, ...rest } = q.stint;
  const { from: applies, since, n, sought, again } = p.stint;
  return {
    first: p.first,
    last: q.last,
    legs: [p.legs[0], q.legs[1]],
    needed: p.needed || q.needed,
    leg: { a: from.a, b: to.b, first: from.first, last, peak: Math.max(from.first, last) },
    stint: {
      ...rest,
      ...(again && { again }),
      from: applies,
      since,
      n,
      sought,
      anchorNow: from.a,
      anchorElapsed: over > 0 ? from.first : last,
      rate: over > 0 ? (last - from.first) / over : 0,
      ramp: null,
    },
  };
}

/** Whether any of `zones`, in order and apart, meets the times after `from` up to `to`. */
function within(zones: readonly Zone[], from: number, to: number): boolean {
  if (!(to > from)) return false;
  let i = firstPast(zones, from);
  if (i < zones.length && (zones[i] as Zone)[1] === from) i++;
  return i < zones.length && (zones[i] as Zone)[0] <= to;
}

/** Where the first of `zones`, in order, that ends no sooner than `from` is. */
function firstPast(zones: readonly Zone[], from: number): number {
  let lo = 0;
  let hi = zones.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((zones[mid] as Zone)[1] < from) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** The elapsed times of the marks in the first pass of a clock that opened backward. */
function marksOf<I, O>(voice: Voice<I, O>): { at: number[]; startedBack: boolean } {
  const marks = voice.spec.marks;
  const start = marks === undefined ? Number.NaN : startOf(voice, true);
  if (marks === undefined || !Number.isFinite(start)) return { at: [], startedBack: false };
  const { from, startedBack } = markStart(voice, start);
  const at: number[] = [];
  for (const mark of Object.values(marks) as number[]) {
    const e = markElapsed(voice, from, mark);
    if (e !== undefined) at.push(e);
  }
  return { at, startedBack };
}

/**
 * The elapsed times a voice's records and marks are dated at, which a later read must date the same:
 * its subjects' delays, where they freeze, its marks, and its children's own. In order and apart.
 */
function zonesOf<I, O>(voice: Voice<I, O>): Zone[] {
  return apart(zonesIn(voice));
}

/** `zones` in order, those that meet as one. */
function apart(zones: Zone[]): Zone[] {
  const all = zones.sort((a, b) => a[0] - b[0]);
  const out: Zone[] = [];
  for (const z of all) {
    const last = out[out.length - 1];
    if (last !== undefined && z[0] <= last[1]) last[1] = Math.max(last[1], z[1]);
    else out.push(z);
  }
  return out;
}

function zonesIn<I, O>(voice: Voice<I, O>): Zone[] {
  const { soonest, latest, arc } = voice;
  const zones: Zone[] = [[Math.min(0, soonest), latest]];
  const ends = endsOf(voice);
  if (ends !== null) zones.push(ends);
  for (const e of marksOf(voice).at) zones.push([e, e]);
  if (arc !== null)
    for (const at of arcBoundaries(arc, voice.hold).keys())
      if (Number.isFinite(at)) zones.push([at, at]);
  for (const child of voice.holding?.children ?? []) {
    for (const [from, to] of zonesIn(child)) {
      const zone = ownerZone(voice, child, from, to);
      if (zone !== null) zones.push(zone);
    }
  }
  return zones;
}
