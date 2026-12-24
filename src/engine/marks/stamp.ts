import type { Mixer } from '../mix/mixer.js';
import { driveFloor, drivenWhen } from '../time/transport/drive.js';
import { hostOf, readingAt } from './marks.js';

/** What a voice's marks are dated by while a drive runs the mix clock, whose pace alone cannot tell. */
export interface Reach {
  /** The latest mix time it played to. */
  played: number;
  /** The earliest the drive runs back to. */
  floor: number;
}

/** The reach to date several marks by, worked out once; null with no drive, where the pace dates them. */
export function reachOf<I, O>(mix: Mixer<I, O>): Reach | null {
  const { clock } = mix;
  if (clock.drive === null) return null;
  return {
    // The drive began where the host turned the clock, which the mix still remembers playing to.
    played: Math.max(clock.now, readingAt(clock, clock.drive.u)),
    // A stopped copy keeps no history to find a floor in, and nothing moves its clock to one.
    floor: mix.dropped ? Number.NEGATIVE_INFINITY : driveFloor(clock),
  };
}

/**
 * The host timestamp of a voice's mark at mix time `t`: for one ahead, when the clock as it now runs
 * comes to it; for one the clock turned back from and does not come to again, when it was played.
 * Infinity for one it never comes to. On a dropped mix's stopped clock, as it was before the drop.
 */
export function stampOf<I, O>(
  mix: Mixer<I, O>,
  t: number,
  reach: Reach | null = reachOf(mix),
): number {
  const { clock } = mix;
  const { drive } = clock;
  if (drive === null || reach === null || t <= clock.now) return hostOf(mix, t);
  const at = drivenWhen(clock, drive, t, reach.floor);
  return at === Number.POSITIVE_INFINITY ? playedStamp(mix, t, reach) : at;
}

/** When a mix played a mark its drive turned back from, at mix time `t`; Infinity where it never did. */
export function playedStamp<I, O>(mix: Mixer<I, O>, t: number, reach: Reach | null): number {
  const { clock } = mix;
  const { drive } = clock;
  if (drive === null || reach === null || t > reach.played) return Number.POSITIVE_INFINITY;
  // Each sync back moves the offset on, so that would put it ahead: it goes by the offset the drive began at.
  return hostOf(mix, t) - clock.offset + (clock.last - drive.wall - drive.u);
}
