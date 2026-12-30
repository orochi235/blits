import type { Watched } from '@msb235/blits';
import type { MarkInfo } from './protocol.js';
import { AHEAD_CAP_MS } from './store.js';

/**
 * A mix's marks from `backMs` behind now, within its history, to `AHEAD_CAP_MS` ahead, as the engine
 * places them on the mix clock. One the clock as it now runs never gets to, such as one announced
 * ahead of a paused mix, is left out.
 */
export function marksOf(e: Watched, backMs: number): MarkInfo[] {
  const { now } = e.mix;
  if (e.marks === undefined || !Number.isFinite(now)) return [];
  const from = Math.max(e.reach, now - backMs);
  const to = now + AHEAD_CAP_MS;
  try {
    const out = e.marks(from, to).map(
      (k): MarkInfo => ({
        at: k.at,
        mark: k.mark ?? null,
        voice: k.voice ?? null,
        name: k.name ?? null,
        tags: [...k.tags],
        track: k.track ?? null,
      }),
    );
    const never = unplayedOf(e, out, to);
    for (const m of out) if (m.voice !== null && never.has(m.voice)) m.unplayed = true;
    return out;
  } catch {
    return [];
  }
}

const playing = new Set<string>(['live', 'frozen', 'fading']);

/**
 * The voices listed in `marks` that were canceled before they began, or are set to be. The engine
 * lists an end and no start for one, and a start before the window is missing from `marks` too, so
 * this asks the engine for the earlier starts it can still place.
 */
function unplayedOf(e: Watched, marks: readonly MarkInfo[], to: number): Set<number> {
  const never = new Set<number>();
  for (const m of marks) if (m.voice !== null) never.add(m.voice);
  for (const m of marks) if (m.voice !== null && m.mark === 'start') never.delete(m.voice);
  if (never.size === 0) return never;
  for (const h of e.mix.voices()) if (playing.has(h.state)) never.delete(h.id);
  if (never.size === 0) return never;
  try {
    for (const k of e.marks?.(Number.NEGATIVE_INFINITY, to) ?? [])
      if (k.voice !== undefined && k.mark === 'start') never.delete(k.voice);
  } catch {
    never.clear();
  }
  return never;
}
