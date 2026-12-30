import { unwatchLeavings } from '../../history/leave-expiry.js';
import { scoredCut, unholdEmpty } from '../../marks/scored.js';
import type { Mixer } from '../../mix/mixer.js';
import { Ref } from '../ref.js';
import { releaseReserved } from '../stagger/delay.js';
import { writesStaggers } from '../stagger/ledger.js';
import type { Voice } from '../voice.js';
import { forgetVoiceReleases } from './lives.js';

/**
 * Lets go of a voice: as it leaves the list without history, or once history no longer reaches it.
 * The one place that does: a table of voices that outlives the
 * frame is taken off here, or holds the voice's `ref`, which is emptied here.
 * `test/owners.test.ts` lists every table and how it lets go.
 */
function release<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  if (voice.motion !== undefined && mix.owner !== null) {
    forgetVoiceReleases(voice.motion, mix.owner, voice.id);
    voice.motion.passOut(mix.owner, voice.id);
  }
  mix.parters.delete(voice);
  releaseReserved(mix.transport, voice);
  // Its other answers stay for the branches that hold them, until history lets go of each.
  if (voice.staggers !== null) {
    writesStaggers(mix, voice.staggers);
    voice.staggers.releaseReservations();
  }
  mix.departed.add(mix, voice);
  mix.markIx.drop(mix, voice);
  // Last, since the departed index and the mark index read the voice as they take it off.
  voice.ref.voice = null;
}

/**
 * Gives a voice let go of a `ref` again, as it enters the mix. The tape holds each voice it cued, and a
 * seek back can make the call again after history let go of the voice: at rate 0 one that ended in the
 * hold expires with that frame. What its old `ref` is left in counts it no longer.
 */
export function regain<I, O>(voice: Voice<I, O>): void {
  if (voice.ref.voice !== null) return;
  voice.ref = new Ref(voice);
  voice.markDirty = -1;
  voice.dueEntries = 0;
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
    unwatchLeavings(mix, v);
    if (v.doneAt > mix.transport.forgotTo) mix.transport.forgotTo = v.doneAt;
  }
  scoredCut(mix, was, out);
}
