import { scoredCut } from '../../marks/scored.js';
import type { Mixer } from '../../mix/mixer.js';
import type { Voice } from '../voice.js';
import { Filed } from './filed.js';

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
  /** The latest `reachedTo` in `of`, and how far any voice's falls before one listed ahead of it. */
  latest = Number.NEGATIVE_INFINITY;
  slack = 0;
  /** How many at the front of `of` history no longer reaches and that stay for good, unpaged. */
  settled = 0;
}

function add<I, O>(ix: GoneIndex<I, O>, voice: Voice<I, O>): void {
  const to = voice.reachedTo;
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
    ix.general = ix.general.filter((v) => !leaving.has(v));
  }
}

/** The index caught up with `mix.gone`. */
export function goneIndex<I, O>(mix: Mixer<I, O>): GoneIndex<I, O> {
  const ix = mix.goneIx;
  const list = mix.gone;
  if (ix.of !== list || ix.count > list.length) {
    ix.general = [];
    ix.named.release();
    ix.named = new Filed('goneGroup');
    ix.count = 0;
    ix.of = list;
    ix.latest = Number.NEGATIVE_INFINITY;
    ix.slack = 0;
    ix.settled = 0;
  }
  for (let i = ix.count; i < list.length; i++) add(ix, list[i] as Voice<I, O>);
  ix.count = list.length;
  return ix;
}

/** Hands voices let go of from `gone` to the departed index, noting the latest that left. */
function forgot<I, O>(mix: Mixer<I, O>, out: readonly Voice<I, O>[]): void {
  for (const v of out) {
    mix.parters.delete(v);
    mix.departed.add(mix, v);
    mix.markIx.drop(mix, v);
    if (v.doneAt > mix.transport.forgotTo) mix.transport.forgotTo = v.doneAt;
  }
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
    remove(ix, out);
    forgot(mix, out);
    mix.gone = kept;
    scoredCut(mix, list, out);
    ix.of = kept;
    ix.count = kept.length;
    ix.settled = 0;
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
): void {
  const ix = goneIndex(mix);
  if (!Number.isFinite(ix.slack)) {
    keepGone(mix, (v) => v.reachedTo >= reach || (page !== undefined && !page(mix, v, reach)));
    return;
  }
  const list = mix.gone;
  const edge = reach + ix.slack;
  const from = ix.settled;
  let end = from;
  let any = false;
  for (let seen = Number.NEGATIVE_INFINITY; end < list.length && seen < edge; end++) {
    const done = (list[end] as Voice<I, O>).reachedTo;
    if (done < reach) any = true;
    if (done > seen) seen = done;
  }
  if (!any) return;
  // Compacted in place: a spread into `splice` throws past the engine's argument limit.
  const out: Voice<I, O>[] = [];
  let w = from;
  let settled = from;
  let i = from;
  try {
    for (; i < end; i++) {
      const v = list[i] as Voice<I, O>;
      if (v.reachedTo < reach && (page === undefined || page(mix, v, reach))) out.push(v);
      else {
        if (page !== undefined && settled === w && v.reachedTo < reach) settled++;
        list[w++] = v;
      }
    }
  } finally {
    // Where `page` throws, the voice it threw on and those after it stay; those already out go.
    for (; i < end; i++) list[w++] = list[i] as Voice<I, O>;
    ix.settled = settled;
    if (w < end) {
      for (let k = end; k < list.length; k++) list[w + k - end] = list[k] as Voice<I, O>;
      list.length -= end - w;
    }
    remove(ix, out);
    forgot(mix, out);
    scoredCut(mix, list, out);
    ix.count = list.length;
  }
}
