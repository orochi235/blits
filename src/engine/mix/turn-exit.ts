import { firstLegReach, nextBackward, nextForward } from '../time/map.js';
import { heading } from '../time/owner.js';
import type { Voice } from '../voice/voice.js';

/** Where the opening leg of a reversing ramp reaches its completion edge, if it can. */
export function turnExitAt<I, O>(
  voice: Voice<I, O>,
  now: number,
  span = voice.span,
  beginless = voice.beginless,
  by = 0,
): number {
  const r = voice.ramp;
  if (r === null || r.from * r.to >= 0 || voice.holding !== null) return Infinity;
  const back = r.from < 0;
  if (back ? beginless : !Number.isFinite(span)) return Infinity;
  const reachable = voice.owner !== null && heading(voice.owner, now, true) <= 0;
  const at = firstLegReach(
    voice,
    (back ? voice.soonest : span + voice.latest) - by,
    back,
    reachable,
  );
  if (!reachable || !Number.isFinite(at)) return at;
  const other = back
    ? voice.freezesAfter
      ? Infinity
      : nextForward(voice, span + voice.latest, now, at)
    : voice.freezesBefore || beginless
      ? Infinity
      : nextBackward(voice, voice.soonest, now, at);
  return other < at ? Infinity : at;
}

/** The natural fade reached before a ramp turned, where this sample has already reached it. */
export function exitBeforeTurn<I, O>(
  voice: Voice<I, O>,
  now: number,
  span = voice.span,
  beginless = voice.beginless,
  by = 0,
): { at: number; back: boolean } | undefined {
  const back = (voice.ramp?.from ?? voice.rate) < 0;
  if (back ? voice.freezesBefore : voice.freezesAfter) return undefined;
  const at = turnExitAt(voice, now, span, beginless, by);
  return Number.isFinite(at) && at <= now ? { at, back } : undefined;
}
