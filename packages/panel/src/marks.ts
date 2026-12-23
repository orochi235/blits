import type { Marked, Watched } from '@msb235/blits';
import type { MarkInfo } from './protocol.js';
import { AHEAD_CAP_MS } from './store.js';

/**
 * A mix's marks from `backMs` behind now, within its history, to `AHEAD_CAP_MS` ahead, as the engine
 * places them on the mix clock. One the clock as it now runs never gets to, such as one announced
 * ahead of a paused mix, is left out.
 */
export function marksOf(e: Watched, backMs: number): MarkInfo[] {
  const { now } = e.mix;
  if (!Number.isFinite(now)) return [];
  const from = Math.max(e.reach, now - backMs);
  const to = now + AHEAD_CAP_MS;
  try {
    return (e.marks?.(from, to) ?? listed(e, from, to)).map((k) => ({
      at: k.at,
      mark: k.mark ?? null,
      voice: k.voice ?? null,
      name: k.name ?? null,
      tags: [...k.tags],
      track: k.track ?? null,
    }));
  } catch {
    return [];
  }
}

/** The marks of a copy of blits without `Watched.marks`: one range of its host clock, read across. */
function listed({ mix }: Watched, from: number, to: number): (Marked & { at: number })[] {
  const { timestamp } = mix;
  const end = mix.when(to);
  return mix
    .marks(
      Math.min(timestamp, mix.when(from)),
      Number.isFinite(end) ? Math.max(timestamp, end) : timestamp,
    )
    .map((k) => ({ ...k, at: mix.time(k.timestamp) }))
    .filter(({ at }) => at >= from && at <= to)
    .sort((a, b) => a.at - b.at);
}
