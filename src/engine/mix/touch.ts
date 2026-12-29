import { touchHost } from '../history/host-touches.js';
import type { Subject } from '../subject/subject.js';
import { headOf } from '../voice/records/chain.js';
import type { Mixer } from './mixer.js';
import { nextFrame } from './move.js';
import { reading } from './signals/reading.js';

/**
 * What `Mix.touch` does: makes stale every delta read this frame, for one subject or for all, so
 * the next probe calls each patch again, on either path.
 */
export function touch<I, O>(mix: Mixer<I, O>, subjects: [] | [subject: I]): void {
  mix.frame = nextFrame();
  touchHost(mix, subjects);
  mix.fieldRevision++;
  if (subjects.length === 0) {
    // A motion patch reads nothing from outside the mix, and an owner has no delta.
    for (const voice of mix.cued)
      if (voice.motion === undefined && voice.holding === null) {
        voice.seeks++;
        voice.touches++;
      }
  } else {
    outdate(mix, headOf(mix, subjects[0] as I) ?? null);
  }
  mix.lanes?.refill();
  mix.stir();
}

/** Makes stale every delta read this frame for the subject whose chain begins at `head`. */
export function outdate<I, O>(mix: Mixer<I, O>, head: Subject<unknown> | null): void {
  // No voice's `seeks` is below 0, so no record stamped with it reads as current.
  for (let held = head; held !== null; held = held.next) held.seeks = -1;
  const slot = head?.slot ?? -1;
  for (const voice of mix.cued)
    if (voice.sharing || voice.stamps !== null) mix.share?.restamp(voice, slot);
}

/**
 * Begins a frame at the mix time the last one read, which asks every weight signal again: what an
 * input reported before it is read in it, as after a move.
 */
export function standStill<I, O>(mix: Mixer<I, O>): void {
  mix.frame = nextFrame();
  mix.lanes?.refill();
  mix.inputs = reading.inputs;
}
