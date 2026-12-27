import { numericOf } from '../../engine/fold/channels.js';
import { refuse } from '../../refuse.js';
import type { Channel } from '../../types.js';
import {
  type KeyHandles,
  type KeyPath,
  pathOf,
  placeOnPath,
  still,
  tangentAt,
} from './key-path.js';
import { locate } from './key-segment.js';
import type { Track } from './patch.js';

/**
 * Turns a subject to face the way it travels, as SVG's `<animateMotion rotate="auto">` and Lottie's
 * auto-orient do: `keys` writes `channel` as the angle of the direction the 2D vector track `along`
 * moves in at each phase, its tangent, plus `offset`. The angle is in the unit of a full `turn`
 * the kit's `channel` vouches for, as `angle()` makes it, else degrees; `offset` is in the same
 * unit, so `rotate="auto-reverse"` is half a turn. It follows the path's shape, curved by
 * {@link Keyframe.handles | handles} and paced by {@link KeysOptions.pace | pace}, not its speed:
 * an easing does not turn it. Where the path stands still, it keeps the last direction it had,
 * or the first it will have before it moves. A `from: 'current'` start does not turn it.
 *
 * @category patch
 */
export interface KeyFace<O> {
  /** The angle channel it writes, which no stop may key. It waits by `delayBy` as `along` does, and
   *  can hold any number. */
  readonly channel: {
    [K in keyof O]-?: unknown extends O[K]
      ? `${Exclude<K, symbol>}`
      : NonNullable<O[K]> extends number
        ? number extends O[K]
          ? `${Exclude<K, symbol>}`
          : never
        : never;
  }[keyof O];
  /** The track it follows: every stop that keys it holds two numbers, x then y. */
  readonly along: {
    [K in keyof O]-?: unknown extends O[K]
      ? `${Exclude<K, symbol>}`
      : NonNullable<O[K]> extends readonly number[]
        ? `${Exclude<K, symbol>}`
        : never;
  }[keyof O];
  /** Added to the angle, in its unit. Default 0. */
  readonly offset?: number;
}

/** What a face track reads: the track it follows, and the angle's unit and offset. */
export interface Face {
  along: Track;
  path: KeyPath;
  /** A full turn in the angle's unit. */
  turn: number;
  offset: number;
}

/**
 * Throws where `face` cannot follow the stops given, or names a channel missing from `writes`, which
 * a mix takes a patch's channels from: see `KeyFace`.
 */
export function checkFace<O>(
  face: KeyFace<O>,
  stops: readonly { readonly delta: object }[],
  writes: readonly PropertyKey[],
): void {
  const { channel, along, offset } = face;
  if (offset !== undefined && !Number.isFinite(offset))
    refuse('keys', 'face.offset', 'a finite number', offset);
  if (channel === along) refuse('keys', 'face.channel', 'a channel other than face.along', channel);
  let keyed = false;
  for (let i = 0; i < stops.length; i++) {
    const { delta } = stops[i] as { delta: Record<string, unknown> };
    if (Object.hasOwn(delta, channel))
      throw new Error(`blits: keys() stops[${i}] keys ${channel}, which face writes`);
    if (!Object.hasOwn(delta, along)) continue;
    keyed = true;
    const v = delta[along];
    if (!(Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'number')))
      throw new Error(`blits: keys() face follows ${along}, but stops[${i}] holds no [x, y] there`);
  }
  if (!keyed) throw new Error(`blits: keys() face follows ${along}, which no stop keys`);
  for (const name of [channel, along])
    if (!writes.some((w) => String(w) === name))
      throw new Error(
        `blits: keys() face needs ${name} in the patch's writes; add it there, or call keys again`,
      );
}

/** The track that writes `face.channel`, following `along`, whose stops carried `handles`. */
export function faceTrack<O>(
  face: KeyFace<O>,
  along: Track,
  handles: readonly (KeyHandles | undefined)[],
  kit: Partial<Record<string, Channel<unknown>>> | undefined,
): Track {
  const channel = kit?.[face.channel];
  const path = pathOf(
    along.all.map((pt) => pt.value),
    handles,
    along.path?.pace,
    along.path?.ease,
    true,
  ) as KeyPath;
  return {
    channel: face.channel,
    all: along.all,
    tail: along.tail,
    ats: along.ats,
    tailAts: null,
    delay: along.delay,
    lerp: undefined,
    standaloneLerp: channel?.lerp as Track['standaloneLerp'],
    // A path keeps it off lanes and the GPU, which read stops: only `faceAt` knows its value.
    path,
    numbers: null,
    face: {
      along,
      path,
      turn: (channel === undefined ? undefined : numericOf(channel)?.turn) ?? 360,
      offset: face.offset ?? 0,
    },
  };
}

const way = [0, 0];

/** The angle a face track writes at `phase`, its own delay already applied. */
export function faceAt(face: Face, phase: number): number {
  const d = directionAt(face, phase);
  const angle = still(d)
    ? 0
    : (Math.atan2(d[1] as number, d[0] as number) * face.turn) / (2 * Math.PI);
  return angle + face.offset;
}

/** Which way the track a face follows heads at `phase`: see `KeyFace` where it stands still. */
function directionAt(face: Face, phase: number): number[] {
  const { along, path } = face;
  const all = along.all;
  const n = all.length;
  if (path.pace === 'path') {
    const { k, f } = placeOnPath(
      path,
      n,
      (all[0] as { at: number }).at,
      all[n - 1]?.at ?? 0,
      phase,
    );
    if (k > 0 && !still(spanWay(face, k, f))) return way;
    return around(face, k > 0 ? k : 1, k > 0);
  }
  const lo = locate(along.ats, 0, 1, n, phase);
  if (lo < 0) return around(face, 1, false);
  if (lo >= n) return around(face, n - 1, true);
  const b = all[lo] as { at: number; ease?: (u: number) => number };
  // At a stop it keeps the way it came in.
  if (phase === b.at) return around(face, lo, true);
  const aAt = (all[lo - 1] as { at: number }).at;
  const u = (phase - aAt) / (b.at - aAt);
  if (!still(spanWay(face, lo, b.ease ? b.ease(u) : u))) return way;
  return around(face, lo, true);
}

/** Segment `k`'s direction `eased` of the way along, into `way`. */
function spanWay(face: Face, k: number, eased: number): number[] {
  const all = face.along.all;
  return tangentAt(
    face.path,
    k,
    (all[k - 1] as { value: unknown }).value as number[],
    (all[k] as { value: unknown }).value as number[],
    eased,
    way,
  );
}

/**
 * The nearest direction to segment `k` where the path moves: the end of `k` or one before it
 * first where `back`, then the start of one after it. All zero where the path never moves.
 */
function around(face: Face, k: number, back: boolean): number[] {
  const last = face.along.all.length - 1;
  if (back)
    for (let j = Math.min(k, last); j >= 1; j--) if (!still(spanWay(face, j, 1))) return way;
  for (let j = back ? k + 1 : Math.max(k, 1); j <= last; j++)
    if (!still(spanWay(face, j, 0))) return way;
  way[0] = 0;
  way[1] = 0;
  return way;
}
