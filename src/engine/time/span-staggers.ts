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
    const from = mix.transport.keepsFrom();
    let start = 0;
    let end = history.length;
    while (end > 0 && !placedBefore((history[end - 1] as BoundsChange).place, place, false)) end--;
    while (start + 1 < end && (history[start + 1] as BoundsChange).place.t < from) start++;
    child.boundsHistory = [...history.slice(start, end), change];
  }
  trackBounds(mix, child);
}

/** A probe after a call can share its stamp with a fit inside it. */
function knownAt(growth: Place, fit: Place): boolean {
  if (growth.k === fit.k && growth.t === fit.t && fit.call && !growth.call) return false;
  return placedBefore(growth, fit, true);
}

/** The bounds this fit could have known at its tape position. */
export function staggersOf<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): Bounds {
  const history = child.boundsHistory;
  if (history === null) return child.named ?? NO_STAGGER;
  if (mix.tape === undefined && !mix.projecting) return history.at(-1) as BoundsChange;
  const stamped = placeOn(mix.transport);
  const place = mix.moving && mix.sampled > stamped.t ? { ...stamped, t: mix.sampled } : stamped;
  let lo = 0;
  let hi = history.length;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (knownAt((history[mid] as BoundsChange).place, place)) lo = mid + 1;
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
