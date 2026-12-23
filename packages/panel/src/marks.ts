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
    const out = (e.marks?.(from, to) ?? listed(e, from, to)).map(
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
 * The voices listed in `marks` that were canceled before they began. The engine lists an end and no
 * start for one, and a start before the window is missing from `marks` too, so this asks the mix for
 * every mark until its clock reaches `to`. Where history paged out hides those, none are told apart.
 */
function unplayedOf({ mix }: Watched, marks: readonly MarkInfo[], to: number): Set<number> {
  const never = new Set<number>();
  for (const m of marks) if (m.voice !== null) never.add(m.voice);
  for (const m of marks) if (m.voice !== null && m.mark === 'start') never.delete(m.voice);
  if (never.size === 0) return never;
  for (const h of mix.voices()) if (playing.has(h.state)) never.delete(h.id);
  if (never.size === 0) return never;
  try {
    for (const k of mix.marks(Number.NEGATIVE_INFINITY, hostEnd(mix, to)))
      if (k.voice !== undefined && k.mark === 'start') never.delete(k.voice);
  } catch {
    never.clear();
  }
  return never;
}

/**
 * The last host time the clock as it now runs matters at for marks up to mix time `to`: where it
 * reads `to`, or where it stops short of it. Infinity for one that runs on without getting there.
 */
function hostEnd(mix: Watched['mix'], to: number): number {
  const { timestamp, ramping } = mix;
  const end = mix.when(to);
  if (Number.isFinite(end)) return Math.max(timestamp, end);
  if (ramping !== null)
    return ramping.to === 0 ? timestamp + ramping.left : Number.POSITIVE_INFINITY;
  return mix.rate === 0 ? timestamp : Number.POSITIVE_INFINITY;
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
