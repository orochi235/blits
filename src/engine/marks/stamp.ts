import type { Mixer } from '../mix/mixer.js';
import { begunOffset, driveFloor, drivenWhen, firstDriven } from '../time/transport/drive.js';
import type { Pace } from '../time/transport/pace.js';
import type { Transport } from '../time/transport/transport.js';
import { hostOf } from './marks.js';

/** What a voice's marks are dated by while a drive runs the mix clock, whose pace alone cannot tell. */
export interface Reach {
  /** The mix's pace as it ran until the drive began; null for host time itself. */
  pace: Pace | null;
  /** The mix time the drive began at, the latest that pace played to. */
  turned: number;
  /** The earliest the drive runs back to. */
  floor: number;
}

/** The reach to date several marks by, worked out once; null with no drive, where the pace dates them. */
export function reachOf<I, O>(mix: Mixer<I, O>): Reach | null {
  const { clock } = mix;
  const { drive } = clock;
  if (drive === null) return null;
  // Run back into what a store had, the live pace has clocks from before the drive's oldest.
  const pace = drive.pace?.reaching(clock.pace, []) ?? null;
  return { pace, turned: pace?.reading(drive.u) ?? drive.u, floor: driveFloor(clock) };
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
  if (drive === null || reach === null || t <= clock.now) return hostOf(mix.clock, t);
  const at = drivenWhen(clock, drive, t, reach.floor);
  return at === Number.POSITIVE_INFINITY ? playedStamp(mix, t, reach) : at;
}

/** Date both ends by the played clock when the drive cannot return to the end. */
export function stretchStamps<I, O>(
  mix: Mixer<I, O>,
  from: number,
  to: number,
  reach: Reach | null,
): { from: number; to: number } {
  const { clock } = mix;
  if (reach !== null && clock.drive !== null && to > clock.now) {
    const next = drivenWhen(clock, clock.drive, to, reach.floor);
    if (next !== Infinity) return { from: stampOf(mix, from, reach), to: next };
    const played = playedStamp(mix, to, reach);
    if (played !== Infinity) return { from: playedStamp(mix, from, reach), to: played };
    return { from: stampOf(mix, from, reach), to: Infinity };
  }
  return { from: stampOf(mix, from, reach), to: stampOf(mix, to, reach) };
}

/** When a mix played a mark its drive turned back from, at mix time `t`; Infinity where it never did. */
export function playedStamp<I, O>(mix: Mixer<I, O>, t: number, reach: Reach | null): number {
  const { clock } = mix;
  const { drive } = clock;
  if (drive === null || reach === null) return Number.POSITIVE_INFINITY;
  // The seeks under the drive move the offset on and cut the pace back, so it goes by neither.
  const began = clock.last - drive.wall;
  if (t > reach.turned) return began + firstDriven(drive, t);
  return (reach.pace?.timeOf(t) ?? t) + begunOffset(clock);
}

/**
 * The host timestamp of a mark announced for host time `at` on `clock`: while a drive has the clock
 * back from it, the one the host gave, passed or still to come, as the seeks under the drive move
 * the offset on. One at or behind the clock goes by the moved offset, as a voice's mark does.
 */
export function announcedAt(clock: Transport, at: number): number {
  return at + (clock.drive !== null && at > clock.u ? begunOffset(clock) : clock.offset);
}
