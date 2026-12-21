import type { Widen } from '../types/motion.js';
import { axes, type Value } from '../values/motion/motion.js';

/**
 * A pointer's recent path, for the velocity it is let go at.
 *
 * @category fling
 */
export interface Track<V extends Value = number> {
  /**
   * Where it was at finite `t`, ms; samples must come in time order, each as wide as the track's
   * `axes`. One at the time of the last replaces it.
   */
  add(t: number, x: V): void;
  /**
   * Units per second at `at`, default the latest sample: the least-squares slope of the samples
   * within `ms` of the latest, from the start of the last pause longer than `stop` on, or zero once
   * the latest is more than `stop` ms before `at`, or with fewer than two samples.
   */
  velocity(at?: number): Widen<V>;
  clear(): void;
}

interface TrackOptions {
  /** How far back the slope reads, ms. Default 100. */
  ms?: number;
  /** How long a pointer can sit still before letting go and still fling, ms. Default 40. */
  stop?: number;
}

/**
 * Tracks a pointer's velocity from its samples, with no listeners of its own: anything that can give
 * a time and a position can feed it. `axes` is how many numbers each sample holds; leave it out to
 * track a plain number. A track with no samples reads a zero that wide.
 *
 * @category fling
 */
export function track<V extends number = number>(
  opts?: TrackOptions & { axes?: undefined },
): Track<V>;
export function track<V extends readonly number[]>(
  opts: TrackOptions & { axes: V['length'] },
): Track<V>;
export function track<V extends Value>(opts: TrackOptions & { axes?: number } = {}): Track<V> {
  const span = opts.ms ?? 100;
  const stop = opts.stop ?? 40;
  if (!(span > 0 && span < Number.POSITIVE_INFINITY) || !(stop >= 0))
    throw new RangeError('blits: a track takes a positive, finite ms and a stop of 0 or more');
  const scalar = opts.axes === undefined;
  const width = opts.axes ?? 1;
  if (!(Number.isInteger(width) && width > 0))
    throw new RangeError('blits: a track takes a whole number of axes, 1 or more');
  const ts: number[] = [];
  const xs: number[][] = [];
  return {
    add(t, x) {
      if (!Number.isFinite(t)) throw new RangeError('blits: a track takes finite sample times');
      const at = axes(x);
      if (at.length !== width)
        throw new RangeError(
          `blits: a track of samples ${width} wide takes none ${at.length} wide; make it with axes: ${at.length}`,
        );
      // A second sample at the same time replaces the first, so a burst within one tick stays one.
      if (ts.length > 0 && ts[ts.length - 1] === t) {
        xs[xs.length - 1] = at;
        return;
      }
      // A pause longer than `stop` ends the path before it: the slope reads on from where it sat.
      let drop = t - (ts[ts.length - 1] as number) > stop ? ts.length - 1 : 0;
      ts.push(t);
      xs.push(at);
      while (t - (ts[drop] as number) > span) drop++;
      if (drop > 0) {
        ts.splice(0, drop);
        xs.splice(0, drop);
      }
    },
    velocity(at) {
      const n = ts.length;
      const out = new Array<number>(width).fill(0);
      const last = ts[n - 1] as number;
      if (n >= 2 && !((at ?? last) - last > stop)) {
        let mt = 0;
        for (const t of ts) mt += t - last;
        mt /= n;
        let tt = 0;
        for (const t of ts) tt += (t - last - mt) ** 2;
        if (tt > 0)
          for (let k = 0; k < width; k++) {
            let mx = 0;
            for (const x of xs) mx += x[k] as number;
            mx /= n;
            let tx = 0;
            for (let i = 0; i < n; i++)
              tx += ((ts[i] as number) - last - mt) * (((xs[i] as number[])[k] as number) - mx);
            out[k] = (tx / tt) * 1000;
          }
      }
      return (scalar ? out[0] : out) as Widen<V>;
    },
    clear() {
      ts.length = 0;
      xs.length = 0;
    },
  };
}
