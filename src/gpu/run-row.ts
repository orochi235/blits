import {
  BOUND,
  backsAtRest,
  closed,
  crossingAt,
  EASED,
  speedLeft,
} from '../values/motion/laws/closed.js';
import type { Form } from '../values/motion/laws/forms.js';
import type { Segment } from '../values/motion/laws/stretch.js';
import type { Motions } from '../values/motion/motions.js';
import { SECOND } from './anchors.js';
import { join } from './region.js';
import { BRANCH_SHIFT, Branch, LENGTH_SETTLED } from './wgsl/closed.js';
import { MAX_F32 } from './wgsl/literal.js';

/** The most axes a bounded glide's row carries branches for, all of them below `SECOND`. */
export const BOUND_AXES = (Math.log2(SECOND) - BRANCH_SHIFT) / 2;

/**
 * How many numbers a law's row takes: its release time, flags and ms, then on each axis where it is
 * released, its velocity and its goal, and but for a tween how far it is released from the goal,
 * and for a bounded glide when it crosses an edge. 0 where no subject has said how many axes.
 */
export const runWidth = (form: Form, axes: number): number =>
  axes < 0 ? 0 : 3 + (form === EASED ? 3 : form === BOUND ? 5 : 4) * axes;

/** `x` in f32, kept past `settle` where rounding both would have it within: one f32 step at most. */
function clearOf(x: number, settle: number): number {
  const at = Math.fround(settle);
  if (!(Math.abs(x) > settle && Math.abs(Math.fround(x)) <= at)) return x;
  return Math.sign(x) * Math.fround(at * (1 + 2 ** -24 + 2 ** -40));
}

// The release test uses the CPU solver; only its settle decision is kept.
let releaseScratch = new Float64Array(0);
function releaseSettled(law: Float64Array, n: number, seg: Segment): boolean {
  if (releaseScratch.length < n) releaseScratch = new Float64Array(n);
  return closed(
    law,
    undefined,
    n,
    seg.at,
    seg.ms,
    seg.x0,
    0,
    seg.v0,
    0,
    seg.to,
    0,
    seg.at,
    releaseScratch,
    releaseScratch,
    seg.edges,
    0,
    false,
  );
}

/**
 * Writes `seg` as a subject's run at `o` in `rows`, its release time counted from `anchor`. What
 * decides when a run turns, crosses or settles is worked out here in f64, as the CPU does, since
 * the release and the goal rounded apart could decide otherwise: how far apart they are, and a
 * bounded glide's branch on each axis, in the flags word, and when it crosses the edge.
 */
export function putRun<I>(
  rows: Float32Array,
  o: number,
  motions: Motions<I>,
  flags: number,
  seg: Segment,
  anchor: number,
): void {
  const n = motions.n;
  const law = motions.shape.law;
  let word = flags;
  if (law[0] !== EASED && (law[1] as number) < 0 && releaseSettled(law, n, seg))
    word |= LENGTH_SETTLED;
  const apart = o + 3 + 3 * n;
  if (law[0] === BOUND) {
    const tau = law[2] as number;
    for (let i = 0; i < n; i++) {
      const x0 = seg.x0[i] as number;
      const goal = seg.to[i] as number;
      const y0 = x0 - goal;
      const over = x0 + (seg.v0[i] as number) * tau - goal;
      const back =
        y0 * over > 0 || (over === 0 && backsAtRest(x0, goal, seg.edges?.[i], seg.edges?.[n + i]));
      const branch = back ? Branch.BACK : over === 0 ? Branch.COAST : Branch.CROSS;
      word += branch * 2 ** (BRANCH_SHIFT + 2 * i);
      const cross =
        branch === Branch.CROSS
          ? crossingAt(speedLeft(y0, seg.v0[i] as number, tau), tau)
          : MAX_F32;
      rows[apart + n + i] = Math.min(cross, MAX_F32);
    }
  }
  rows[o] = seg.at - anchor;
  rows[o + 1] = word;
  rows[o + 2] = seg.ms;
  for (let i = 0; i < n; i++) {
    rows[o + 3 + i] = seg.x0[i] as number;
    rows[o + 3 + 2 * n + i] = seg.to[i] as number;
    const v = seg.v0[i] as number;
    if (law[0] === EASED) {
      rows[o + 3 + n + i] = v;
      continue;
    }
    // Above 0 where each axis settles on its own.
    const settle = law[1] as number;
    const y0 = (seg.x0[i] as number) - (seg.to[i] as number);
    rows[o + 3 + n + i] = settle > 0 ? clearOf(v, settle) : v;
    rows[apart + i] = settle > 0 ? clearOf(y0, settle) : y0;
  }
}

/** Rows `dirty`, `bytes` apiece, as sorted `[start, end)` byte ranges, touching ones joined. */
export function rangesOf(dirty: Iterable<number>, bytes: number): [number, number][] {
  const out: [number, number][] = [];
  for (const row of [...dirty].sort((a, b) => a - b)) join(out, row * bytes, (row + 1) * bytes);
  return out;
}

/** Sorted, joined byte ranges `out` with `[from, to)` among them, joined where they touch. */
export function spliced(out: [number, number][], from: number, to: number): [number, number][] {
  const all: [number, number][] = [];
  let placed = false;
  for (const [a, b] of out) {
    if (!placed && from <= a) {
      join(all, from, to);
      placed = true;
    }
    join(all, a, b);
  }
  if (!placed) join(all, from, to);
  return all;
}
