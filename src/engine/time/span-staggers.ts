import type { Mixer } from '../mix/mixer.js';
import type { Voice } from '../voice/voice.js';

/** The longest and least stagger of a voice's subjects. */
export interface Bounds {
  latest: number;
  soonest: number;
}
const NO_STAGGER: Bounds = Object.freeze({ latest: 0, soonest: 0 });

/** A child of a span met a subject in the frame it was cued in, which a fit from then on counts. */
export function metAtCue<I, O>(child: Voice<I, O>, delay: number): void {
  const known = child.cueStaggers ?? child.named ?? NO_STAGGER;
  if (delay <= known.latest && delay >= known.soonest) return;
  child.cueStaggers ??= { latest: known.latest, soonest: known.soonest };
  if (delay > known.latest) child.cueStaggers.latest = delay;
  if (delay < known.soonest) child.cueStaggers.soonest = delay;
}

/**
 * The staggers a fit places a child still to start by: those named at its cue, and those met in that
 * frame. A voice cued again by a replay still has those it met later, so its cue frame's fits take
 * what the last one made in that frame had.
 */
export function staggersOf<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): Bounds {
  const again = mix.replaying && child.cuedSeq === mix.transport.seq;
  return (again ? child.fitStaggers : child.cueStaggers) ?? child.named ?? NO_STAGGER;
}

/** Notes the staggers a fit made in a child's cue frame placed it by. */
export function placedBy<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): void {
  const met = child.cueStaggers;
  if (met !== null && !mix.replaying && child.cuedSeq === mix.transport.seq)
    child.fitStaggers = { ...met };
}
