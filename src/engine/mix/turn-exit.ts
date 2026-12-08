import { backWith, timeWith } from '../time/clock.js';
import { heading, mixTime } from '../time/owner.js';
import type { Voice } from '../voice/voice.js';

/** The natural exit a reversing voice reaches before its clock turns. */
export function exitBeforeTurn<I, O>(
  voice: Voice<I, O>,
  now: number,
): { at: number; back: boolean } | undefined {
  const r = voice.ramp;
  if (r === null || r.from * r.to >= 0 || voice.holding !== null) return undefined;
  const owner = voice.owner;
  if (owner !== null && heading(owner, now, true) <= 0) return undefined;
  const back = r.from < 0;
  if (
    back
      ? voice.beginless || voice.freezesBefore
      : !Number.isFinite(voice.span) || voice.freezesAfter
  )
    return undefined;
  const local = back ? backWith(voice, voice.soonest) : timeWith(voice, voice.span + voice.latest);
  const at = owner === null ? local : mixTime(owner, local);
  return Number.isFinite(at) && at <= now ? { at, back } : undefined;
}
