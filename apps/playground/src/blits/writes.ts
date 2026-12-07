import type { PatchSource } from './composition';
import { CHANNELS, type ChannelName, type SwingName } from './kit';

/** The channels a patch writes, in `CHANNELS` order. */
export function writesOf(p: PatchSource): ChannelName[] {
  if (p.kind === 'keys') {
    const seen = new Set(p.stops.flatMap((s) => Object.keys(s.delta)));
    return CHANNELS.filter((c) => seen.has(c));
  }
  if (p.kind === 'fn') return CHANNELS.filter((c) => p.writes.includes(c));
  if (p.kind === 'wave') return CHANNELS.filter((c) => p.depth[c as SwingName] !== undefined);
  return [p.channel];
}
