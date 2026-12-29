import type { MarkName } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import type { Announced } from '../time/transport/announce.js';
import {
  begunOffset,
  type DrivePoint,
  driveFloor,
  drivenWhen,
  firstDriven,
} from '../time/transport/drive.js';
import type { Pace } from '../time/transport/pace.js';
import type { Transport } from '../time/transport/transport.js';
import type { Voice } from '../voice/voice.js';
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

/** The host action whose mark cannot have been played before it. */
export function markDrivePoint<I, O>(voice: Voice<I, O>, mark: MarkName): DrivePoint | undefined {
  if ((mark === 'out' || mark === 'end') && (voice.outSet || voice.out?.authored))
    return voice.outOnDrive ?? voice.cuedOnDrive;
  return voice.cuedOnDrive;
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
  since?: DrivePoint,
): number {
  const { clock } = mix;
  const { drive } = clock;
  if (drive === null || reach === null || t <= clock.now) return hostOf(mix.clock, t);
  const at = drivenWhen(clock, drive, t, reach.floor);
  return at === Number.POSITIVE_INFINITY ? playedStamp(mix, t, reach, since) : at;
}

/** Date both ends by the played clock when the drive cannot return to the end. */
export function stretchStamps<I, O>(
  mix: Mixer<I, O>,
  from: number,
  to: number,
  reach: Reach | null,
  voice: Voice<I, O>,
): { from: number; to: number } {
  const { clock } = mix;
  if (reach !== null && clock.drive !== null && to > clock.now) {
    const next = drivenWhen(clock, clock.drive, to, reach.floor);
    if (next !== Infinity) return { from: stampOf(mix, from, reach, voice.cuedOnDrive), to: next };
    const played = playedStamp(mix, to, reach, markDrivePoint(voice, 'end'));
    if (played !== Infinity)
      return { from: playedStamp(mix, from, reach, voice.cuedOnDrive), to: played };
    return { from: stampOf(mix, from, reach, voice.cuedOnDrive), to: Infinity };
  }
  return {
    from: stampOf(mix, from, reach, voice.cuedOnDrive),
    to: stampOf(mix, to, reach, voice.cuedOnDrive),
  };
}

/** When a mix played a mark its drive turned back from, at mix time `t`; Infinity where it never did. */
export function playedStamp<I, O>(
  mix: Mixer<I, O>,
  t: number,
  reach: Reach | null,
  since?: DrivePoint,
): number {
  const { clock } = mix;
  const { drive } = clock;
  if (drive === null || reach === null) return Number.POSITIVE_INFINITY;
  // The seeks under the drive move the offset on and cut the pace back, so it goes by neither.
  const began = clock.last - drive.wall;
  if (since?.origin === drive.u) return began + firstDriven(drive, t, since.wall);
  if (t > reach.turned) return began + firstDriven(drive, t);
  return (reach.pace?.timeOf(t) ?? t) + begunOffset(clock);
}

/** Drive-dated marks keep their timestamp; older marks on the past pace keep its moved dates. */
export function announcedAt(
  clock: Transport,
  { at, driveStart, playedAt }: Pick<Announced, 'at' | 'driveStart' | 'playedAt'>,
): number {
  const drive = clock.drive;
  const onPastPace =
    drive !== null &&
    at < drive.u &&
    at <= clock.u &&
    driveStart === undefined &&
    playedAt === undefined;
  return at + (onPastPace ? clock.offset : begunOffset(clock));
}
