import { nextReach } from '../time/map.js';
import { heading } from '../time/owner.js';
import type { Voice } from '../voice/voice.js';

/**
 * The natural exit a reversing voice reaches before its clock turns. `timing` asks it of passes lasting
 * another `span`, with its clock reading `by` further on than it does.
 */
export function exitBeforeTurn<I, O>(
  voice: Voice<I, O>,
  now: number,
  span = voice.span,
  beginless = voice.beginless,
  by = 0,
): { at: number; back: boolean } | undefined {
  const r = voice.ramp;
  if (r === null || r.from * r.to >= 0 || voice.holding !== null) return undefined;
  const owner = voice.owner;
  if (owner !== null && heading(owner, now, true) <= 0) return undefined;
  const back = r.from < 0;
  if (back ? beginless || voice.freezesBefore : !Number.isFinite(span) || voice.freezesAfter)
    return undefined;
  const at = nextReach(voice, (back ? voice.soonest : span + voice.latest) - by, back);
  return Number.isFinite(at) && at <= now ? { at, back } : undefined;
}
