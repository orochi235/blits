import { curve, type Kit, mixHex, oklab, toHex } from '@msb235/blits';
import type { SampledTrack } from '@weasel-js/animator';
import type { EasingSpec } from '@weasel-js/core';
import type { Stop } from './composition';
import { type Ease, toBlits, toWeasel } from './easing';
import { CHANNELS, type ChannelName, type Mixed } from './kit';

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

/** The curves `tracksOf` gave keys that follow the patch's ease, which `stopsOf` leaves unset. */
const inherits = new WeakSet<object>();

/** How the timeline shows an ease a key follows, as a curve of its own `stopsOf` knows. */
function inherited(e: Ease): EasingSpec | undefined {
  if (e === 'linear') return undefined;
  const shown = toWeasel(e);
  const own =
    typeof shown === 'object'
      ? { bezier: shown.bezier }
      : typeof shown === 'function'
        ? shown
        : (
            (c) => (u: number) =>
              c(u)
          )(curve(e));
  inherits.add(own);
  return own;
}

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
  return ordered.map((ch) => {
    const interpolate = interpolateOf(ch, cx.kit);
    const delay = cx.delayBy?.[ch] ?? 0;
    return {
      kind: 'sampled',
      label: ch,
      keys: stops
        .filter((s) => s.delta[ch] !== undefined)
        .map((s) => {
          const follows = cx.easeBy?.[ch] ?? cx.ease;
          const easing =
            s.ease !== undefined
              ? toWeasel(s.ease)
              : follows === undefined
                ? undefined
                : inherited(follows);
          return {
            t: timeOf(s.at, period, delay),
            value: s.delta[ch],
            ...(easing ? { easing } : {}),
          };
        }),
      ...(interpolate ? { interpolate: interpolate as never } : {}),
      onTick: () => {},
    };
  });
}

/**
 * The stops `tracks` hold. A key keeps the time of the stop in `previous` it came from. One that
 * follows the patch's ease, or has an ease blits cannot hold as data, a function of your own, has none.
 */
export function stopsOf(
  tracks: readonly SampledTrack<unknown>[],
  period: number,
  previous: readonly Stop[] = [],
  delayBy: Delays = {},
): Stop[] {
  const byAt = new Map<number, Stop[]>();
  for (const track of tracks) {
    const ch = track.label as ChannelName;
    const delay = delayBy[ch] ?? 0;
    const old = previous.filter((stop) => stop.delta[ch] !== undefined);
    const lastAt = new Map<number, number>();
    for (const [i, key] of track.keys.entries()) {
      const ordinal = old.length === track.keys.length ? old[i] : undefined;
      const dated =
        ordinal && timeOf(ordinal.at, period, delay) === key.t
          ? ordinal
          : old.find((stop) => timeOf(stop.at, period, delay) === key.t);
      const at =
        dated?.at ??
        (period === 0 || delay >= period
          ? Number(period > 0 && key.t >= period)
          : Math.max(0, Math.min(1, (key.t - delay) / (period - delay))));
      const ease =
        key.easing !== undefined && typeof key.easing !== 'string' && inherits.has(key.easing)
          ? undefined
          : (toBlits(key.easing) ?? undefined);
      const stops = byAt.get(at) ?? [];
      const after = lastAt.get(at) ?? -1;
      const found = stops.findIndex(
        (stop, index) =>
          index > after &&
          stop.delta[ch] === undefined &&
          JSON.stringify(stop.ease) === JSON.stringify(ease),
      );
      const index = found < 0 ? stops.length : found;
      const stop = stops[index] ?? { at, delta: {}, ...(ease === undefined ? {} : { ease }) };
      (stop.delta as Record<string, unknown>)[ch] = key.value;
      stops[index] = stop;
      lastAt.set(at, index);
      byAt.set(at, stops);
    }
  }
  return [...byAt.values()].flat().sort((a, b) => a.at - b.at);
}
