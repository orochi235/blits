import type { Clip } from '@pg/widgets/ScoreLanes';
import type { Voice } from './composition';

/** The voice clock's reading at its cue. */
export function hitClock(v: Voice, period: number): number {
  if (v.seek !== undefined) return v.seek;
  const total = period * (v.loop === false ? 1 : v.loop === true ? Infinity : v.loop);
  return v.rate < 0 && Number.isFinite(total) ? total : 0;
}

/** The booker reads the voice clock, independently of any particular subject's delayed passes. */
export function hitsOn(
  clip: Clip,
  v: Voice,
  period: number,
  clock: number,
  cue: number,
  elapsed: number,
): void {
  delete clip.ticks;
  delete clip.tickStart;
  delete clip.tickPasses;
  if (!v.hits?.length || clock < 0) return;
  if (clock === 0) {
    clip.ticks = v.hits.filter((hit) => hit.at <= elapsed).map(() => 0);
    return;
  }
  clip.ticks = v.hits.map((hit) => hit.at / clock);
  clip.tickStart = cue - clip.start - elapsed / clock;
  clip.tickPasses = period <= 0 || v.loop === false ? 1 : v.loop === true ? Infinity : v.loop;
}
