import type { Event, VoiceInfo } from './protocol.js';

type Selection = Extract<Event, { kind: 'picked' }>;

/** A mix owns its voices, and only the picked subject owns their weights. */
export function voicesAfterPick(
  voices: VoiceInfo[],
  before: { mix: Selection['mix']; subject: Selection['subject'] },
  after: Selection,
): VoiceInfo[] {
  if (before.mix !== after.mix) return [];
  if (before.subject === after.subject) return voices;
  return voices.map((voice) => ({ ...voice, weight: Number.NaN }));
}
