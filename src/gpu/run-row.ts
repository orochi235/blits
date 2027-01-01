import { Loans } from '../nest.js';
import { shortWay } from '../values/geometry/turns.js';
import {
  BOUND,
  backsAtRest,
  crossingAt,
  EASED,
  lengthOf,
  STOP,
  speedLeft,
} from '../values/motion/laws/closed.js';
import type { Form } from '../values/motion/laws/forms.js';
import type { Segment } from '../values/motion/laws/stretch.js';
import type { Motions } from '../values/motion/motions.js';
import { putTime, SECOND } from './anchors.js';
import { join } from './region.js';
import { angleStop, cutOffset } from './turns.js';
import { BRANCH_SHIFT, Branch, marginsAt, releaseLowAt } from './wgsl/closed.js';
import { MAX_F32 } from './wgsl/literal.js';

/** The most axes a bounded glide's row carries branches for, all of them below `SECOND`. */
export const BOUND_AXES = (Math.log2(SECOND) - BRANCH_SHIFT) / 2;

/**
 * How many numbers a law's row takes: its release time, flags and ms, then on each axis where it is
 * released, its velocity and its goal, and but for a tween how far it is released from the goal,
 * and for a bounded glide when it crosses an edge. Time residuals follow the axis data.
 * The width is 0 where no subject has said how many axes.
 */
export const runWidth = (form: Form, axes: number, turned = false): number =>
  axes < 0
    ? 0
    : releaseLowAt(form, axes, turned) + 1 + (form === EASED ? 1 : form === BOUND ? axes : 0);

const releases = new Loans((n) => new Float64Array(n));

/** Scales squared length margins without squaring the authored units. */
function lengthMargin(
  rows: Float32Array,
  margin: number,
  scaleAt: number,
  settle: number,
  values: Float64Array,
  from: number,
  n: number,
): void {
  const length = lengthOf(values, from, n);
  const scale = Math.fround(Math.min(MAX_F32, Math.max(2 ** -126, settle, length)));
  rows[margin] = ((length - settle) / scale) * (length / scale + settle / scale);
  rows[scaleAt] = scale;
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
  const apart = o + 3 + 3 * n;
  const releaseLow = o + releaseLowAt(law[0] as Form, n, motions.turns != null);
  let stopped = 0;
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
      putTime(rows, apart + n + i, releaseLow + 1 + i, Math.min(cross * 1000, MAX_F32));
      if (cross === 0 && law[4] === STOP) stopped |= 1 << i;
    }
  }
  putTime(rows, o, releaseLow, seg.at - anchor);
  rows[o + 1] = word;
  if (law[0] === EASED) putTime(rows, o + 2, releaseLow + 1, seg.ms);
  else rows[o + 2] = seg.ms;
  for (let i = 0; i < n; i++) {
    const release = seg.x0[i] as number;
    const goal = seg.to[i] as number;
    const turn = motions.turns?.[i] ?? 0;
    if (turn > 0 && law[0] === EASED) {
      const travel = goal - release;
      const offset = cutOffset(release, travel, turn);
      putTime(rows, o + 3 + i, o + 3 + n + i, offset);
      putTime(rows, o + 3 + 2 * n + i, apart + i, offset + travel);
      rows[apart + n + i] = angleStop(release, turn);
      rows[apart + 2 * n + i] = angleStop(goal, turn);
      continue;
    }
    if (turn > 0) {
      const shifted = shortWay(goal, turn) + (release - goal);
      const turns = Math.round((shifted - shortWay(release, turn)) / turn);
      rows[o + 3 + i] = angleStop(release, turn) + turns * Math.fround(turn);
      rows[o + 3 + 2 * n + i] = angleStop(goal, turn);
    } else {
      rows[o + 3 + i] = release;
      rows[o + 3 + 2 * n + i] = goal;
    }
    const v = seg.v0[i] as number;
    if (law[0] === EASED) {
      rows[o + 3 + n + i] = v;
      continue;
    }
    rows[o + 3 + n + i] = v;
    rows[apart + i] = release - goal;
  }
  if (law[0] === EASED) return;
  const settle = law[1] as number;
  const margins = o + marginsAt(law[0] as Form, n);
  if (settle < 0) {
    const initial = releases.take(2 * n);
    try {
      for (let i = 0; i < n; i++) {
        const free = (stopped & (1 << i)) === 0;
        initial[i] = free ? (seg.x0[i] as number) - (seg.to[i] as number) : 0;
        initial[n + i] = free ? (seg.v0[i] as number) : 0;
      }
      lengthMargin(rows, margins, margins + 2, -settle, initial, 0, n);
      lengthMargin(rows, margins + 1, margins + 3, -settle, initial, n, n);
    } finally {
      releases.give();
    }
  } else {
    for (let i = 0; i < n; i++) {
      const free = (stopped & (1 << i)) === 0;
      const distance = free ? Math.abs((seg.x0[i] as number) - (seg.to[i] as number)) : 0;
      const speed = free ? Math.abs(seg.v0[i] as number) : 0;
      rows[margins + i] = distance - settle;
      rows[margins + n + i] = speed - settle;
    }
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
