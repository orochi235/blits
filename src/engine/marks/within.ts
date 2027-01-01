import type { WatchedMark } from '../../types.js';
import { pacesOf } from '../history/unpage.js';
import type { Mixer } from '../mix/mixer.js';
import { type Announced, announcedOnDrive } from '../time/transport/announce.js';
import { readDriven } from '../time/transport/drive.js';
import type { Pace } from '../time/transport/pace.js';
import { timeRounding } from '../trace/trace-time.js';
import { listedAnnounced, sees, withLoaded } from './listed.js';
import { listedVoice } from './marks.js';
import { announcedAt, markDrivePoint, playedStamp, reachOf, stampOf } from './stamp.js';

/**
 * Every mark of `mix` from mix time `from` to `to`, earliest first, for a debugger that plots them
 * on the mix clock. `marks` takes host timestamps, which such a window is no one range of: a clock
 * that turns reads it over several stretches, and one that stops reads its last moment for good.
 */
export function marksWithin<I, O>(mix: Mixer<I, O>, from: number, to: number): WatchedMark[] {
  const clock = mix.clock;
  const { now, drive, last } = clock;
  if (Number.isNaN(now)) return [];
  const out: (WatchedMark & { order: number })[] = [];
  const reach = reachOf(mix);

  mix.markIx.within(mix, from, to, (voice, mark, at) => {
    const since = markDrivePoint(voice, mark);
    let timestamp = stampOf(mix, at, reach, since);
    // A dropped mix comes to nothing more.
    if (mix.dropped && at > now && timestamp > last) timestamp = playedStamp(mix, at, reach, since);
    if (timestamp !== Number.POSITIVE_INFINITY)
      out.push({ ...listedVoice(mix, voice, mark, timestamp), at });
  });

  const records = mix.transport.pager?.loaded?.records ?? [];
  // Where the clock in force at a mark's host time has left memory, the ones loaded back read it. They
  // go on a copy, since a debugger's read leaves the live clock as it is.
  let whole: Pace | undefined;
  const playedAt = (a: Announced): number => {
    if (a.playedAt !== undefined) return a.playedAt;
    // Passed under the drive, it was read on the drive's own clock; before it, on the pace it turned back.
    if (drive !== null && a.at >= drive.u) return readDriven(drive, a.at - drive.u);
    if (a.t !== undefined) return a.t;
    const pace = reach === null ? clock.pace : reach.pace;
    const at = a.placeAt ?? a.at;
    if (pace === null) return at;
    if (pace.holds(at)) return pace.reading(at);
    whole ??= pace.reaching(mix.transport.pace, pacesOf(records));
    return (whole.holds(at) ? whole : pace).reading(at);
  };
  for (const a of withLoaded(clock, mix.transport, records)) {
    // One a seek back took the mix to before is not announced yet.
    if (
      !sees(mix, a) ||
      (a.seq > clock.seq && a.playedAt === undefined && !announcedOnDrive(a, drive))
    )
      continue;
    const timestamp = announcedAt(clock, a);
    const ahead = timestamp > last + timeRounding(timestamp, last);
    if (ahead && (mix.dropped || clock.restsBefore(timestamp))) continue;
    const at = ahead ? mix.time(timestamp) : playedAt(a);
    if (at >= from && at <= to) out.push({ ...listedAnnounced(a, timestamp), at });
  }
  return out.sort((a, b) => a.at - b.at || a.order - b.order).map(({ order: _, ...m }) => m);
}
