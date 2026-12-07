import type { Mixer } from '../../mix/mixer.js';
import type { Staggers } from './staggers.js';

export function trackStaggers<I, O>(mix: Mixer<I, O>, journal: Staggers<I>): void {
  mix.staggerJournals.add(journal);
}

export function pruneStaggers<I, O>(mix: Mixer<I, O>, reach: number): void {
  const { transport } = mix;
  const first = transport.frames.first?.seq;
  for (const journal of mix.staggerJournals) {
    journal.prune(reach, first);
    if (journal.size === 0) mix.staggerJournals.delete(journal);
  }
}
