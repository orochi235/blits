import type { Mark, MarkName, Query } from '../../../types.js';
import { customMarksOf, markOf, voiceMarks } from '../../marks/marks.js';
import type { Mixer } from '../../mix/mixer.js';
import { type CueLayer, cueLayer, matchesCueLayer } from '../../time/cue-layer.js';
import { earliestSample } from '../../time/grid.js';
import { mixStart, mixTime } from '../../time/map.js';
import { ownerReading } from '../../time/origin.js';

import { none, type Voice } from '../voice.js';
import { writesChannel } from '../writes.js';

/**
 * What a mix keeps of a voice it has forgotten, on leaving without history or past history's reach:
 * what a query matches it by and the times of its marks, so an anchor that no voice the mix still
 * knows answers can find it. Read a mark through `departedMark`.
 */
export interface Departed extends CueLayer {
  readonly id: number;
  readonly cuedSeq: number;
  readonly doneSeq: number;
  readonly score: string | undefined;
  /** Its owner's id, -1 for none. */
  readonly owner: number;
  readonly name: string | undefined;
  readonly tags: readonly string[];
  readonly writes: readonly unknown[];
  /** Its five, and those it placed inside itself: on `clock`'s time, or mix time once that is null. */
  readonly marks: Readonly<Partial<Record<MarkName, number>>>;
  readonly startFloor: number;
  readonly fixedEnd: number | undefined;
  readonly fixedOut: number | undefined;
  /** The owner still playing whose clock its marks read on, so they follow that clock's changes. */
  clock: Voice<unknown, unknown> | null;
  /** How many places in its bucket hold it. */
  held: number;
}

/**
 * The departures of one match signature (score, owner, name, tags and channels) a query could still
 * pick: the lowest and highest id, for `first` and `last`; for each mark, the earliest and latest,
 * for `earliest` and `latest`; and every one with a mark still ahead, for `next`. Live owners keep
 * every departed child because their clocks can seek or pause. Every query's
 * matches are a union of whole buckets.
 */
interface Bucket extends CueLayer {
  readonly name: string | undefined;
  readonly tags: readonly string[];
  readonly writes: readonly unknown[];
  lo: Departed;
  hi: Departed;
  readonly min: Map<string, Departed>;
  readonly max: Map<string, Departed>;
  ahead: Departed[];
}

/** The buckets within one score and owner, by name and tags, then scanned for their channels. */
type Scope = Map<string, Bucket[]>;

/** The scope a score's departures move to once their owner has left, for queries naming the score. */
const shared = -2;

/** A departed voice's marks: its five as fields, so it stays in fast mode, on no prototype. */
class Marks {
  [name: string]: number | undefined;
  start: number | undefined = undefined;
  in: number | undefined = undefined;
  coast: number | undefined = undefined;
  out: number | undefined = undefined;
  end: number | undefined = undefined;
}
Object.setPrototypeOf(Marks.prototype, null);

/** Mark `mark` of a departed voice as mix time. */
export function departedMark(d: Departed, mark: MarkName, sibling = false): number | undefined {
  const t = Object.hasOwn(d.marks, mark) ? d.marks[mark] : undefined;
  if (t === undefined || d.clock === null) return t;
  if (!sibling) {
    if (mark === 'start') return mixStart(d.clock, t, true, d.startFloor);
    if (mark === 'end' && d.fixedEnd !== undefined) return d.fixedEnd;
    if (mark === 'out' && d.fixedOut !== undefined) return d.fixedOut;
  }
  return mixTime(d.clock, t);
}

/** The oldest mix time still eligible for a departed voice's next mark. */
export function departureReach<I, O>(mix: Mixer<I, O>, now: number): number {
  const history = mix.opts.history;
  if (history === undefined) return now;
  return history.store === undefined ? Math.max(mix.transport.floor, now - history.ms) : -Infinity;
}

/**
 * The departed voices a query could still pick. It grows with the distinct ways voices that left can
 * be matched, the ones with marks still ahead, and departed children of owners still playing.
 */
export class DepartedIndex {
  private readonly scopes = new Map<string | undefined, Map<number, Scope>>();
  /** Buckets holding departures with a mark still ahead. */
  private readonly waiting = new Set<Bucket>();
  readonly all = new Set<Departed>();
  private readonly scores = new Map<string, number>();
  nextFrom = Number.NEGATIVE_INFINITY;

  hasScore(score: string): boolean {
    return this.scores.has(score);
  }

  add<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
    const transport = mix.transport;
    const asking = transport.askingAt ?? earliestSample(transport.members, transport.now);
    const reach = departureReach(mix, Number.isNaN(asking) ? Number.NEGATIVE_INFINITY : asking);
    const owner = voice.owner;
    // Nothing can be cued beside a voice whose owner has gone, so only a query naming its score can
    // still ask for it.
    const gone = owner?.state === 'done';
    if (!gone || voice.spec.score !== undefined) {
      const clock = owner === null || gone ? null : owner;
      const marks = new Marks();
      let fixedEnd: number | undefined;
      let fixedOut: number | undefined;
      for (let i = 0; i < voiceMarks.length; i++) {
        const mark = voiceMarks[i] as Mark;
        const at = markOf(mix, voice, mark);
        if (mark === 'end') fixedEnd = at;
        if (mark === 'out' && voice.out !== null) fixedOut = at;
        marks[mark] =
          mark === 'start' && at !== undefined && clock !== null && Number.isFinite(voice.start)
            ? voice.start
            : onClock(clock, at);
      }
      for (const mark of customMarksOf(voice))
        marks[mark] = onClock(clock, markOf(mix, voice, mark));
      const d: Departed = {
        id: voice.id,
        cuedSeq: voice.cuedSeq,
        doneSeq: voice.doneSeq,
        score: voice.spec.score,
        owner: owner?.id ?? -1,
        name: voice.spec.name,
        tags: voice.spec.tags ?? none,
        [cueLayer]: (voice.spec as CueLayer)[cueLayer],
        writes: voice.patch.writes,
        marks,
        startFloor: voice.startFloor,
        fixedEnd,
        fixedOut,
        clock: clock as Voice<unknown, unknown> | null,
        held: 0,
      };
      this.put(this.scopeOf(d.score, gone ? shared : d.owner), d, Math.min(reach, this.nextFrom));
    }
    if (voice.holding !== null) this.dropOwner(voice.id, Math.min(reach, this.nextFrom));
  }

  /**
   * Lets go of the voices an owner that has left held: nothing can be cued beside them again. Those
   * on a score move, their marks fixed in mix time, to where a query naming the score still finds them.
   */
  private dropOwner(owner: number, now: number): void {
    for (const [score, owners] of this.scopes) {
      const scope = owners.get(owner);
      if (scope === undefined) continue;
      owners.delete(owner);
      if (owners.size === 0) this.scopes.delete(score);
      const moved: Departed[] = [];
      for (const buckets of scope.values())
        for (const b of buckets) {
          this.waiting.delete(b);
          for (const d of membersOf(b)) {
            this.remove(d);
            d.held = 0;
            if (score !== undefined) moved.push(fixed(d));
          }
        }
      if (moved.length === 0) continue;
      const to = this.scopeOf(score, shared);
      for (const d of moved) this.put(to, d, now);
    }
  }

  private scopeOf(score: string | undefined, owner: number): Scope {
    let owners = this.scopes.get(score);
    if (owners === undefined) {
      owners = new Map();
      this.scopes.set(score, owners);
    }
    let scope = owners.get(owner);
    if (scope === undefined) {
      scope = new Map();
      owners.set(owner, scope);
    }
    return scope;
  }

  /** Files `d` in its bucket within `scope`, holding it in each place it now takes. */
  private put(scope: Scope, d: Departed, now: number): void {
    const key = keyOf(d);
    let buckets = scope.get(key);
    if (buckets === undefined) {
      buckets = [];
      scope.set(key, buckets);
    }
    let b: Bucket | undefined;
    for (const c of buckets)
      if (c[cueLayer] === d[cueLayer] && sameWrites(c.writes, d.writes)) b = c;
    if (b === undefined) {
      b = {
        name: d.name,
        tags: d.tags,
        [cueLayer]: d[cueLayer],
        writes: d.writes,
        lo: d,
        hi: d,
        min: new Map(),
        max: new Map(),
        ahead: [],
      };
      buckets.push(b);
      this.hold(d, 2);
    } else {
      if (d.id < b.lo.id) b.lo = this.swap(b.lo, d);
      if (d.id > b.hi.id) b.hi = this.swap(b.hi, d);
    }
    for (const mark in d.marks) {
      const t = d.marks[mark as MarkName];
      if (t === undefined) continue;
      const min = b.min.get(mark);
      if (min === undefined || t < (min.marks[mark as MarkName] as number))
        b.min.set(mark, min === undefined ? this.swap(null, d) : this.swap(min, d));
      const max = b.max.get(mark);
      if (max === undefined || t > (max.marks[mark as MarkName] as number))
        b.max.set(mark, max === undefined ? this.swap(null, d) : this.swap(max, d));
    }
    if (d.clock !== null || lastOf(d) >= now) {
      b.ahead.push(d);
      this.hold(d, 1);
      if (d.clock === null) this.waiting.add(b);
    }
  }

  /** Copies departures and rebuilds their scopes on the copied owners' clocks. */
  copyFrom(
    source: DepartedIndex,
    clockOf: (id: number) => Voice<unknown, unknown> | undefined,
  ): void {
    this.nextFrom = source.nextFrom;
    for (const d of source.all) {
      const clock = d.clock === null ? null : clockOf(d.clock.id);
      if (clock === undefined && d.score === undefined) continue;
      const copy = clock === undefined ? fixed({ ...d, held: 0 }) : { ...d, clock, held: 0 };
      const owner = copy.owner >= 0 && copy.clock === null ? shared : copy.owner;
      this.put(this.scopeOf(copy.score, owner), copy, this.nextFrom);
    }
  }

  /** Releases departures that only a `next` query outside the clock's reach could find. */
  pass(reach: number): void {
    this.nextFrom = reach;
    for (const b of this.waiting) {
      let n = 0;
      for (const d of b.ahead) {
        if (lastOf(d) >= reach) b.ahead[n++] = d;
        else this.release(d);
      }
      b.ahead.length = n;
      if (n === 0) this.waiting.delete(b);
    }
  }

  /** A rewind discards departures that had not happened in the sought frame. */
  back(seq: number, reach: number): void {
    this.nextFrom = reach;
    const retained = [...this.all].filter((d) => d.cuedSeq <= seq && d.doneSeq <= seq);
    if (retained.length === this.all.size) return;
    this.scopes.clear();
    this.waiting.clear();
    this.all.clear();
    this.scores.clear();
    for (const d of retained) {
      d.held = 0;
      const scope = d.owner >= 0 && d.clock === null ? shared : d.owner;
      this.put(this.scopeOf(d.score, scope), d, reach);
    }
  }

  private swap(from: Departed | null, to: Departed): Departed {
    if (from !== null) this.release(from);
    this.hold(to, 1);
    return to;
  }

  private hold(d: Departed, n: number): void {
    if (d.held === 0) {
      this.all.add(d);
      const score = d.score;
      if (score !== undefined) this.scores.set(score, (this.scores.get(score) ?? 0) + 1);
    }
    d.held += n;
  }

  private release(d: Departed): void {
    if (--d.held === 0) this.remove(d);
  }

  private remove(d: Departed): void {
    if (!this.all.delete(d) || d.score === undefined) return;
    const count = this.scores.get(d.score) as number;
    if (count === 1) this.scores.delete(d.score);
    else this.scores.set(d.score, count - 1);
  }
}

/** Time `t` on `clock`'s time, as an owner's child keeps it; mix time where there is no clock. */
function onClock<I, O>(clock: Voice<I, O> | null, t: number | undefined): number | undefined {
  return clock === null || t === undefined || !Number.isFinite(t) ? t : ownerReading(clock, t);
}

/** `d` with its marks fixed in mix time, on its owner's clock as it last ran. */
function fixed(d: Departed): Departed {
  if (d.clock === null) return d;
  const marks = new Marks();
  for (const mark in d.marks) marks[mark] = departedMark(d, mark as MarkName);
  return { ...d, clock: null, marks };
}

/** The latest of a departure's marks in mix time, ignoring any it will never reach. */
function lastOf(d: Departed): number {
  let last = Number.NEGATIVE_INFINITY;
  for (const mark in d.marks) {
    const t = departedMark(d, mark as MarkName);
    if (t !== undefined && Number.isFinite(t) && t > last) last = t;
  }
  return last;
}

function membersOf(b: Bucket): Set<Departed> {
  return new Set([b.lo, b.hi, ...b.min.values(), ...b.max.values(), ...b.ahead]);
}

/** A departure's name and tags as one key, tags in order so any order of the same tags matches. */
function keyOf(d: Departed): string {
  return JSON.stringify([d.name ?? null, [...d.tags].sort()]);
}

function sameWrites(a: readonly unknown[], b: readonly unknown[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false;
  return true;
}

/** Whether a departed voice answers `q`, asked by a voice of `owner` (-1 for none) on `score`. */
export function departedMatches(
  d: Departed,
  q: Query,
  score: string | undefined,
  anywhere: boolean,
  owner: number,
): boolean {
  return (
    d.score === score &&
    matchesCueLayer(q, d) &&
    (anywhere || d.owner === owner) &&
    (q.name === undefined || d.name === q.name) &&
    (q.tag === undefined || d.tags.includes(q.tag)) &&
    (q.writes === undefined || writesChannel(d.writes, q.writes))
  );
}
