import type { Clip } from '@pg/widgets/ScoreLanes';
import type { Voice } from './composition';

/**
 * Notches `clip` at each of the voice's hits, its clock reading `elapsed` at score ms `at` and
 * running at `clock`. The booker reads the voice clock, whatever any one subject's delay.
 */
export function hitsOn(
  clip: Clip,
  v: Voice,
  clock: number,
  at: number,
  elapsed: number,
  opens: number,
): void {
  if (!v.hits?.length || clock < 0) return;
  if (clock === 0) {
    clip.ticks = v.hits.filter((hit) => Math.abs(hit.at - elapsed) <= 1e-9).map(() => 0);
    clip.tickStart = opens - clip.start;
    clip.tickFrom = opens;
    clip.tickPasses = 1;
    return;
  }
  const phaseZero = at - clip.start - elapsed / clock;
  if (!Number.isFinite(phaseZero)) return;
  clip.ticks = v.hits.map((hit) => hit.at / clock);
  clip.tickStart = phaseZero;
  clip.tickFrom = opens;
  clip.tickPasses =
    clip.pass <= 0 || v.loop === false ? 1 : v.loop === true ? Number.POSITIVE_INFINITY : v.loop;
}
