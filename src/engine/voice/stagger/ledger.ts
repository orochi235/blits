import { isObjectSubject, type Key, pageOut } from '../../history/paging.js';
import { settleBranch } from '../../history/tape/stagger-branches.js';
import type { Mixer } from '../../mix/mixer.js';
import type { Voice } from '../voice.js';
import { type PackedStaggers, Staggers } from './staggers.js';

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
    journal = mix.staggerJournals.get(voice.id) ?? new Staggers();
    voice.staggers = journal;
  }
  if (journal === null) return null;
  if (journal.wentBack) settleBranch(mix.transport);
  if (access !== 'read') {
    writesStaggers(mix, journal);
    trackStaggers(mix, voice.id, journal);
  }
  return journal;
}

/** Before a voice's journal is written to, so a forward seek under way that throws puts it back. */
export function writesStaggers<I, O>(mix: Mixer<I, O>, journal: Staggers<I>): void {
  const effects = mix.transport.seekEffects;
  if (effects !== null) effects.keep(journal, () => journal.save());
}

export function trackStaggers<I, O>(mix: Mixer<I, O>, id: number, journal: Staggers<I>): void {
  const journals = mix.staggerJournals;
  if (journals.get(id) === journal) return;
  if (mix.keys !== null) {
    const member = new WeakRef(mix);
    journal.archive = (entries, reach) => {
      const owner = member.deref();
      const keys = owner?.keys;
      if (owner === undefined || keys == null) return;
      const frames = new Map<number, { at: number; seq: number; entries: PagedStagger[] }>();
      for (const e of entries) {
        let frame = frames.get(e.seq);
        if (frame === undefined) {
          frame = { at: e.place.t, seq: e.seq, entries: [] };
          frames.set(e.seq, frame);
        }
        const key = keys.key(e.subject);
        frame.entries.push(Staggers.packEntry(e, [key ?? null, isObjectSubject(e.subject)]));
      }
      pageOut(
        owner,
        'stagger',
        id,
        undefined,
        [...frames.values()],
        (frame) => frame.entries,
        reach,
      );
    };
  }
  const effects = mix.transport.seekEffects;
  if (effects !== null)
    effects.keep(journals, () => {
      const was = [...journals];
      return () => {
        journals.clear();
        for (const [id, kept] of was) journals.set(id, kept);
      };
    });
  journals.set(id, journal);
}

/** Gives a restored voice its archived journal and any branch answers queued while it was away. */
export function restoreStaggers<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  const kept = mix.staggerJournals.get(voice.id);
  const fromPage = voice.staggers;
  if (fromPage === null) voice.staggers = kept ?? null;
  else if (kept !== undefined) {
    const future = kept.future();
    if (future !== undefined) {
      if (!fromPage.wentBack) fromPage.back(mix.transport.seq);
      fromPage.rejoin(future);
    }
  }
  if (voice.staggers !== null && voice.staggers.size > 0)
    trackStaggers(mix, voice.id, voice.staggers);
}

export function pruneStaggers<I, O>(mix: Mixer<I, O>, reach: number): void {
  const { transport } = mix;
  const first = transport.frames.first?.seq;
  for (const [id, journal] of mix.staggerJournals) {
    journal.prune(reach, first);
    journal.sweepGaps(transport.frames, reach);
    if (journal.size === 0) mix.staggerJournals.delete(id);
  }
}

/** The subject and whether its store key must still refer to a live object. */
export type StaggerKey = readonly [Key | null, boolean];
export type PagedStagger = PackedStaggers<StaggerKey>['entries'][number];
