import type { Hit, Marked } from '../../../types.js';
import type { Voice } from '../../voice/voice.js';
import { changesOf, historicalWay, ranOnFrom, shortOf } from '../map.js';
import { elapsedAt } from '../origin.js';
import { soughtThen } from '../stints.js';

/** A mark as the mix lists it, with what tells it apart from every other for good. */
export type Listed = Marked & { order: number };

/** Whether voice ms `at` falls in a pass of a patch `duration` long: 0 up to it, or 0 on for none. */
export function inPass(at: number, duration: number): boolean {
  return at >= 0 && (duration > 0 ? at < duration : Number.isFinite(at));
}

/** Refuses hits a voice could never play. */
export function checkHits(hits: readonly Hit[], duration: number): void {
  for (const h of hits)
    if (!inPass(h.at, duration))
      throw new RangeError(
        duration > 0
          ? `blits: a hit's at is voice ms into a pass, 0 up to ${duration}, not ${h.at}`
          : `blits: a hit's at is voice ms, 0 or more, not ${h.at}`,
      );
}

/**
 * The range of readings over a mix-time interval. For a playback watermark, keep only the end
 * readings of forward legs, since a seek landing or a backward leg never plays a hit.
 */
export function clockBounds<I, O>(
  voice: Voice<I, O>,
  from: number,
  to: number,
  forwardOnly = false,
): { lo: number; hi: number } {
  const first = from === -Infinity ? -Infinity : elapsedAt(voice, from);
  const last = Number.isFinite(to) ? elapsedAt(voice, to) : first;
  let lo = Math.min(first, last);
  let hi = forwardOnly
    ? to > from && historicalWay(voice, shortOf(to)) > 0
      ? elapsedAt(voice, to, true)
      : -Infinity
    : Math.max(first, last);
  for (let c: Voice<I, O> | null = voice; c !== null; c = c.owner)
    for (const { at, order, jumped } of changesOf(c)) {
      if (!(at > from && at <= to)) continue;
      const left = jumped ? elapsedAt(voice, shortOf(at)) : elapsedAt(voice, at, (order ?? 0) - 1);
      if (forwardOnly) {
        if (historicalWay(voice, shortOf(at)) > 0) hi = Math.max(hi, left);
      } else {
        const right = elapsedAt(voice, at, order ?? false);
        lo = Math.min(lo, left, right);
        hi = Math.max(hi, left, right);
      }
    }
  return { lo, hi };
}

/** The least a voice's clock reads from `now` on, up to its last turn. */
export function lowestAhead<I, O>(voice: Voice<I, O>, now: number): number {
  return clockBounds(voice, now, Infinity).lo;
}

/** The latest seek of the voice or an owner at or before this position. */
function lastSeek<I, O>(voice: Voice<I, O>, now: number): number {
  let latest = -Infinity;
  for (let c: Voice<I, O> | null = voice; c !== null; c = c.owner) {
    if (c.stints === null) continue;
    for (let i = c.stints.length - 1; i >= 0; i--) {
      const stint = c.stints[i];
      if (stint === undefined || stint.soughtBy <= latest) break;
      if (stint.since <= now && soughtThen(stint)) {
        latest = Math.max(latest, stint.since);
        break;
      }
    }
  }
  return latest;
}

/** The highest voice time actually played before a mix or voice seek left it at `now`. */
export function playedTo<I, O>(voice: Voice<I, O>, now: number): number {
  const forwardFrom = ranOnFrom(voice);
  if (forwardFrom === -Infinity && runsOn(voice)) return voice.elapsedAt(now);
  return clockBounds(voice, lastSeek(voice, now), now, true).hi;
}

/** Whether a voice's clock, and each above it, only runs forward by its controls now. */
export function runsOn<I, O>(voice: Voice<I, O>): boolean {
  for (let c: Voice<I, O> | null = voice; c !== null; c = c.owner)
    if (c.backs || c.turns) return false;
  return true;
}

/** Voice ms pass `pass` of a patch `duration` long starts at; 0 for the first, even an endless one. */
export function passStart(pass: number, duration: number): number {
  return pass === 0 ? 0 : pass * duration;
}

/** A mark's identity: its voice and which of its marks, or the announcement. */
export function keyOf(m: Listed): number | string {
  const k = m.order * 6;
  switch (m.mark) {
    case undefined:
      return k;
    case 'start':
      return k + 1;
    case 'in':
      return k + 2;
    case 'coast':
      return k + 3;
    case 'out':
      return k + 4;
    case 'end':
      return k + 5;
    default:
      return `${m.order}\u0000${m.mark}`;
  }
}
