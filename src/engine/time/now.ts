import type { Mixer } from '../mix/mixer.js';
import type { Voice } from '../voice/voice.js';
import { startOf } from './place.js';

/** The mix's time, or before its first frame, the voice's start, where what it does then lands. */
export function nowFor<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): number {
  return Number.isNaN(mix.sampled) ? startOf(voice) : mix.sampled;
}

/** The mix's time, or before its first frame, -Infinity, before any time it will read. */
export function nowSoFar<I, O>(mix: Mixer<I, O>): number {
  return Number.isNaN(mix.sampled) ? Number.NEGATIVE_INFINITY : mix.sampled;
}
