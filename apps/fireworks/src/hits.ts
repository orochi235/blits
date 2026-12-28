import type { BookedHit, Marked, Mix, Taken } from '@msb235/blits';
import type { DriveOptions } from '@msb235/blits-tone';
import { BURSTS, type Pose, type Shell, type Sound } from './show';
import type { Sounds } from './sound';

/** How late a crackle may still sound, ms, so a stall doesn't pile the ones it missed onto one instant. */
const CRACKLE_LATE_MS = 50;

/**
 * How late the driver still offers a hit, ms: longer than a bloom lasts at the slowest speed the page
 * sets, 0.05×. What a late one then sounds is up to `take`.
 */
const LATE_MS = 20_000;

/**
 * What the Tone driver plays the show's hits by. A stalled frame draws a bloom's burst however late it
 * is, so its bang sounds with it; a bloom over by then draws none, and makes no bang.
 */
export function hitsOf(
  m: Mix<Shell, Pose>,
  sounds: Pick<Sounds, 'play'>,
): Required<Pick<DriveOptions<Sound, Shell>, 'late' | 'tag' | 'take'>> {
  const blooming = (voice: number) => m.voices(BURSTS).some((h) => h.id === voice);
  return {
    late: LATE_MS,
    tag: BURSTS,
    take: (item: Marked | BookedHit<Sound, Shell>, time, lateBy): Taken | undefined => {
      if (!('hit' in item)) return undefined;
      if (lateBy > CRACKLE_LATE_MS && (item.event !== 'bang' || !blooming(item.voice)))
        return undefined;
      // A hit is the bloom's, whose one subject is the shell.
      const fired = item.subjects?.[0];
      return fired === undefined ? undefined : sounds.play(item.event, fired, time);
    },
  };
}
