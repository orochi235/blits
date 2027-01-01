import { firstLegReach, nextBackward, nextForward } from '../time/map.js';
import { heading } from '../time/owner.js';
import type { Voice } from '../voice/voice.js';

/** The next continuous crossing of an edge of a voice's passes. */
export function passEdgeAt<I, O>(
  voice: Voice<I, O>,
  back: boolean,
  from: number,
  to = Infinity,
): number {
  const edge = voice.edge(back);
  if (!Number.isFinite(edge)) return Infinity;
  return back ? nextBackward(voice, edge, from, to) : nextForward(voice, edge, from, to);
}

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
  return Math.min(at, other);
}

/** The natural fade reached before a ramp turned, where this sample has already reached it. */
export function exitBeforeTurn<I, O>(
  voice: Voice<I, O>,
  now: number,
  span = voice.span,
  beginless = voice.beginless,
  by = 0,
): { at: number; back: boolean } | undefined {
  const at = turnExitAt(voice, now, span, beginless, by);
  if (!Number.isFinite(at) || at > now) return undefined;
  const openingBack = (voice.ramp?.from ?? voice.rate) < 0;
  const way = voice.owner === null ? 0 : heading(voice, at);
  const back = way === 0 ? openingBack : way < 0;
  return (back ? voice.freezesBefore : voice.freezesAfter) ? undefined : { at, back };
}
