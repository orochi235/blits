import { pageOut } from '../history/paging.js';
import { placeOn } from '../history/tape/stagger-branches.js';
import type { Mixer } from '../mix/mixer.js';
import { type Place, placedBefore } from '../voice/stagger/staggers.js';
import type { Voice } from '../voice/voice.js';

/** The longest and least stagger of a voice's subjects. */
export interface Bounds {
  latest: number;
  soonest: number;
}

export interface BoundsChange extends Bounds {
  readonly place: Place;
}

const NO_STAGGER: Bounds = Object.freeze({ latest: 0, soonest: 0 });

/** Track a span child whose bounds may still move its layout. */
export function trackBounds<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): void {
  if (child.boundsHistory === null) return;
  mix.staggerFits ??= new Set();
  mix.staggerFits.add(child);
}

/** A live meeting extended the bounds. Nothing is placed until a fit or sync. */
export function metBounds<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): void {
  if (child.owner?.fitting == null || mix.projecting || mix.replaying) return;
  const place = placeOn(mix.transport);
  const change = { latest: child.latest, soonest: child.soonest, place };
  const history = child.boundsHistory;
  if (history === null || mix.opts.history === undefined) child.boundsHistory = [change];
  else {
    const from = mix.transport.memoryFrom();
    let start = 0;
    let end = history.length;
    while (end > 0 && !placedBefore((history[end - 1] as BoundsChange).place, place, false)) end--;
    while (start + 1 < end && (history[start + 1] as BoundsChange).place.t < from) start++;
    if (start > 0 && mix.transport.pager !== null) pageBounds(mix, child, history, start, from);
    child.boundsHistory = [...history.slice(start, end), change];
  }
  trackBounds(mix, child);
}

function pageBounds<I, O>(
  mix: Mixer<I, O>,
  child: Voice<I, O>,
  history: readonly BoundsChange[],
  count: number,
  from: number,
): void {
  const records = new Map<number, { at: number; seq: number; bounds: BoundsChange[] }>();
  for (let i = 0; i < count; i++) {
    const { t: at, seq } = (history[i + 1] as BoundsChange).place;
    const change = history[i] as BoundsChange;
    const row = records.get(seq);
    if (row === undefined) records.set(seq, { at, seq, bounds: [change] });
    else row.bounds.push(change);
  }
  pageOut(
    mix,
    'span-bounds',
    child.id,
    undefined,
    [...records.values()],
    (row) => row.bounds,
    from,
  );
}

/** Prefix a voice's resident bounds with the versions loaded for a prepared rewind. */
export function restoreBounds<I, O>(child: Voice<I, O>, paged: BoundsChange[]): void {
  const resident = child.boundsHistory;
  if (paged.length === 0) return;
  const byPlace = (a: BoundsChange, b: BoundsChange) =>
    knownAt(a.place, b.place, false) ? -1 : knownAt(b.place, a.place, false) ? 1 : 0;
  const first = resident?.[0];
  const older = paged
    .sort(byPlace)
    .filter(
      (change, i) =>
        (first === undefined || byPlace(change, first) < 0) &&
        (i === 0 || byPlace(paged[i - 1] as BoundsChange, change) < 0),
    );
  if (older.length > 0) child.boundsHistory = [...older, ...(resident ?? [])];
}

/** A probe after a call can share its stamp with a fit inside it. */
function knownAt(growth: Place, fit: Place, same = true): boolean {
  if (growth.k === fit.k && growth.t === fit.t && !!growth.call !== !!fit.call)
    return growth.call === true;
  return placedBefore(growth, fit, same);
}

/** The bounds this fit could have known at its tape position. */
export function staggersOf<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): Bounds {
  const history = child.boundsHistory;
  if (history === null) return child.named ?? NO_STAGGER;
  if (mix.tape === undefined && !mix.projecting) return history.at(-1) as BoundsChange;
  // A frame new to its mix time is placed before its own reads, so what they found waits for the
  // next. Its host time and number can't say so: a replay after a seek back gives it later ones.
  const arriving = mix.moving && mix.arriving;
  const place = placeOn(mix.transport);
  let lo = 0;
  let hi = history.length;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const growth = (history[mid] as BoundsChange).place;
    if (arriving ? growth.t < mix.sampled : knownAt(growth, place)) lo = mid + 1;
    else hi = mid;
  }
  return history[lo - 1] ?? child.named ?? NO_STAGGER;
}

export function sameBounds(a: Bounds | null, b: Bounds): boolean {
  return (a?.latest ?? 0) === b.latest && (a?.soonest ?? 0) === b.soonest;
}

/** The next placement a read ahead must visit before it can cross a revised queue start. */
export function staggerFitAt<I, O>(mix: Mixer<I, O>, after: number): number {
  let at = Infinity;
  if (mix.staggerFits === null) return at;
  for (const child of mix.staggerFits) {
    if (child.state === 'done') continue;
    for (const change of child.boundsHistory ?? []) {
      const next = mix.transport.past?.numbered(change.place.seq + 1)?.at ?? change.place.t;
      if (next > after && !sameBounds(child.fitBounds, change)) {
        at = Math.min(at, next);
        break;
      }
    }
  }
  return at;
}
