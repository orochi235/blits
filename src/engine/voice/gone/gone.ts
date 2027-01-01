import type { Mixer } from '../../mix/mixer.js';
import type { Voice } from '../voice.js';
import { Filed } from './filed.js';
import { releaseGone } from './release.js';

/**
 * A mix's gone voices as `drop` and a freed slot look for them: those over every subject, and the
 * rest by each subject they name. Kept in step with `gone`, which only grows by push and is
 * otherwise replaced whole, so it catches up lazily and rebuilds only on a replacement it did not
 * make itself. Under history a churning mix holds thousands, too many to walk per subject dropped.
 */
export class GoneIndex<I, O> {
  /** The `gone` list it was built over, and how much of it. */
  of: readonly Voice<I, O>[] | null = null;
  count = 0;
  general: Voice<I, O>[] = [];
  named = new Filed<I, Voice<I, O>>('goneGroup');
  /** The latest `doneSeq` in `of`, and how far any voice's falls before one listed ahead of it. */
  latest = Number.NEGATIVE_INFINITY;
  slack = 0;
  /** How many at the front of `of` history no longer reaches and that stay for good, unpaged. */
  settled = 0;
  settledGeneral = 0;
  /** `Frames.cuts` at the last sweep, or 0 where each voice has to be checked against any cut. */
  sweptCuts = 0;
}

function add<I, O>(ix: GoneIndex<I, O>, voice: Voice<I, O>): void {
  const to = voice.doneSeq;
  if (to < ix.latest) ix.slack = Math.max(ix.slack, ix.latest - to);
  else ix.latest = to;
  if (voice.named === null) {
    ix.general.push(voice);
    return;
  }
  ix.named.file(voice);
}

function remove<I, O>(ix: GoneIndex<I, O>, out: readonly Voice<I, O>[]): void {
  let general = false;
  for (const v of out) {
    if (v.named === null) {
      general = true;
      continue;
    }
    ix.named.unfile(v);
  }
  if (general) {
    const leaving = new Set(out);
    const list = ix.general;
    let kept = ix.settledGeneral;
    for (let i = kept; i < list.length; i++) {
      const voice = list[i] as Voice<I, O>;
      if (!leaving.has(voice)) list[kept++] = voice;
    }
    list.length = kept;
  }
}

/** Releases references to a gone list a seek has replaced. */
export function resetGoneIndex<I, O>(mix: Mixer<I, O>): void {
  const ix = mix.goneIx;
  ix.general = [];
  ix.named.release();
  ix.named = new Filed('goneGroup');
  ix.count = 0;
  ix.of = mix.gone;
  ix.latest = Number.NEGATIVE_INFINITY;
  ix.slack = 0;
  ix.settled = 0;
  ix.settledGeneral = 0;
  ix.sweptCuts = 0;
}

/** The index caught up with `mix.gone`. */
export function goneIndex<I, O>(mix: Mixer<I, O>): GoneIndex<I, O> {
  const ix = mix.goneIx;
  const list = mix.gone;
  if (ix.of !== list || ix.count > list.length) resetGoneIndex(mix);
  for (let i = ix.count; i < list.length; i++) add(ix, list[i] as Voice<I, O>);
  ix.count = list.length;
  return ix;
}

/**
 * Keeps the gone voices `keep` says yes to, asking it once each, and takes the rest out of the
 * index one by one. Leaves `gone` as it was when every one stays.
 */
export function keepGone<I, O>(mix: Mixer<I, O>, keep: (v: Voice<I, O>) => boolean): void {
  const ix = goneIndex(mix);
  const list = mix.gone;
  let i = 0;
  while (i < list.length && keep(list[i] as Voice<I, O>)) i++;
  if (i === list.length) return;
  const kept = list.slice(0, i);
  const out: Voice<I, O>[] = [list[i] as Voice<I, O>];
  try {
    for (i++; i < list.length; i++) {
      const v = list[i] as Voice<I, O>;
      (keep(v) ? kept : out).push(v);
    }
  } finally {
    // Where `keep` throws, the voice it threw on and those after it stay; those already out go.
    for (; i < list.length; i++) kept.push(list[i] as Voice<I, O>);
    ix.settledGeneral = 0;
    remove(ix, out);
    mix.gone = kept;
    releaseGone(mix, list, out);
    ix.of = kept;
    ix.count = kept.length;
    ix.settled = 0;
    ix.sweptCuts = 0;
    ix.latest = Number.NEGATIVE_INFINITY;
    ix.slack = 0;
    for (const v of kept) {
      const to = v.doneSeq;
      if (to < ix.latest) ix.slack = Math.max(ix.slack, ix.latest - to);
      else ix.latest = to;
    }
  }
}

/**
 * Lets go of the gone voices no seek or read back to `reach` finds playing: those that finished
 * before it, in a frame before it. Voices go in about that order, so only the front can hold one:
 * past the point where a voice is reached `slack` after `reach`, none behind it falls before.
 * With `page`, under a store, one goes only where `page` pages it out; one it cannot stays for
 * good, and those at the front are passed over from then on, not asked again each frame.
 */
export function expireGone<I, O>(
  mix: Mixer<I, O>,
  reach: number,
  page?: (mix: Mixer<I, O>, v: Voice<I, O>, reach: number) => boolean,
  shortened = false,
): void {
  const ix = goneIndex(mix);
  const frames = mix.transport.frames;
  const seed = frames.at(reach);
  const first = seed?.seq ?? frames.first?.seq;
  // A seed before reach answers only interpolated reads, which include its departure.
  const seedBeforeReach = seed !== undefined && seed.at < reach;
  if (first === undefined) return;
  const gaps = frames.cuts !== ix.sweptCuts;
  const through = gaps ? frames.cutThrough + 1 : -Infinity;
  const expired = (v: Voice<I, O>): boolean => {
    // Where no frame has aged out, one that left before the first sync is still within history.
    if (v.doneSeq < first) return seed !== undefined || v.doneSeq < first - 1;
    if (v.doneSeq === first) return seedBeforeReach;
    if (v.doneSeq > through) return false;
    // Its marks stay listed while the frame it left in is held, even where that frame never drew it.
    return !frames.landsBetween(Math.max(first, v.cuedSeq), v.doneSeq + 1);
  };
  const list = mix.gone;
  // In chronological in-memory history, compact once the expired front is a share of the list.
  if (!gaps && page === undefined && ix.slack === 0 && list.length > 0) {
    const threshold = list[shortened ? 0 : Math.ceil(list.length / 8) - 1] as Voice<I, O>;
    if (!expired(threshold)) return;
  }
  const edge = Math.max(first, through) + ix.slack;
  const from = ix.settled;
  let end = from;
  let eligible = false;
  for (let seen = Number.NEGATIVE_INFINITY; end < list.length && seen <= edge; end++) {
    const v = list[end] as Voice<I, O>;
    const done = v.doneSeq;
    if (expired(v)) eligible = true;
    if (done > seen) seen = done;
  }
  if (!eligible) {
    ix.sweptCuts = frames.cuts;
    return;
  }
  // Compacted in place: a spread into `splice` throws past the engine's argument limit.
  const out: Voice<I, O>[] = [];
  let kept = from;
  let settled = from;
  let settledGeneral = ix.settledGeneral;
  let i = from;
  try {
    for (; i < end; i++) {
      const v = list[i] as Voice<I, O>;
      const gone = expired(v);
      if (gone && (page === undefined || page(mix, v, reach))) out.push(v);
      else {
        if (page !== undefined && settled === kept && gone) {
          settled++;
          if (v.named === null) settledGeneral++;
        }
        kept++;
      }
    }
    ix.sweptCuts = frames.cuts;
  } finally {
    // Where `page` throws, the voice it threw on and those after it stay; those already out go.
    if (out.length > 0) {
      let w = from;
      let next = 0;
      for (let read = from; read < i; read++) {
        const voice = list[read] as Voice<I, O>;
        if (voice === out[next]) next++;
        else list[w++] = voice;
      }
      list.copyWithin(w, i);
      list.length -= out.length;
    }
    ix.settled = settled;
    remove(ix, out);
    releaseGone(mix, list, out);
    ix.count = list.length;
    ix.settledGeneral = settledGeneral;
    if (ix.count === ix.settled) {
      ix.latest = Number.NEGATIVE_INFINITY;
      ix.slack = 0;
    }
  }
}
