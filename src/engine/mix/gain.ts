import { isMean } from '../fold/mean.js';
import type { Mixer } from './mixer.js';
import { nextFrame } from './move.js';
import { refuseInRead } from './refuse.js';

/**
 * What a `Mix.gain` write does: every voice's weight is multiplied by `g` from the next read, on
 * every path, and nothing is recorded, so neither the tape nor a seek sees it.
 */
export function setGain<I, O>(mix: Mixer<I, O>, g: number): void {
  if (!(g >= 0 && g <= 1))
    throw new RangeError(`blits: a mix's gain is a number from 0 to 1, not ${g}`);
  refuseInRead(mix, 'set the gain');
  mix.attached();
  if (g === mix.gained) return;
  mix.gained = g;
  mix.frame = nextFrame();
  const lanes = mix.lanes;
  // A crowd keeps each row's weight as it copied it.
  if (lanes !== null) {
    lanes.gain = g;
    for (const voice of mix.cued) lanes.voiceChanged(voice);
    lanes.refill();
  }
  // Restless channels can remember crossing their visibility band at an earlier weight.
  mix.stir(
    mix.opts.history === undefined &&
      mix.cued.some(
        (voice) =>
          voice.state !== 'done' &&
          voice.slots.some((slot) => {
            const channel = mix.channels[slot];
            return channel !== undefined && channel.rest === undefined && !isMean(channel);
          }),
      ),
  );
}
