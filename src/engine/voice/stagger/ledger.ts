import { settleBranch } from '../../history/tape/stagger-branches.js';
import type { Mixer } from '../../mix/mixer.js';
import type { Voice } from '../voice.js';
import { Staggers } from './staggers.js';

/** Gives a voice's journal on the selected branch, saving it before any write. */
export function journalOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  access: 'read' | 'write' | 'create' = 'read',
): Staggers<I> | null {
  let journal = voice.staggers;
  if (
    journal === null &&
    access === 'create' &&
    !mix.projecting &&
    mix.opts.history !== undefined &&
    voice.spec.stagger !== undefined
  ) {
    journal = new Staggers();
    voice.staggers = journal;
  }
  if (journal === null) return null;
  if (journal.wentBack) settleBranch(mix.transport);
  if (access !== 'read') {
    writesStaggers(mix, journal);
    trackStaggers(mix, journal);
  }
  return journal;
}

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
