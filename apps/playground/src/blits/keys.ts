import { curve, type Kit, mixHex, oklab, toHex } from '@msb235/blits';
import type { KeyEasing, SampledTrack } from '@weasel-js/animator';
import type { Stop } from './composition';
import type { Ease } from './easing';
import { CHANNELS, type ChannelName, KIT, type Mixed } from './kit';

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** How a channel's track samples between keys: a color as `kit`'s color channel travels. */
function interpolateOf(ch: ChannelName, kit: Kit<Mixed> | undefined) {
  if (ch === 'offset')
    return (a: number[], b: number[], u: number) => a.map((x, i) => lerp(x, b[i] ?? x, u));
  if (ch === 'turn') return kit?.turn.lerp;
  if (ch !== 'color') return undefined;
  const travel = kit?.color.lerp;
  return travel
    ? (a: number, b: number, u: number) => toHex(travel(oklab(a), oklab(b), u))
    : (a: number, b: number, u: number) => mixHex(a, b, u);
}

const firstAt = (stops: readonly Stop[], ch: ChannelName) =>
  stops.find((s) => s.delta[ch] !== undefined)?.at ?? 1;

/** What a keys patch's tracks sample by besides their stops. */
type Delays = Partial<Record<ChannelName, number>>;

const timeOf = (at: number, period: number, delay: number) =>
  period === 0 ? 0 : delay >= period ? (at === 0 ? 0 : period) : delay + at * (period - delay);

export interface TrackContext {
  /** The kit the voice plays in, whose color channel a color track travels as. */
  kit?: Kit<Mixed>;
  /** The patch's `ease` and `easeBy`, which a stop with no ease of its own follows. */
  ease?: Ease;
  easeBy?: Partial<Record<ChannelName, Ease>>;
  delayBy?: Delays;
}

/** The timeline carries the curve with a key when the key moves or changes value. */
const sources = new WeakMap<(t: number) => number, { stop: Stop; index: number }>();

export const stopOfKey = (easing: KeyEasing | undefined): Stop | undefined =>
  typeof easing === 'function' ? sources.get(easing)?.stop : undefined;

/** A keys patch's stops as the timeline's tracks, one per channel, in ms. */
export function tracksOf(
  stops: readonly Stop[],
  period: number,
  cx: TrackContext = {},
): SampledTrack<unknown>[] {
  const keyed = CHANNELS.filter((ch) => stops.some((s) => s.delta[ch] !== undefined));
  const ordered = [...keyed].sort(
    (a, b) => firstAt(stops, a) - firstAt(stops, b) || CHANNELS.indexOf(a) - CHANNELS.indexOf(b),
  );
  const lanes = [...ordered, ...CHANNELS.filter((ch) => !keyed.includes(ch))];
  return lanes.map((ch) => {
    const interpolate = interpolateOf(ch, cx.kit);
    const delay = cx.delayBy?.[ch] ?? 0;
    return {
      kind: 'sampled',
      label: ch,
      keys: stops.flatMap((stop, index) => {
        if (stop.delta[ch] === undefined) return [];
        const read = curve(stop.ease ?? cx.easeBy?.[ch] ?? cx.ease ?? 'linear');
        const easing = (u: number) => read(u);
        sources.set(easing, { stop, index });
        return [{ t: timeOf(stop.at, period, delay), value: stop.delta[ch], easing }];
      }),
      ...(interpolate ? { interpolate: interpolate as never } : {}),
      onTick: () => {},
    };
  });
}

/** Weasel 2.0 seeds an empty lane with zero. Replace that seed with the kit's authored rest. */
export function seedEmptyTracks(
  next: readonly SampledTrack<unknown>[],
  old: readonly SampledTrack<unknown>[],
  kit: Kit<Mixed>,
): SampledTrack<unknown>[] {
  const empty = new Set(old.filter((track) => track.keys.length === 0).map((track) => track.label));
  return next.map((track) => {
    if (!empty.has(track.label) || track.keys.length === 0) return track;
    const ch = track.label as ChannelName;
    const rest = kit[ch].rest ?? KIT[ch].rest;
    const value =
      ch === 'color'
        ? toHex(kit.color.rest ?? [0, 0, 0, 0])
        : Array.isArray(rest)
          ? [...rest]
          : (rest ?? 0);
    return { ...track, keys: track.keys.map((key) => ({ ...key, value })) };
  });
}

/** The tracks edit time and values. A key keeps its authored stop's curve when moved. */
export function stopsOf(
  tracks: readonly SampledTrack<unknown>[],
  period: number,
  delayBy: Delays = {},
): Stop[] {
  const byAt = new Map<number, { source: Stop | undefined; index: number; stop: Stop }[]>();
  for (const track of tracks) {
    const ch = track.label as ChannelName;
    const delay = delayBy[ch] ?? 0;
    for (const key of track.keys) {
      const origin = typeof key.easing === 'function' ? sources.get(key.easing) : undefined;
      const prior = origin?.stop;
      const at =
        prior !== undefined && timeOf(prior.at, period, delay) === key.t
          ? prior.at
          : period === 0 || delay >= period
            ? Number(period > 0 && key.t >= period)
            : Math.max(0, Math.min(1, (key.t - delay) / (period - delay)));
      const entries = byAt.get(at) ?? [];
      let entry = entries.find(
        ({ source, stop }) => source === prior && stop.delta[ch] === undefined,
      );
      if (entry === undefined) {
        entry = {
          source: prior,
          index: origin?.index ?? Infinity,
          stop: { at, delta: {}, ...(prior?.ease !== undefined ? { ease: prior.ease } : {}) },
        };
        entries.push(entry);
        byAt.set(at, entries);
      }
      (entry.stop.delta as Record<string, unknown>)[ch] = key.value;
      const handles = prior?.handles?.[ch];
      if (handles !== undefined) entry.stop.handles = { ...entry.stop.handles, [ch]: handles };
    }
  }
  return [...byAt.entries()]
    .sort(([a], [b]) => a - b)
    .flatMap(([, entries]) => entries.sort((a, b) => a.index - b.index).map(({ stop }) => stop));
}
