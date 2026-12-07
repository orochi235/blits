import { mixHex } from '@msb235/blits';
import type { SampledTrack } from '@weasel-js/animator';
import type { Stop } from './composition';
import { toBlits, toWeasel } from './easing';
import { CHANNELS, type ChannelName } from './kit';

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const interpolateOf = (ch: ChannelName) =>
  ch === 'offset'
    ? (a: number[], b: number[], u: number) => a.map((x, i) => lerp(x, b[i] ?? x, u))
    : ch === 'color'
      ? (a: number, b: number, u: number) => mixHex(a, b, u)
      : undefined;

const firstAt = (stops: readonly Stop[], ch: ChannelName) =>
  stops.find((s) => s.delta[ch] !== undefined)?.at ?? 1;

export function tracksOf(stops: readonly Stop[], period: number): SampledTrack<unknown>[] {
  const keyed = CHANNELS.filter((ch) => stops.some((s) => s.delta[ch] !== undefined));
  const ordered = [...keyed].sort(
    (a, b) => firstAt(stops, a) - firstAt(stops, b) || CHANNELS.indexOf(a) - CHANNELS.indexOf(b),
  );
  return ordered.map((ch) => {
    const interpolate = interpolateOf(ch);
    return {
      kind: 'sampled',
      label: ch,
      keys: stops
        .filter((s) => s.delta[ch] !== undefined)
        .map((s) => {
          const easing = toWeasel(s.ease);
          return { t: s.at * period, value: s.delta[ch], ...(easing ? { easing } : {}) };
        }),
      ...(interpolate ? { interpolate: interpolate as never } : {}),
      onTick: () => {},
    };
  });
}

/**
 * The stops `tracks` hold. A key keeps the time of the stop in `previous` it came from, and an ease
 * blits cannot hold as data, a function of your own, leaves its key with none.
 */
export function stopsOf(
  tracks: readonly SampledTrack<unknown>[],
  period: number,
  previous: readonly Stop[] = [],
): Stop[] {
  const byAt = new Map<number, Stop>();
  // A key keeps the time of the stop it came from, so float error in ms never moves or merges one.
  const atOf = (t: number) =>
    previous.find((p) => p.at * period === t)?.at ?? (period > 0 ? t / period : 0);
  for (const track of tracks) {
    const ch = track.label as ChannelName;
    for (const key of track.keys) {
      const at = atOf(key.t);
      const stop = byAt.get(at) ?? { at, delta: {} };
      (stop.delta as Record<string, unknown>)[ch] = key.value;
      const ease = toBlits(key.easing);
      if (ease !== undefined && ease !== null) stop.ease = ease;
      byAt.set(at, stop);
    }
  }
  return [...byAt.values()].sort((a, b) => a.at - b.at);
}
