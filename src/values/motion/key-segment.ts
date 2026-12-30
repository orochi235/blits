import type { Curve } from './easing/easing.js';
import { type KeyPath, spot, spotAt } from './key-path.js';
import type { Point, Track } from './patch.js';

/** What `segment` found: nothing to read, one value, or a segment to interpolate along. */
export const NOTHING = 0;
export const AT = 1;
export const BETWEEN = 2;

/**
 * Where `segment` and `place` leave a track's reading: the value, or the segment's two ends, how far
 * along it is, and the easing that says so, with the progress and phase that easing runs over and
 * whether it leaves `base`. Read it before anything else reads a track.
 */
export const seg = {
  a: undefined as unknown,
  b: undefined as unknown,
  u: 0,
  eased: 0,
  first: false,
  len: 0,
  ease: undefined as Curve | undefined,
  /** The stop read or the segment ends at, from 0: an index in the track's `all`, or with a base, 0 for that and then its `tail`. */
  k: 0,
};

/** A track's phase once its channel's own delay applies. */
export function shifted(track: Track, phase: number, duration: number): number {
  return shift(track.delay, phase, duration);
}

/** A phase once a channel's delay of `delay` ms in a duration of `duration` applies. */
export function shift(delay: number, phase: number, duration: number): number {
  if (delay === 0 || duration === 0 || (duration === Infinity && Number.isFinite(delay)))
    return phase;
  // The channel travels in what is left after its wait, so it lands with the rest at phase 1.
  if (delay >= duration) return phase >= 1 ? 1 : 0;
  return Math.max(0, (phase * duration - delay) / (duration - delay));
}

/**
 * Where `phase` falls among `n` stop phases `ats[off + k * stride]`, in order: -2 for no stops, -1
 * at or before the first, `n` at or past the last, and otherwise the first stop past it, where the
 * segment from the one before ends. `segment` and `readNumber` make the same search.
 */
export function locate(
  ats: ArrayLike<number>,
  off: number,
  stride: number,
  n: number,
  phase: number,
): number {
  if (n === 0) return -2;
  if (phase >= (ats[off + (n - 1) * stride] as number)) return n;
  if (phase <= (ats[off] as number)) return -1;
  return firstPast(ats, off, stride, 1, n - 1, phase);
}

/** The first of stops `lo` to `hi` whose phase is at or past `phase`, the last known to be. */
function firstPast(
  ats: ArrayLike<number>,
  off: number,
  stride: number,
  lo: number,
  hi: number,
  phase: number,
): number {
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((ats[off + mid * stride] as number) >= phase) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

/** How far along a segment from phase `a` to `b` a phase is, before easing. */
export function fraction(phase: number, a: number, b: number): number {
  return (phase - a) / (b - a);
}

/**
 * Finds where one track is at a phase, into `seg`: the search `read` and a lane folding stops
 * straight into a subject's values both make. `base` stands in for the value at
 * phase 0, which is how `from: 'current'` starts a voice wherever the subject already is.
 */
export function segment(track: Track, phase: number, base: unknown): number {
  if (track.all.length === 0) return NOTHING;
  let lo: number;
  const o = base === undefined ? 0 : 1;
  const pts = o === 0 ? track.all : track.tail;
  if (o === 0) {
    const n = pts.length;
    lo = locate(track.ats, 0, 1, n, phase);
    if (lo === -2) return NOTHING;
    if (lo === -1 || lo === n) {
      seg.k = lo === -1 ? 0 : n - 1;
      seg.a = (pts[seg.k] as Point).value;
      return AT;
    }
  } else {
    // Stop 0 is `base`, at phase 0, and stop k is the tail's k - 1.
    const n = pts.length + 1;
    if (phase <= 0) {
      seg.k = 0;
      seg.a = base;
      return AT;
    }
    const last = pts[pts.length - 1] as Point | undefined;
    if (last === undefined || phase >= last.at) {
      seg.k = n - 1;
      seg.a = last === undefined ? base : last.value;
      return AT;
    }
    track.tailAts ??= pts.map((pt) => pt.at);
    lo = firstPast(track.tailAts, -1, 1, 1, n - 1, phase);
  }
  const b = pts[lo - o] as Point;
  if (phase === b.at) {
    seg.k = lo;
    seg.a = b.value;
    return AT;
  }
  const aAt = lo - 1 < o ? 0 : (pts[lo - 1 - o] as Point).at;
  const u = fraction(phase, aAt, b.at);
  // Before any of `seg` is written, so an easing that reads stops itself cannot overwrite it.
  const eased = b.ease ? b.ease(u) : u;
  seg.a = lo - 1 < o ? base : (pts[lo - 1 - o] as Point).value;
  seg.b = b.value;
  seg.u = u;
  seg.eased = eased;
  seg.first = lo - 1 < o;
  seg.len = b.at - aAt;
  seg.ease = b.ease;
  seg.k = lo;
  return BETWEEN;
}

/** The value of the stop at index `k`, counted as `seg.k` is. */
export function stopAt(track: Track, base: unknown, k: number): unknown {
  if (base === undefined) return (track.all[k] as Point).value;
  return k === 0 ? base : (track.tail[k - 1] as Point).value;
}

/** What turns an index counted as `seg.k` is into one in the track's `all`. */
export function authored(track: Track, base: unknown): number {
  return base === undefined ? 0 : track.all.length - track.tail.length - 1;
}

function lastPathPhase(track: Track, path: KeyPath, first: number): number {
  return path.to.length === 1 ? first : (track.all[track.all.length - 1] as Point).at;
}

/** How much time the authored stops give whole-path pacing, where they use it. */
export function authoredPathSpan(track: Track): number | undefined {
  const path = track.path;
  if (path === null || path.pace !== 'path') return undefined;
  const first = (track.all[0] as Point).at;
  return lastPathPhase(track, path, first) - first;
}

/**
 * Finds where one track is at a phase, into `seg`, as `segment` does, for a track traveling `path`:
 * under a `'path'` pace, by the length of the whole of it. A value and the heading `face` gives it
 * are both placed here. `path` starts at `base` where there is one.
 */
export function place(track: Track, path: KeyPath | null, phase: number, base: unknown): number {
  if (path === null || path.pace !== 'path') return segment(track, phase, base);
  const all = track.all;
  const n = path.to.length;
  const first = base === undefined ? (all[0] as Point).at : 0;
  const last = lastPathPhase(track, path, first);
  // Its ends are held as they were authored, whatever its easing gives there.
  if (phase <= first || phase >= last) {
    seg.k = phase >= last ? n - 1 : 0;
    seg.a = stopAt(track, base, seg.k);
    seg.len = last - first;
    return AT;
  }
  const u = fraction(phase, first, last);
  // Before any of `seg` or `spot` is written, as in `segment`.
  spotAt(path, path.ease ? path.ease(u) : u);
  const { k, f } = spot;
  seg.a = stopAt(track, base, k - 1);
  seg.b = stopAt(track, base, k);
  seg.u = u;
  seg.eased = f;
  seg.first = base !== undefined;
  seg.len = last - first;
  seg.ease = path.ease;
  seg.k = k;
  return BETWEEN;
}
