import type { MarkName } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import { type CueLayer, cueLayer, cueLayersOf } from '../time/cue-layer.js';
import { descendants } from '../time/owner.js';
import type { Listed } from '../time/transport/book-items.js';
import type { Ref } from '../voice/ref.js';
import type { Voice } from '../voice/voice.js';
import { customMarksOf, hostOf, listedVoice, markOf, voiceMarks } from './marks.js';

// A rebuild replaces both lists before incremental indexing can write to them.
const noEntries: never[] = [];
Object.freeze(noEntries);

/** One mark as the index keeps it: where it falls on the mix clock, and whose it is. */
interface Entry<I, O> {
  /** Mix time. */
  t: number;
  /** Its voice, empty once the mix lets go of it, which makes the entry stale. */
  ref: Ref<Voice<I, O>>;
  /** Its voice's id, which orders a stale entry still in a list. */
  id: number;
  mark: MarkName;
  /** Its place among its voice's marks, as `marks` lists those at one time. */
  rank: number;
  /** Its voice's `markToken` when it was worked out; any other means stale. */
  token: number;
}

function byTime<I, O>(a: Entry<I, O>, b: Entry<I, O>): number {
  return a.t - b.t || a.id - b.id || a.rank - b.rank;
}

/** Whether an entry stands: its voice is in the mix, and was worked out no more since. */
function current<I, O>(e: Entry<I, O>): boolean {
  return e.ref.voice !== null && e.token === e.ref.voice.markToken;
}

/**
 * Every mark of every voice in a mix, `cued` and `gone`, by the mix time it falls at, so a window
 * of host time is answered by a search and a walk over what lies in it, not a visit to every voice.
 *
 * A voice is worked out again when something touches it: `schedule`, a visit from the due queue, a
 * retire, a cue, a leave. Those are where a voice's times move, so an entry no touch has made stale
 * is still right. It keeps nothing until the first query, and drops back to a full rebuild where
 * touches pile up unread, so a mix nobody asks pays only a flag check per touch.
 */
export class MarkIndex<I, O> {
  /** Whether anything has asked; until then touches are not kept. */
  private on = false;
  /** Rebuild from the voice lists at the next query. */
  private all = true;
  private settling = false;
  /** The voices touched since the last query. */
  private dirty: Ref<Voice<I, O>>[] = [];
  /** Entries sorted by time, voice and rank, stale ones among them. */
  private base: Entry<I, O>[] = noEntries;
  /** Entries worked out since `base` was last built, sorted the same way. */
  private fresh: Entry<I, O>[] = noEntries;
  /** How many entries in `base` and `fresh` have gone stale. */
  private stale = 0;
  /** Stamps the voices in the mix as of the last rebuild; a voice holding another is not. */
  private epoch = 0;
  /** `mix.reduced` at the last rebuild, which every fade-in mark depends on. */
  private reduced = false;
  private sampledReduced = false;
  private readonly boundaries = new Map<object, Voice<I, O>>();
  /** Counts the touches, asked or not: while it stands, no voice's times have moved. */
  moves = 0;

  /** A voice's times may have moved, and with them its owners', which read their children's. */
  touch(mix: Mixer<I, O>, voice: Voice<I, O>): void {
    this.moves++;
    if (!this.on || this.all) return;
    // A dirty voice's owners are dirty too, so the walk up stops at the first.
    for (let v: Voice<I, O> | null = voice; v !== null && v.markDirty !== this.epoch; v = v.owner) {
      // Every descendant, including those in gone, can depend on the arc's surviving parts.
      // Leave the rebuild to the next reader, so touching an arc does no additional scan.
      if (v.arc !== null) {
        this.reset();
        return;
      }
      this.soil(v);
    }
    if (this.boundaries.size !== 0) {
      const token = (voice.spec as CueLayer)[cueLayer];
      const boundary = token === undefined ? undefined : this.boundaries.get(token);
      if (boundary !== undefined) this.soil(boundary);
    }
    // Unread touches pile up past the voices there are: start over at the next query.
    if (this.dirty.length > 64 + 2 * (mix.cued.length + mix.gone.length)) this.reset();
  }

  /** Has a voice worked out again at the next query; one let go of has nothing to work out. */
  private soil(v: Voice<I, O>): void {
    if (v.markDirty === this.epoch || v.ref.voice === null) return;
    v.markDirty = this.epoch;
    this.dirty.push(v.ref);
  }

  /** An owner's fade was begun, set, moved or taken back, or a span's end moved, and with it where the marks of what it holds stop. */
  cutMoved(mix: Mixer<I, O>, voice: Voice<I, O>): void {
    if (voice.holding !== null) this.clockMoved(mix, voice);
  }

  /** Descendants read the owner’s new clock, including gone voices it no longer lists. */
  clockMoved(mix: Mixer<I, O>, owner: Voice<I, O>): void {
    this.moves++;
    if (!this.on || this.all || owner.holding === null) return;
    descendants(owner, (child) => this.touch(mix, child));
    for (const gone of mix.gone)
      for (let p = gone.owner; p !== null; p = p.owner)
        if (p === owner) {
          this.touch(mix, gone);
          break;
        }
  }

  /** A voice joined `cued` or `gone`. */
  add(mix: Mixer<I, O>, voice: Voice<I, O>): void {
    voice.marksIn = this.epoch;
    if (this.on && !this.all) this.trackBoundary(voice, true);
    this.touch(mix, voice);
  }

  /** A voice left both lists for good, and its `ref` is about to be emptied. */
  drop(mix: Mixer<I, O>, voice: Voice<I, O>): void {
    voice.marksIn = -1;
    if (this.boundaries.size !== 0) this.trackBoundary(voice, false);
    this.touch(mix, voice);
    if (this.on && !this.all) this.outdate(voice);
  }

  /** Something every voice's times hang on changed: rebuild at the next query. */
  reset(): void {
    this.epoch++;
    this.dirty.length = 0;
    this.boundaries.clear();
    this.all = true;
    // The rebuild replaces them; kept, they would hold voices long gone until the next query.
    this.base = noEntries;
    this.fresh = noEntries;
    this.stale = 0;
  }

  /**
   * Every mark whose host timestamp, by `hostOf`, lies between `from` and `to`, as `listOne`
   * judges it, onto `out`, ordered by timestamp, voice and rank. False where
   * the mix clock can run back or a drive runs it, which leaves the host time of a mark no function of its mix time that a
   * search can use; the caller then visits every voice.
   */
  query(mix: Mixer<I, O>, from: number, to: number, out: Listed[]): boolean {
    if (this.settling || mix.clock.drive !== null) return false;
    if (mix.pace !== null && !mix.pace.forward()) return false;
    if (!this.settle(mix)) return false;
    const hits: Hit<I, O>[] = [];
    walk(mix, this.base, from, to, hits);
    walk(mix, this.fresh, from, to, hits);
    if (hits.length > 1) hits.sort(byStamp);
    for (const { e, t } of hits) {
      out.push(listedVoice(mix, e.ref.voice as Voice<I, O>, e.mark, t));
    }
    return true;
  }

  /** Every mark whose mix time lies in `from` to `to`, to `take`, by time, voice and rank within each list. */
  within(
    mix: Mixer<I, O>,
    from: number,
    to: number,
    take: (voice: Voice<I, O>, mark: MarkName, t: number) => void,
  ): void {
    if (this.settling || !this.settle(mix)) {
      for (const list of [mix.cued, mix.gone])
        for (const voice of list) {
          const visit = (mark: MarkName): void => {
            const t = markOf(mix, voice, mark);
            if (t !== undefined && t >= from && t <= to) take(voice, mark, t);
          };
          for (const mark of voiceMarks) visit(mark);
          for (const mark of customMarksOf(voice)) visit(mark);
        }
      return;
    }
    for (const list of [this.base, this.fresh]) {
      let a = 0;
      let b = list.length;
      while (a < b) {
        const mid = (a + b) >>> 1;
        if ((list[mid] as Entry<I, O>).t < from) a = mid + 1;
        else b = mid;
      }
      for (let i = a; i < list.length; i++) {
        const e = list[i] as Entry<I, O>;
        if (e.t > to) break;
        if (current(e)) take(e.ref.voice as Voice<I, O>, e.mark, e.t);
      }
    }
  }

  /** Works out what was touched since the last query; one that throws leaves a full rebuild. */
  private settle(mix: Mixer<I, O>): boolean {
    this.settling = true;
    const moves = this.moves;
    try {
      const reduced = mix.reduced;
      const held = mix.holdReduced(reduced);
      try {
        this.flush(mix, reduced);
      } finally {
        mix.freeReduced(held);
      }
    } catch (error) {
      this.reset();
      throw error;
    } finally {
      this.settling = false;
      if (this.moves !== moves) this.reset();
    }
    return !this.all;
  }

  private flush(mix: Mixer<I, O>, reduced: boolean): void {
    if (!this.on) {
      this.on = true;
      this.all = true;
    }
    if (reduced !== this.reduced || mix.reducedNow !== this.sampledReduced) {
      this.reduced = reduced;
      this.sampledReduced = mix.reducedNow;
      this.reset();
    }
    if (this.all) {
      this.rebuild(mix);
      return;
    }
    if (this.dirty.length === 0) return;
    const added: Entry<I, O>[] = [];
    for (const { voice } of this.dirty) {
      if (voice === null) continue;
      voice.markDirty = -1;
      this.outdate(voice);
      if (voice.marksIn === this.epoch) entriesOf(mix, voice, added);
    }
    this.dirty.length = 0;
    if (this.all) return;
    const live = this.base.length + this.fresh.length - this.stale;
    if (this.stale + this.fresh.length + added.length > 32 + live) {
      // Mostly stale or new: one sort over what is current.
      const all = added;
      for (const e of this.base) if (current(e)) all.push(e);
      for (const e of this.fresh) if (current(e)) all.push(e);
      this.base = all.sort(byTime);
      this.fresh = [];
      this.stale = 0;
      return;
    }
    if (added.length === 0) return;
    const fresh = this.fresh;
    // A few go in at their places; stale entries stay until the next sort counts them out.
    if (added.length <= FEW) for (const e of added) fresh.splice(placeOf(fresh, e), 0, e);
    else {
      for (const e of added) fresh.push(e);
      fresh.sort(byTime);
    }
  }

  /** Makes every entry of a voice stale. */
  private outdate(voice: Voice<I, O>): void {
    this.stale += voice.markCount;
    voice.markToken++;
    voice.markCount = 0;
  }

  private trackBoundary(voice: Voice<I, O>, add: boolean): void {
    for (const token of cueLayersOf(voice.spec.anchor?.end) ?? []) {
      if (add) this.boundaries.set(token, voice);
      else this.boundaries.delete(token);
    }
  }

  private rebuild(mix: Mixer<I, O>): void {
    this.reset();
    this.all = false;
    const all: Entry<I, O>[] = [];
    for (const list of [mix.cued, mix.gone])
      for (const voice of list) {
        voice.marksIn = this.epoch;
        voice.markDirty = -1;
        voice.markToken++;
        voice.markCount = 0;
        this.trackBoundary(voice, true);
        entriesOf(mix, voice, all);
      }
    this.base = all.sort(byTime);
    this.fresh = [];
    this.stale = 0;
  }
}

/** The most entries one query puts into `fresh` one at a time, rather than by a sort. */
const FEW = 16;

/** Where `e` goes in `list`, sorted by `byTime`. */
function placeOf<I, O>(list: readonly Entry<I, O>[], e: Entry<I, O>): number {
  let a = 0;
  let b = list.length;
  while (a < b) {
    const mid = (a + b) >>> 1;
    if (byTime(list[mid] as Entry<I, O>, e) <= 0) a = mid + 1;
    else b = mid;
  }
  return a;
}

/** Every mark a voice has fixed, as entries current at its token. */
function entriesOf<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, out: Entry<I, O>[]): void {
  let rank = 0;
  for (const mark of voiceMarks) one(mix, voice, mark, rank++, out);
  for (const mark of customMarksOf(voice)) one(mix, voice, mark, rank++, out);
}

function one<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  mark: MarkName,
  rank: number,
  out: Entry<I, O>[],
): void {
  const t = markOf(mix, voice, mark);
  if (t === undefined || Number.isNaN(t)) return;
  out.push({ t, ref: voice.ref, id: voice.id, mark, rank, token: voice.markToken });
  voice.markCount++;
}

/** An entry in a window, with its host timestamp. */
interface Hit<I, O> {
  e: Entry<I, O>;
  t: number;
}

/**
 * The current entries of `list` whose host timestamp lies in `from` to `to`, onto `out`. A timestamp
 * does not fall as mix time rises, so the first is found by a search and the walk stops past `to`.
 */
function walk<I, O>(
  mix: Mixer<I, O>,
  list: readonly Entry<I, O>[],
  from: number,
  to: number,
  out: Hit<I, O>[],
): void {
  let a = 0;
  let b = list.length;
  while (a < b) {
    const mid = (a + b) >>> 1;
    if (hostOf(mix.clock, (list[mid] as Entry<I, O>).t) < from) a = mid + 1;
    else b = mid;
  }
  for (let i = a; i < list.length; i++) {
    const e = list[i] as Entry<I, O>;
    const t = hostOf(mix.clock, e.t);
    if (t > to) break;
    // A mark the mix clock never reaches has an infinite host time, in no window.
    if (current(e) && t >= from && t < Number.POSITIVE_INFINITY) out.push({ e, t });
  }
}

/** Timestamp, then voice, then the voice's own order of its marks: `marks`'s order. */
function byStamp<I, O>(a: Hit<I, O>, b: Hit<I, O>): number {
  return a.t - b.t || a.e.id - b.e.id || a.e.rank - b.e.rank;
}
