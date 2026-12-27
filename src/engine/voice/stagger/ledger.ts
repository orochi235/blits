import type { Mixer } from '../../mix/mixer.js';
import type { Staggers } from './staggers.js';

/** Before a voice's journal is written to, so a forward seek under way that throws puts it back. */
export function writesStaggers<I, O>(mix: Mixer<I, O>, journal: Staggers<I>): void {
  const effects = mix.transport.seekEffects;
  if (effects !== null) effects.keep(journal, () => journal.save());
}

export function trackStaggers<I, O>(mix: Mixer<I, O>, journal: Staggers<I>): void {
  const journals = mix.staggerJournals;
  if (journals.has(journal)) return;
  const effects = mix.transport.seekEffects;
  if (effects !== null)
    effects.keep(journals, () => {
      const was = [...journals];
      return () => {
        journals.clear();
        for (const j of was) journals.add(j);
      };
    });
  journals.add(journal);
}

export function pruneStaggers<I, O>(mix: Mixer<I, O>, reach: number): void {
  const { transport } = mix;
  const first = transport.frames.first?.seq;
  for (const journal of mix.staggerJournals) {
    journal.prune(reach, first);
    if (journal.size === 0) mix.staggerJournals.delete(journal);
  }
}
