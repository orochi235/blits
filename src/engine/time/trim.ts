import { markElapsed, markStart } from '../marks/marks.js';
import type { Voice } from '../voice/voice.js';
import { type Clock, elapsedWith } from './clock.js';
import { LIMIT, MOST } from './limits.js';
import {
  type Change,
  changesOf,
  openedAt,
  ownerZone,
  past,
  shortOf,
  startsBetween,
} from './map.js';
import { ownerReadingAt } from './origin.js';
import { startOf } from './place.js';
import { type Before, orderOf, type Stint, soughtThen } from './stints.js';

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
}

/** The elapsed times a stint dates: past `base`, up to `peak`. */
interface Answer {
  readonly on: number;
  readonly base: number;
  readonly peak: number;
}

/**
 * What a voice keeps of its first `count` stints as it lets go of the rest: those that date an elapsed
 * time, for a record that counts from the voice's first reading or for a stateful one since the last
 * rebuild and seek back, and those an end was last reached from. Each run of others it played through
 * becomes one stint that reads what the first began at and the last ended at.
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
  const legs = legsOf(voice, stints, opened);
  const { answers, reached } = dating(legs, rebuiltAt);
  const zone = endsOf(voice);
  const ending = endings(legs, zone, rebuiltAt);
  // A voice that began running back and turned dates its marks where it last ran forward through them.
  const marked = marksOf(voice);
  if (marked.last) for (const e of marked.at) ending.push(...endings(legs, [e, e], rebuiltAt));
  const needed = new Array<boolean>(stints.length).fill(false);
  needed[0] = true;
  for (const { on } of answers) needed[on] = true;
  for (const on of ending) needed[on] = true;
  const ahead = aheadOf(voice, stints);
  for (const i of ahead) needed[i] = true;

  const items = thinned(stints, count, legs, needed, reached, rebuiltAt);
  if (items.length <= MOST) return items.map(({ stint }) => stint);
  const pinned = new Set([...ending, ...ahead]);
  const zones = zonesOf(voice);
  const dates = new Set(pinned);
  for (const { on, base, peak } of answers) if (within(zones, base, peak)) dates.add(on);
  let out = joined(items, MOST, dates, count);
  if (out.length > LIMIT) out = joined(out, LIMIT, new Set(ahead), count);
  // What an owner took back and forth can't be joined; the oldest of it goes.
  if (out.length > LIMIT) out = [out[0] as Item, ...out.slice(1 - LIMIT)];
  return out.map(({ stint }) => stint);
}

/** The local time a voice stood at; -Infinity where its owner had yet to start, or had run back out of its start. */
function localAt<I, O>(voice: Voice<I, O>, at: number, before: Before): number {
  return voice.owner === null ? at : ownerReadingAt(voice.owner, at, before);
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
function legsOf<I, O>(voice: Voice<I, O>, stints: readonly Stint[], opened: number): Leg[] {
  const legs: Leg[] = [];
  const breaks = breaksOf(voice, opened, (stints[stints.length - 1] as Stint).since);
  let next = 0;
  for (let i = 0; i < stints.length; i++) {
    const { since, from } = stints[i] as Stint;
    const sought = soughtThen(stints[i] as Stint);
    const to = (stints[i + 1] as Stint | undefined)?.since ?? since;
    if (to < opened) continue;
    let at = Math.max(since, opened);
    // Those made as it began, or within rounding of that, are its own as well as the last one's.
    while (next > 0 && (breaks[next - 1] as Break).at >= shortOf(at)) next--;
    while (next < breaks.length && (breaks[next] as Break).at < shortOf(at)) next++;
    if (!(to > since)) {
      // One of several writes at one time, read for that moment where it applied there.
      const t = localAt(voice, since, orderOf(stints[i] as Stint));
      if (Number.isFinite(t) && from <= t)
        legs.push(legOn(stints, i, i, since, since, t, t, sought || soughtAt(breaks, next, since)));
      continue;
    }
    // An owner's seek made as it begins puts it there as well as its own does.
    let landed = (sought && at === since) || soughtAt(breaks, next, at);
    for (;;) {
      const a = beside(voice, breaks, next, at, true);
      const then = localAt(voice, at, false);
      if (landed && Number.isFinite(then) && then !== a) {
        // It landed there for that moment, and was taken on from it at once.
        legs.push(legOn(stints, covering(stints, i, then), i, at, at, then, then, true));
        landed = false;
      }
      while (next < breaks.length && (breaks[next] as Break).at <= past(at)) next++;
      const cut = breaks[next];
      const until = cut !== undefined && cut.at < to ? cut.at : to;
      const b = beside(voice, breaks, next, until, false);
      if (Number.isFinite(a) && Number.isFinite(b))
        across(legs, stints, i, at, until, a, b, landed);
      if (until === to) break;
      at = until;
      landed = soughtAt(breaks, next, at);
    }
  }
  return legs;
}

/** Whether an owner's seek, of `breaks` from `next` on, was made at mix time `at`. */
function soughtAt(breaks: readonly Break[], next: number, at: number): boolean {
  for (let k = next; k < breaks.length && (breaks[k] as Break).at <= at; k++)
    if ((breaks[k] as Break).at === at && (breaks[k] as Break).bySeek) return true;
  return false;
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
    legs.push(legOn(stints, on, i, at, to, t, end, first));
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
): Leg {
  return { on, in: within, at, to, a, b, landed, ...rangeOf(stints[on] as Stint, a, b) };
}

/** What a clock read from `a` to `b`, either way round. */
function rangeOf(c: Clock, a: number, b: number): Pick<Leg, 'first' | 'last' | 'low' | 'peak'> {
  const first = elapsedWith(c, a);
  const last = elapsedWith(c, b);
  let low = Math.min(first, last);
  let peak = Math.max(first, last);
  const r = c.ramp;
  if (r !== null && r.from * r.to < 0) {
    const turn = c.anchorNow + (r.over * r.from) / (r.from - r.to);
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
  for (let o = voice.owner; o !== null; o = o.owner) {
    for (const change of changesOf(o)) out.push({ ...change, edge: false });
    for (const at of startsBetween(o, from, past(to)))
      out.push({ at, bySeek: false, jumped: false, edge: true });
  }
  return out.sort((x, y) => x.at - y.at);
}

/** How far a voice had read as each leg began: in all, and since a rebuild or the last seek back. */
interface Reached {
  readonly most: number[];
  readonly since: number[];
}

/** Which stints date which elapsed times: the first to read each, of all or since a seek back to before it. */
function dating(legs: readonly Leg[], rebuiltAt: number): { answers: Answer[]; reached: Reached } {
  const reached: Reached = { most: [], since: [] };
  const first: Answer[] = [];
  let since: Answer[] = [];
  let most = Number.NEGATIVE_INFINITY;
  let reach = Number.NEGATIVE_INFINITY;
  for (const leg of legs) {
    const { on, peak } = leg;
    reached.most.push(most);
    if (peak > most) {
      first.push({ on, base: most, peak });
      most = peak;
    }
    if (leg.at === rebuiltAt) {
      since = [];
      reach = Number.NEGATIVE_INFINITY;
    }
    if (leg.landed && leg.first < reach) {
      // It reads what lies past here again, so nothing before this dates that.
      while (since.length > 0 && (since[since.length - 1] as Answer).base >= leg.first) since.pop();
      reach = leg.first;
      since.push({ on, base: reach, peak: reach });
    }
    reached.since.push(reach);
    if (!counts(leg, rebuiltAt) || !(peak > reach)) continue;
    since.push({ on, base: reach, peak });
    reach = peak;
  }
  return { answers: [...first, ...since], reached };
}

/** Whether a leg was played since the records were rebuilt. */
function counts(leg: Leg, rebuiltAt: number): boolean {
  return leg.at >= rebuiltAt || leg.to > rebuiltAt;
}

/** The elapsed times a voice freezes its subjects after, where it does. */
function endsOf<I, O>(voice: Voice<I, O>): Zone | null {
  const { span, soonest, latest } = voice;
  if (!voice.freezesAfter || !Number.isFinite(span)) return null;
  return [span + Math.min(0, soonest), span + latest];
}

/** The stints that were the last short of a time in `zone`, and those that took it on from there. */
function endings(legs: readonly Leg[], zone: Zone | null, rebuiltAt: number): number[] {
  const out: number[] = [];
  if (zone === null) return out;
  let least = Infinity;
  for (let i = legs.length - 1; i >= 0 && least > zone[0]; i--) {
    const leg = legs[i] as Leg;
    if (!counts(leg, rebuiltAt)) break;
    if (leg.low >= least) continue;
    if (leg.low <= zone[1]) {
      out.push(leg.on);
      const next = legs[i + 1];
      if (next !== undefined) out.push(next.on);
    }
    least = leg.low;
  }
  return out;
}

/** The stints a voice's owner has yet to bring it to, which nothing written since hides. */
function aheadOf<I, O>(voice: Voice<I, O>, stints: readonly Stint[]): number[] {
  const out: number[] = [];
  if (voice.owner === null) return out;
  const on = stints.findIndex(({ n }) => n === voice.stint);
  if (on < 0) return out;
  // The one it runs on is as its own fields have it.
  out.push(on);
  let least = Infinity;
  for (let i = stints.length - 1; i > on; i--) {
    const { from } = stints[i] as Stint;
    if (from < least && from > (stints[on] as Stint).from) out.push(i);
    least = Math.min(least, from);
  }
  return out;
}

/** A stint as it is kept, and what it was played through as, where its owner's clock only ran on. */
interface Item {
  readonly stint: Stint;
  /** Where in the list the first it stands for is, and the last. */
  readonly first: number;
  readonly last: number;
  readonly leg: Pick<Leg, 'a' | 'b' | 'first' | 'last' | 'peak'> | null;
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
    if (!needed[i]) {
      const spare = mine.every((j) => {
        const l = legs[j] as Leg;
        const held = replaced(kept, l);
        if (held === null || held.peak > (reached.most[j] as number)) return false;
        if (!counts(l, rebuiltAt)) return true;
        const floor = Math.min(l.low, (l.landed ? lands[j] : least[j]) as number);
        return held.peak <= (reached.since[j] as number) && held.low >= floor;
      });
      if (spare) continue;
      const prior = out[out.length - 1];
      if (leg !== null && prior?.leg && !prior.needed && prior.leg.b === leg.a) {
        out[out.length - 1] = join(prior, { stint, first: i, last: i, leg, needed: false }, false);
        kept[kept.length - 1] = (out[out.length - 1] as Item).stint;
        continue;
      }
    }
    out.push({ stint, first: i, last: i, leg, needed: needed[i] as boolean });
    kept.push(stint);
  }
  return out;
}

/** What `kept` would read over a leg's stretch, with its own stint gone; null for what can't be said. */
function replaced(kept: readonly Stint[], { a, b }: Leg): { low: number; peak: number } | null {
  if (kept.length === 0) return null;
  const from = Math.min(a, b);
  const to = Math.max(a, b);
  let low = Infinity;
  let peak = Number.NEGATIVE_INFINITY;
  for (let t = to; ; ) {
    const k = covering(kept, kept.length - 1, t);
    const s = kept[k] as Stint;
    const read = rangeOf(s, Math.max(from, s.from), t);
    low = Math.min(low, read.low);
    peak = Math.max(peak, read.peak);
    if (k === 0 || s.from <= from) return { low, peak };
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
 * in the list, stay as they are; `count` were given in all.
 */
function joined(items: Item[], most: number, fixed: ReadonlySet<number>, count: number): Item[] {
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
        q.leg.a !== p.leg.b;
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

/** Two neighbors as one, straight from where the first began to where the second ended, or with `peak` to the most they read. */
function join(p: Item, q: Item, peak: boolean): Item {
  const from = p.leg as Leg;
  const to = q.leg as Leg;
  const most = Math.max(from.peak, to.peak);
  const last = peak && most > from.first ? most : to.last;
  const over = to.b - from.a;
  const { clockSince: _, again: __, ...rest } = q.stint;
  const { from: applies, since, n, sought, again } = p.stint;
  return {
    first: p.first,
    last: q.last,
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
  let lo = 0;
  let hi = zones.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((zones[mid] as Zone)[1] <= from) lo = mid + 1;
    else hi = mid;
  }
  return lo < zones.length && (zones[lo] as Zone)[0] <= to;
}

/**
 * The elapsed times a voice's marks are read at, in the pass the mark reader takes them from; `last`
 * where it reads them where its clock last ran forward through them, not where it first read them.
 */
function marksOf<I, O>(voice: Voice<I, O>): { at: number[]; last: boolean } {
  const marks = voice.spec.marks;
  const start = marks === undefined ? Number.NaN : startOf(voice, true);
  if (marks === undefined || !Number.isFinite(start)) return { at: [], last: false };
  const { from, turnedForward } = markStart(voice, start);
  const at: number[] = [];
  for (const mark of Object.values(marks) as number[]) {
    const e = markElapsed(voice, from, mark);
    if (e !== undefined) at.push(e);
  }
  return { at, last: turnedForward };
}

/**
 * The elapsed times a voice's records and marks are dated at, which a later read must date the same:
 * its subjects' delays, where they freeze, its marks, and its children's own. In order and apart.
 */
function zonesOf<I, O>(voice: Voice<I, O>): Zone[] {
  const all = zonesIn(voice).sort((a, b) => a[0] - b[0]);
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
    for (const at of [arc.enter, arc.enter + voice.hold, arc.enter + voice.hold + arc.exit])
      if (Number.isFinite(at)) zones.push([at, at]);
  for (const child of voice.holding?.children ?? []) {
    for (const [from, to] of zonesIn(child)) {
      const zone = ownerZone(voice, child, from, to);
      if (zone !== null) zones.push(zone);
    }
  }
  return zones;
}
