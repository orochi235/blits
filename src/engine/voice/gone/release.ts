import { scoredCut, unholdEmpty } from '../../marks/scored.js';
import type { Mixer } from '../../mix/mixer.js';
import type { Voice } from '../voice.js';
import { forgetVoiceReleases } from './lives.js';

/**
 * Lets go of a voice nothing can play or read back again: as it leaves the list without history, or
 * once history no longer reaches it. The one place that does: a table of voices that outlives the
 * frame is taken off here, or holds the voice's `ref`, which is emptied here.
 * `test/owners.test.ts` lists every table and how it lets go.
 */
function release<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  if (voice.motion !== undefined && mix.owner !== null)
    forgetVoiceReleases(voice.motion, mix.owner, voice.id);
  mix.parters.delete(voice);
  mix.departed.add(mix, voice);
  mix.markIx.drop(mix, voice);
  // Last, since the departed index and the mark index read the voice as they take it off.
  voice.ref.voice = null;
}

/** Lets go of a voice leaving the list of a mix that keeps no history. */
export function releaseLeft<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  release(mix, voice);
  if (voice.spec.score !== undefined) unholdEmpty(mix, voice.spec.score);
}

/** Lets go of the voices `out`, which history no longer reaches: `mix.gone`, once `was`, is without them. */
export function releaseGone<I, O>(
  mix: Mixer<I, O>,
  was: readonly Voice<I, O>[],
  out: readonly Voice<I, O>[],
): void {
  for (const v of out) {
    release(mix, v);
    if (v.doneAt > mix.transport.forgotTo) mix.transport.forgotTo = v.doneAt;
  }
  scoredCut(mix, was, out);
}
