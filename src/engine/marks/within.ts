import type { WatchedMark } from '../../types.js';
import { pacesOf } from '../history/unpage.js';
import type { Mixer } from '../mix/mixer.js';
import type { Announced } from '../time/transport/announce.js';
import type { Pace } from '../time/transport/pace.js';
import { timeRounding } from '../trace/trace-time.js';
import { listedAnnounced, sees, withLoaded } from './listed.js';
import { hostOf, listedVoice, readingAt } from './marks.js';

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
  // As far as the mix played before the host turned it back, which it still remembers.
  const played = drive === null || mix.dropped ? now : Math.max(now, readingAt(clock, drive.u));

  mix.markIx.within(mix, from, to, (voice, mark, at) => {
    const ahead = at > now ? mix.when(at) : Number.POSITIVE_INFINITY;
    const timestamp = ahead === Number.POSITIVE_INFINITY && at <= played ? hostOf(mix, at) : ahead;
    if (timestamp !== Number.POSITIVE_INFINITY)
      out.push({ ...listedVoice(mix, voice, mark, timestamp), at });
  });

  const records = mix.transport.pager?.loaded?.records ?? [];
  // Where the clock in force at a mark's host time has left memory, the ones loaded back read it. They
  // go on a copy, since a debugger's read leaves the live clock as it is.
  let whole: Pace | undefined;
  const playedAt = (a: Announced): number => {
    if (a.t !== undefined) return a.t;
    const { pace } = clock;
    if (pace === null || pace.holds(a.at)) return readingAt(clock, a.at);
    whole ??= pace.reaching(mix.transport.pace, pacesOf(records));
    return (whole.holds(a.at) ? whole : pace).reading(a.at);
  };
  for (const a of withLoaded(clock, mix.transport, records)) {
    // One a seek back took the mix to before is not announced yet.
    if (!sees(mix, a) || a.seq > clock.seq) continue;
    const timestamp = a.at + clock.offset;
    const ahead = timestamp > last + timeRounding(timestamp, last);
    // While the clock runs back, a mark it played past before the turn stands where it was passed.
    const passed = !ahead || (drive !== null && a.at <= drive.u && a.seq < clock.seq);
    if (!passed && (mix.dropped || clock.restsBefore(timestamp))) continue;
    const at = passed ? playedAt(a) : mix.time(timestamp);
    if (at >= from && at <= to) out.push({ ...listedAnnounced(a, timestamp), at });
  }
  return out.sort((a, b) => a.at - b.at || a.order - b.order).map(({ order: _, ...m }) => m);
}
