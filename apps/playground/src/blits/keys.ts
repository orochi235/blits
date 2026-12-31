import { curve, type Kit, oklab, toHex } from '@msb235/blits';
import type { KeyEasing, SampledTrack } from '@weasel-js/animator';
import { alongSpan, pathOf } from '../../../../src/values/motion/key-path';
import type { Stop } from './composition';
import type { Ease } from './easing';
import { CHANNELS, type ChannelName, KIT, type Mixed } from './kit';

/** How a channel's track samples between authored values. */
function interpolateOf(ch: ChannelName, kit: Kit<Mixed>) {
  if (ch !== 'color') return kit[ch].lerp;
  const travel = kit.color.lerp ?? KIT.color.lerp;
  return travel && ((a: number, b: number, u: number) => toHex(travel(oklab(a), oklab(b), u)));
}

const firstAt = (stops: readonly Stop[], ch: ChannelName) =>
  stops.find((s) => s.delta[ch] !== undefined)?.at ?? 1;

/** What a keys patch's tracks sample by besides their stops. */
type Delays = Partial<Record<ChannelName, number>>;

/** The authored editing scale, including when playback has no duration. */
export const editingPeriod = (period: number) => period || 1000;

/** Whether a channel holds its first value throughout playback. */
const holds = (period: number, delay: number) => delay >= period;

/** When a key plays, or where it was authored in a channel that holds and plays none between its ends. */
const timeOf = (at: number, period: number, delay: number) =>
  holds(period, delay) ? at * editingPeriod(period) : delay + at * (period - delay);

/** The keyed channels whose delay lasts the whole patch, so the keys between their ends never play. */
export const heldChannels = (
  stops: readonly Stop[],
  period: number,
  delayBy: Delays = {},
): ChannelName[] =>
  CHANNELS.filter(
    (ch) => holds(period, delayBy[ch] ?? 0) && stops.some((s) => s.delta[ch] !== undefined),
  );

export interface TrackContext {
  /** The kit the voice plays in, whose color channel a color track travels as. */
  kit?: Kit<Mixed>;
  /** The patch's `ease` and `easeBy`, which a stop with no ease of its own follows. */
  ease?: Ease;
  easeBy?: Partial<Record<ChannelName, Ease>>;
  delayBy?: Delays;
  graph?: boolean;
}

/** The timeline carries the curve with a key when the key moves or changes value. */
const sources = new WeakMap<(t: number) => number, { stop: Stop; index: number }>();

const displayKeys = new WeakSet<(t: number) => number>();
export const isDisplayKey = (easing: KeyEasing | undefined): boolean =>
  typeof easing === 'function' && displayKeys.has(easing);

export const stopOfKey = (easing: KeyEasing | undefined): Stop | undefined =>
  typeof easing === 'function' ? sources.get(easing)?.stop : undefined;

/** Whether `given` is a key's own value or the copy `keys` keeps of it, which weasel's sampler passes on. */
function sameValue(own: unknown, given: unknown): boolean {
  if (!Array.isArray(own) || !Array.isArray(given)) return Object.is(own, given);
  return own.length === given.length && own.every((v, i) => Object.is(v, given[i]));
}

/** A keys patch's stops as the timeline's tracks, one per channel, in ms. */
export function tracksOf(
  stops: readonly Stop[],
  period: number,
  cx: TrackContext = {},
): SampledTrack<unknown>[] {
  const chronological = stops
    .map((stop, index) => ({ stop, index }))
    .sort((a, b) => a.stop.at - b.stop.at);
  const sorted = chronological.map(({ stop }) => stop);
  const keyed = CHANNELS.filter((ch) => stops.some((s) => s.delta[ch] !== undefined));
  const ordered = [...keyed].sort(
    (a, b) => firstAt(sorted, a) - firstAt(sorted, b) || CHANNELS.indexOf(a) - CHANNELS.indexOf(b),
  );
  const lanes = [...ordered, ...CHANNELS.filter((ch) => !keyed.includes(ch))];
  return lanes.map((ch) => {
    const delay = cx.delayBy?.[ch] ?? 0;
    const held = holds(period, delay);
    const first = sorted.find((s) => s.delta[ch] !== undefined)?.delta[ch];
    // Weasel passes only values to interpolate. The destination's ease identifies its segment,
    // including equal color values on different stops and keys copied during editing.
    let destination = -1;
    const handles: NonNullable<Stop['handles']>[ChannelName][] = [];
    const keys = chronological.flatMap(({ stop, index }) => {
      const authored = stop.delta[ch];
      if (authored === undefined) return [];
      const read = curve(stop.ease ?? cx.easeBy?.[ch] ?? cx.ease ?? 'linear');
      const segment = handles.length;
      handles.push(stop.handles?.[ch]);
      const easing = (u: number) => {
        destination = segment;
        return read(u);
      };
      sources.set(easing, { stop, index });
      const value = ch === 'offset' && Array.isArray(authored) ? [...authored] : authored;
      return [{ t: timeOf(stop.at, period, delay), value, easing }];
    });
    const initial = keys[0];
    const final = keys.at(-1);
    const authoredValues = keys.map(({ value }) => value);
    const values = authoredValues.map((value) =>
      ch === 'color' && typeof value === 'number' ? oklab(value) : value,
    );
    const path = held ? null : pathOf(values, handles, undefined, undefined);
    if (held && cx.graph && initial && final) {
      const end = editingPeriod(period);
      const display = (t: number, value: typeof final.value) => {
        const easing = (u: number) => (u < 1 ? 0 : 1);
        displayKeys.add(easing);
        return { t, value, easing };
      };
      const displayPoints = [];
      for (const key of keys) {
        if (key.value === initial.value) continue;
        const step = Math.max(Number.MIN_VALUE, key.t * Number.EPSILON);
        if (key.t > 0) displayPoints.push(display(key.t - step, initial.value));
        if (key.t < end) displayPoints.push(display(key.t + step, initial.value));
      }
      if (period === 0 || final.t < end)
        displayPoints.push(display(end, period === 0 ? initial.value : final.value));
      keys.push(...displayPoints);
      keys.sort((a, b) => a.t - b.t);
    }
    const fallback = interpolateOf(ch, cx.kit ?? KIT) as
      | ((a: unknown, b: unknown, u: number) => unknown)
      | undefined;
    const interpolate = held
      ? (a: unknown, b: unknown, u: number) => (cx.graph ? (u === 1 ? b : a) : first)
      : path === null
        ? fallback
        : (a: unknown, b: unknown, u: number) => {
            const segment = destination;
            destination = -1;
            const left = values[segment - 1];
            const right = values[segment];
            if (
              Array.isArray(left) &&
              Array.isArray(right) &&
              sameValue(authoredValues[segment - 1], a) &&
              sameValue(authoredValues[segment], b)
            ) {
              const value = alongSpan(path, segment, left, right, u);
              return ch === 'color' ? toHex(value) : value;
            }
            return fallback?.(a, b, u);
          };
    return {
      kind: 'sampled',
      label: ch,
      keys,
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
  held: readonly ChannelName[] = [],
): SampledTrack<unknown>[] {
  const empty = new Set(old.filter((track) => track.keys.length === 0).map((track) => track.label));
  return next.map((track) => {
    if (track.keys.length === 0) return track;
    if (held.some((ch) => ch === track.label)) {
      const prior = old.find((lane) => lane.label === track.label);
      const first = prior?.keys[0];
      if (first === undefined) return track;
      const times = new Set(prior?.keys.map((key) => key.t));
      return {
        ...track,
        keys: track.keys.map((key) =>
          stopOfKey(key.easing) || isDisplayKey(key.easing) || times.has(key.t)
            ? key
            : { ...key, value: first.value },
        ),
      };
    }
    if (!empty.has(track.label)) return track;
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
      if (isDisplayKey(key.easing)) continue;
      const value = key.value;
      const delta: Stop['delta'] | undefined =
        ch === 'offset'
          ? Array.isArray(value) &&
            value.length === 2 &&
            typeof value[0] === 'number' &&
            typeof value[1] === 'number'
            ? { offset: [value[0], value[1]] }
            : undefined
          : typeof value === 'number'
            ? { [ch]: value }
            : undefined;
      if (delta === undefined) continue;
      const origin = typeof key.easing === 'function' ? sources.get(key.easing) : undefined;
      const prior = origin?.stop;
      const at =
        prior !== undefined && timeOf(prior.at, period, delay) === key.t
          ? prior.at
          : Math.max(
              0,
              Math.min(
                1,
                holds(period, delay)
                  ? key.t / editingPeriod(period)
                  : (key.t - delay) / (period - delay),
              ),
            );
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
      entry.stop = { ...entry.stop, delta: { ...entry.stop.delta, ...delta } };
      const handles = prior?.handles?.[ch];
      if (handles !== undefined)
        entry.stop = { ...entry.stop, handles: { ...entry.stop.handles, [ch]: handles } };
    }
  }
  return [...byAt.entries()]
    .sort(([a], [b]) => a - b)
    .flatMap(([, entries]) => entries.sort((a, b) => a.index - b.index).map(({ stop }) => stop));
}
