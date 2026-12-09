import type { Hit, Marked } from '../../../types.js';
import type { Voice } from '../../voice/voice.js';
import type { Clock } from '../clock.js';
import { elapsedAt } from '../origin.js';
import { mixTime } from '../owner.js';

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
 * The furthest a voice's clock reads between mix times `from` and `to`: at `to`, or where a ramp
 * of its own or an owner's crosses rate 0 between them and turns it back.
 */
export function furthest<I, O>(voice: Voice<I, O>, from: number, to: number, prev: number): number {
  let hi = voice.elapsedAt(to);
  const meet = (
    owner: Voice<I, O> | null,
    clock: Clock,
    lo: number,
    hiAt: number,
    until: number,
  ) => {
    const r = clock.ramp;
    if (r === null || !(r.from > 0 && r.to < 0)) return;
    const turn = clock.anchorNow + (r.over * r.from) / (r.from - r.to);
    if (turn > until) return;
    const at = owner === null ? turn : mixTime(owner, turn);
    if (at >= lo && at <= hiAt) hi = Math.max(hi, elapsedAt(voice, at));
  };
  for (let c: Voice<I, O> | null = voice; c !== null; c = c.owner) {
    meet(c.owner, c, from, to, Infinity);
    for (const clock of c.clocks ?? []) meet(c.owner, clock, prev, from, clock.until);
  }
  return hi;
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
