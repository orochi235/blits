import type { Remap } from '../../../types.js';
import { CURVES, type Curve, curveData } from './easing.js';
import { type Remapped, remapFor } from './remap.js';

/**
 * A stretch of a remap's pass over which its source time runs one way, or stands still. The one after
 * a stretch of no length may run the same way it does.
 *
 * @category voice
 */
export interface RemapStretch {
  /** Where in the pass it starts and ends, ms on the voice's own clock: equal where the curve jumps back. */
  readonly at: readonly [from: number, to: number];
  /** The source time it plays from and to, ms, as `sourceAt` gives it. */
  readonly source: readonly [from: number, to: number];
}

/** A place on a curve: how far through the pass, and the curve there. */
type Point = readonly [u: number, y: number];

/** How many points of a curve known only as a function are read, looking for where it turns. */
const LOOKS = 512;

/** What a function's own arithmetic may leave between two readings that mean the same. */
const NOISE = 1e-12;

/**
 * The stretches of one pass of a voice cued with `remap` over which its source time runs one way,
 * in order, for a patch of `duration`. A curve that never turns back has one, steps and flats
 * included; `{ linear: [0, 1, 0] }` has two. Each starts where the one before it ended, so a host
 * that crosses the source's marks, such as a timeline that fires events, takes each stretch as a run
 * of its own and misses none between two frames. A curve that jumps against the way it was going has a
 * stretch of no length there, whatever it does next: a hold goes with the stretch before it, but one
 * right after such a jump with the stretch after. A function easing is read at 512 points, so a turn and its return
 * between two of them do not show.
 *
 * @category voice
 */
export function remapStretches(remap: Remap, duration: number): readonly RemapStretch[] {
  const r = remapFor(remap, duration, false);
  const points = r.curve === null ? ends(null) : pointsOn(r.curve);
  const out: { at: [number, number]; source: [number, number] }[] = [];
  let way = 0;
  // Whether the last stretch is a jump against the way before it, which nothing later joins.
  let jumped = false;
  for (let i = 1; i < points.length; i++) {
    const a = place(r, points[i - 1] as Point);
    const b = place(r, points[i] as Point);
    const next = Math.sign(b.source - a.source);
    const last = out[out.length - 1];
    const goesOn = next === 0 || way === 0 || next === way;
    if (last !== undefined && goesOn && !(jumped && b.at > a.at)) {
      last.at[1] = b.at;
      last.source[1] = b.source;
      way ||= next;
    } else {
      out.push({ at: [a.at, b.at], source: [a.source, b.source] });
      way = next;
      jumped = last !== undefined && b.at === a.at;
    }
  }
  return out;
}

const clockTime = new Float64Array(1);
const clockBits = new BigUint64Array(clockTime.buffer);

function place(r: Remapped, [u, y]: Point): { at: number; source: number } {
  let at = u * r.length;
  if (u > 0 && u < 1 && r.length > 0 && at / r.length < u) {
    // The rounded product can fall below the requested phase when read back on the clock.
    clockTime[0] = at;
    clockBits[0] = (clockBits[0] as bigint) + 1n;
    at = clockTime[0] as number;
  }
  return { at, source: y === 1 ? r.to : r.from + y * (r.to - r.from) };
}

const ends = (c: Curve | null): Point[] => [
  [0, c === null ? 0 : c(0)],
  [1, c === null ? 1 : c(1)],
];

/** Points of a curve over 0..1, in order, between each two of which it runs one way. */
function pointsOn(c: Curve): Point[] {
  const data = curveData(c);
  if (data === undefined) return sampled(c);
  if (data[0] === CURVES.points) return corners(c, data);
  // Steps only ever rise.
  return data[0] === CURVES.bezier ? extrema(data) : ends(c);
}

/** A `linear` easing's points inside the pass: at one input it arrives at the first and leaves from the last. */
function corners(c: Curve, data: readonly number[]): Point[] {
  const from = data[1] as number;
  const n = data[2] as number;
  const x = (i: number) => data[from + 2 * i];
  const out: Point[] = [[0, c(0)]];
  for (let i = 0; i < n; i++) {
    const u = x(i) as number;
    if (!(u > 0 && u <= 1)) continue;
    if (i > 0 && i + 1 < n && x(i - 1) === u && x(i + 1) === u) continue;
    out.push([u, data[from + 2 * i + 1] as number]);
  }
  out.push([1, c(1)]);
  return out;
}

/** A bezier's ends, and where between them its output turns: the roots of a third of y'(t). */
function extrema(data: readonly number[]): Point[] {
  const [, x1, y1, x2, y2] = data as [number, number, number, number, number];
  const a = 1 - 3 * (y2 - y1);
  const b = 2 * (y2 - 2 * y1);
  const under = b * b - 4 * a * y1;
  const roots: number[] = [];
  if (under > 0) {
    // Whichever sum does not cancel, so a near-straight cubic keeps its roots.
    const q = -(b + (b < 0 ? -1 : 1) * Math.sqrt(under)) / 2;
    roots.push(q / a, y1 / q);
  }
  const on = (t: number, p1: number, p2: number) => {
    const s = 1 - t;
    return 3 * s * s * t * p1 + 3 * s * t * t * p2 + t * t * t;
  };
  const turns = roots
    .filter((t) => t > 0 && t < 1)
    .sort((s, t) => s - t)
    .map((t): Point => [on(t, x1, x2), on(t, y1, y2)]);
  return [[0, 0], ...turns, [1, 1]];
}

/**
 * A function read at even points, with each turn found between the two either side of it, and both
 * sides of a jump back given at one place.
 */
function sampled(c: Curve): Point[] {
  const out: Point[] = [[0, c(0)]];
  let way = 0;
  for (let i = 1; i <= LOOKS; i++) {
    const [, was] = out[out.length - 1] as Point;
    const u = i / LOOKS;
    let y = c(u);
    let next = Math.abs(y - was) <= NOISE ? 0 : Math.sign(y - was);
    if (next === 0) continue;
    if (way !== 0 && next !== way) {
      // Every reading since the last one kept was level with it, so the turn is about the last of them.
      out.pop();
      const [before] = out[out.length - 1] as Point;
      const turn = turnOf(c, Math.max((i - 2) / LOOKS, before), (i - 1) / LOOKS, u, way);
      out.push([turn.u, turn.y]);
      if (turn.low !== undefined) {
        out.push([turn.u, turn.low]);
        // From the far side of the jump the curve may go on, stand, or turn again by this reading.
        if (Math.abs(y - turn.low) <= NOISE) y = turn.low;
        else next = Math.sign(y - turn.low);
      }
    }
    out.push([u, y]);
    way = next;
  }
  const [u, y] = out[out.length - 1] as Point;
  if (u < 1) {
    const end = c(1);
    // Within noise of the last reading, so it is no turn.
    out.push([1, (end - y) * way < 0 ? y : end]);
  }
  return out;
}

/** What a function's arithmetic may leave between two readings of one hold, looking for its end. */
const LEVEL = 8 * Number.EPSILON;

/**
 * Where a function that rose, or with `way` -1 fell, turns between `lo` and `hi`: the most extreme
 * reading found from the one at `best` on, and where it holds there, the last time it does. `low` is
 * the far side of the jump it turns by, undefined where it turns by none.
 */
function turnOf(
  c: Curve,
  lo: number,
  best: number,
  hi: number,
  way: number,
): { u: number; y: number; low: number | undefined } {
  let a = lo;
  let u = best;
  let b = hi;
  let y = c(u);
  while (b - a > 1e-12) {
    const right = b - u >= u - a;
    const p = right ? u + (b - u) / 2 : a + (u - a) / 2;
    const at = c(p);
    const more = (at - y) * way;
    if (more > LEVEL || (right && more >= -LEVEL)) {
      if (right) a = u;
      else b = u;
      u = p;
      if (more > 0) y = at;
    } else if (right) b = p;
    else a = p;
  }
  // A slope's change shrinks with the distance it is read over, and a vertical curve's more slowly;
  // a jump's does not.
  const low = c(b);
  const drop = (y - low) * way;
  const jumps = drop > NOISE && drop > ((y - c(Math.min(1, u + 1e-9))) * way) / 2;
  return jumps ? { u: b, y, low } : { u, y, low: undefined };
}
