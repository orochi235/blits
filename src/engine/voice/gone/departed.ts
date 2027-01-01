import type { MarkName, Query } from '../../../types.js';
import { within } from '../../history/seek/cut.js';
import { customMarksOf, markOf, voiceMarks } from '../../marks/marks.js';
import { playedReading } from '../../marks/readings.js';
import type { Mixer } from '../../mix/mixer.js';
import {
  type CueLayer,
  cueLayer,
  cueLayersOf,
  cueOwner,
  cueSelectors,
  matchesQuery,
} from '../../time/cue-layer.js';
import { earliestSample } from '../../time/grid.js';
import type { MarkClock } from '../../time/pick.js';

import { none, type Voice } from '../voice.js';

/**
 * What a mix keeps of a voice it has forgotten, on leaving without history or past history's reach:
 * what a query matches it by and the times of its marks, so an anchor that no voice the mix still
 * knows answers can find it. Read a mark through `departedMark`.
 */
export interface Departed extends CueLayer {
  readonly id: number;
  readonly cuedSeq: number;
  readonly cuedDrop?: number;
  readonly doneDrop?: number;
  readonly doneSeq: number;
  readonly score: string | undefined;
  /** Its owner's id, -1 for none. */
  readonly owner: number;
  /** Which scope retains it after any owner that held it has left. */
  readonly scope: number;
  readonly name: string | undefined;
  readonly tags: readonly string[];
  readonly writes: readonly unknown[];
  /** When it played its five, and those it placed inside itself, mix time: its owner's clock moves them no more. */
  readonly marks: Readonly<Partial<Record<MarkName, number>>>;
  /** What its owner's clock read at each, by the clock that dates it; null for one its owner has only run on from. */
  readonly readings: Readonly<Partial<Record<MarkName, number>>> | null;
  /** The owner still playing, beside whose other children a query finds it. */
  clock: Voice<unknown, unknown> | null;
  /** How many places in its bucket hold it. */
  held: number;
}

/**
 * The departures of one match signature (score, owner, name, tags and channels) a query could still
 * pick: the lowest and highest id, for `first` and `last`; for each mark, the earliest and latest,
 * for `earliest` and `latest`; and every one with a mark still ahead, for `next`. Every query's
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

/** When a departed voice played `mark`, mix time. */
export function departedMark(d: Departed, mark: MarkName): number | undefined {
  return Object.hasOwn(d.marks, mark) ? d.marks[mark] : undefined;
}

/** How a departed voice's `mark` reads for those its owner still holds. */
export function departedReading(d: Departed, mark: MarkName): MarkClock {
  const read =
    d.readings !== null && Object.hasOwn(d.readings, mark) ? d.readings[mark] : undefined;
  return read ?? 'played';
}

/** The oldest mix time still eligible for a departed voice's next mark. */
export function departureReach<I, O>(mix: Mixer<I, O>, now: number): number {
  const history = mix.opts.history;
  if (history === undefined) return now;
  return history.store === undefined ? Math.max(mix.transport.floor, now - history.ms) : -Infinity;
}

/**
 * The departed voices a query could still pick. It grows with the distinct ways voices that left can
 * be matched, and the ones with marks still ahead.
 */
export class DepartedIndex {
  private readonly scopes = new Map<string | undefined, Map<number, Scope>>();
  /** Buckets holding departures with a mark still ahead. */
  private readonly retiredLayers = new WeakSet<object>();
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
    const spec = voice.spec as typeof voice.spec & CueLayer;
    const show =
      spec[cueOwner] === owner?.owner?.id && owner?.owner?.state !== 'done'
        ? spec[cueOwner]
        : undefined;
    const token = spec[cueLayer];
    const gone = owner?.state === 'done';
    if (!gone || show !== undefined || voice.spec.score !== undefined) {
      const clock = owner === null || gone ? null : owner;
      const marks = new Marks();
      for (const mark of voiceMarks) marks[mark] = markOf(mix, voice, mark);
      for (const mark of customMarksOf(voice)) marks[mark] = markOf(mix, voice, mark);
      let readings: Marks | null = null;
      if (clock !== null)
        for (const mark in marks) {
          const read = playedReading(mix, voice, mark as MarkName, marks[mark as MarkName]);
          if (typeof read !== 'number') continue;
          readings ??= new Marks();
          readings[mark as MarkName] = read;
        }
      const d: Departed = {
        id: voice.id,
        cuedSeq: voice.cuedSeq,
        cuedDrop: voice.cuedDrop,
        doneDrop: voice.doneDrop,
        doneSeq: voice.doneSeq,
        score: voice.spec.score,
        owner: owner?.id ?? -1,
        scope: gone ? (show ?? shared) : (owner?.id ?? -1),
        name: voice.spec.name,
        tags: voice.spec.tags ?? none,
        [cueLayer]: token !== undefined && this.retiredLayers.has(token) ? undefined : token,
        [cueSelectors]: spec[cueSelectors],
        [cueOwner]: show,
        writes: voice.patch.writes,
        marks,
        readings,
        clock: clock as Voice<unknown, unknown> | null,
        held: 0,
      };
      this.put(this.scopeOf(d.score, d.scope), d, Math.min(reach, this.nextFrom));
    }
    if (transport.pager === null) {
      const layers = cueLayersOf(voice.spec.anchor?.end);
      if (layers !== undefined) {
        const scopes = this.scopes.get(spec.score);
        this.retireLayers(layers, scopes?.get(owner?.id ?? -1), Math.min(reach, this.nextFrom));
        this.retireLayers(layers, scopes?.get(shared), Math.min(reach, this.nextFrom));
      }
    }
    if (voice.holding !== null)
      this.dropOwner(
        voice.id,
        Math.min(reach, this.nextFrom),
        owner?.state === 'done' ? undefined : owner?.id,
      );
  }

  /** A boundary that can no longer come back has already fixed its layer marks. */
  private retireLayers(layers: readonly object[], scope: Scope | undefined, now: number): void {
    for (const layer of layers) this.retiredLayers.add(layer);
    if (scope === undefined) return;
    const refile: Departed[] = [];
    for (const [key, buckets] of scope) {
      let kept = 0;
      for (const bucket of buckets) {
        const layer = bucket[cueLayer];
        if (layer === undefined || !layers.includes(layer)) {
          buckets[kept++] = bucket;
          continue;
        }
        this.waiting.delete(bucket);
        for (const d of membersOf(bucket)) {
          this.remove(d);
          refile.push({ ...d, [cueLayer]: undefined, held: 0 });
        }
      }
      buckets.length = kept;
      if (kept === 0) scope.delete(key);
    }
    for (const d of refile) this.put(scope, d, now);
  }

  /**
   * Lets go of the voices an owner that has left held: nothing can be cued beside them again. Those
   * on a score move, to where a query naming the score still finds them.
   */
  private dropOwner(owner: number, now: number, above: number | undefined): void {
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
            if (above !== undefined && above === d[cueOwner])
              moved.push({ ...d, clock: null, scope: above });
            else if (score !== undefined)
              moved.push({ ...d, [cueOwner]: undefined, clock: null, scope: shared });
          }
        }
      for (const d of moved) this.put(this.scopeOf(score, d.scope), d, now);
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
      if (
        c[cueLayer] === d[cueLayer] &&
        c[cueOwner] === d[cueOwner] &&
        sameWrites(c.writes, d.writes) &&
        sameSelectors(c[cueSelectors], d[cueSelectors])
      )
        b = c;
    if (b === undefined) {
      b = {
        name: d.name,
        tags: d.tags,
        [cueLayer]: d[cueLayer],
        [cueSelectors]: d[cueSelectors],
        [cueOwner]: d[cueOwner],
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
    if (lastOf(d) >= now) {
      b.ahead.push(d);
      this.hold(d, 1);
      this.waiting.add(b);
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
      const copy =
        clock === undefined
          ? { ...d, clock: null, held: 0, scope: shared }
          : { ...d, clock, held: 0 };
      this.put(this.scopeOf(copy.score, copy.scope), copy, this.nextFrom);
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
  back(seq: number, reach: number, dropOrder?: number): void {
    const cut = { seq, strict: false, dropOrder };
    this.nextFrom = reach;
    const retained = [...this.all].filter(
      (d) => within(cut, d.cuedSeq, true, d.cuedDrop) && within(cut, d.doneSeq, true, d.doneDrop),
    );
    if (retained.length === this.all.size) return;
    this.scopes.clear();
    this.waiting.clear();
    this.all.clear();
    this.scores.clear();
    for (const d of retained) {
      d.held = 0;
      this.put(this.scopeOf(d.score, d.scope), d, reach);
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

function sameSelectors(
  a: CueLayer[typeof cueSelectors],
  b: CueLayer[typeof cueSelectors],
): boolean {
  if (a === b) return true;
  return (
    a !== undefined &&
    b !== undefined &&
    a.length === b.length &&
    a.every((s, i) => {
      const other = b[i];
      return (
        other !== undefined &&
        sameWrites(s.tags ?? none, other.tags ?? none) &&
        sameWrites(s.writes, other.writes)
      );
    })
  );
}

/** Whether a departed voice answers `q`, asked by a voice of `owner` (-1 for none) on `score`. */
export function departedMatches(
  d: Departed,
  q: Query,
  score: string | undefined,
  anywhere: boolean,
  owner: number,
): boolean {
  return matchesQuery(q, d, d.writes, score, anywhere, d.owner, owner);
}
