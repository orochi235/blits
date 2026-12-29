import type { Bend, Channel, NumberChannel, Run, Trace, TraceOptions } from '../../types.js';
import { currentScalar } from '../fold/channels.js';
import { Store } from '../history/seek/store.js';
import { HeldPoses } from '../mix/held-poses.js';
import type { Mixer } from '../mix/mixer.js';
import { readingEach } from '../mix/refuse.js';
import { reading } from '../mix/signals/reading.js';
import { griddedIn } from '../time/grid.js';
import { type Bent, bowsOver, fitBent } from './trace-fit.js';
import { type Plan, planOf } from './trace-plan.js';
import { type Steps, stepRun, stepsIn } from './trace-steps.js';
import { timeRounding } from './trace-time.js';

/**
 * How far inside a sampled stretch its ends are read, ms, but for the window's own: a stretch ends
 * where a voice may jump, and its end is read on its own side of the jump.
 */
const NUDGE = 1e-6;

/**
 * The most times a trace reads, on its grid or the mix's: past it, a window and grid would run out of
 * memory. Not the points it gives, as a jump puts two or three at one time.
 */
const MAX_TIMES = 1_000_000;
/** The most bends one stretch may fit, each a read, before it is read on the grid instead. */
const MOST_BENDS = 8;

/** `mix.trace`: see `Mix.trace`. */
export function traceMix<I, O>(
  mix: Mixer<I, O>,
  from: number,
  to: number,
  opts: TraceOptions = {},
): Trace<I, O> {
  if (!(from <= to) || !Number.isFinite(from) || !Number.isFinite(to))
    throw new RangeError(`blits: a trace runs from a time to one no earlier, not ${from} to ${to}`);
  // Read once: the host may change its options after.
  const asked = opts.grid;
  const grid = asked ?? 5;
  const bending = opts.bends === true;
  if (!(grid > 0 && grid < Number.POSITIVE_INFINITY))
    throw new RangeError(`blits: a trace's grid is a finite number of ms above 0, not ${grid}`);
  let steps: Steps | null = null;
  let known = false;
  const poses = new Store<I, Map<number, O>>();
  const plans = new Store<I, Plan>();
  const firsts: NonNullable<typeof reading.traceRuns> = new Map();
  const stamp = new HeldPoses();
  let epoch = Number.NaN;

  /** Lets go of all it has read once anything a read depends on has moved, as a `gain` write does. */
  const refresh = (): void => {
    const now = stamp.epochOf(mix);
    if (now === epoch) return;
    epoch = now;
    poses.clear();
    plans.clear();
    firsts.clear();
    // On a grid the mix holds each pose for a cell, so a trace asked for no grid of its own reads
    // the steps exactly; one given a grid, or over a window the mix's is on for only part of,
    // samples, as the plan knows nothing of the cells.
    steps = asked === undefined ? stepsIn(mix, from, to, MAX_TIMES) : null;
    if (steps === null && Math.ceil((to - from) / grid) + 1 > MAX_TIMES)
      throw new RangeError(
        `blits: a trace reads at most ${MAX_TIMES} times; ${to - from} ms on a ${grid} ms grid is more`,
      );
    known = steps === null && griddedIn(mix, from, to) === 'none' && knowable(mix, from);
  };
  refresh();

  const readers = [mix];
  const blank = () => mix.pose();
  const poseAt = (subject: I, t: number): O => {
    let mine = poses.get(subject);
    if (mine === undefined) {
      mine = new Map();
      poses.set(subject, mine);
    }
    let pose = mine.get(t);
    if (pose === undefined) {
      pose = mix.project(t).probe(subject, readingEach(readers, blank));
      mine.set(t, pose);
    }
    return pose;
  };

  const withRuns =
    (read: (subject: I, channel: NumberChannel<O>) => Run) =>
    (subject: I, channel: NumberChannel<O>): Run => {
      const before = reading.traceRuns;
      reading.traceRuns = firsts;
      try {
        return read(subject, channel);
      } finally {
        reading.traceRuns = before;
      }
    };

  return {
    from,
    to,
    of: withRuns((subject, channel) => {
      refresh();
      const name = String(channel);
      const slot = mix.slotOf.get(name);
      if (slot === undefined) throw new Error(`blits: the mix has no channel ${name}`);
      const value = (t: number): number => {
        const v = (poseAt(subject, t) as Record<string, unknown>)[name];
        return typeof v === 'number' ? v : Number.NaN;
      };
      if (from === to) {
        const once = { at: [from], value: [value(from)], exact: true };
        return bending ? { ...once, bends: [] } : once;
      }
      if (steps !== null) {
        const stepped = stepRun(from, to, steps, value);
        return bending ? { ...stepped, bends: [] } : stepped;
      }

      let plan = plans.get(subject);
      if (known && plan === undefined) {
        plan = planOf(mix, subject, from, to);
        plans.set(subject, plan);
      }
      const op = currentScalar(mix.scalars[slot], mix.channels[slot] as Channel<unknown>);
      const shaped =
        plan !== undefined &&
        !plan.unknown.has(slot) &&
        !mix.bounded.includes(slot) &&
        (op === 'sum' || (op === 'mul' && (plan.writers.get(slot) ?? 0) <= 1));
      const bent = plan?.bent.get(slot);
      // A bend meeting a stretch only within rounding of its end does not bend it.
      const over = (a: number, b: number): Bent[] => {
        if (bent === undefined) return [];
        const slack = timeRounding(a, b);
        return bent.filter(([lo, hi]) => lo < b - slack && hi > a + slack);
      };
      const at: number[] = [];
      const values: number[] = [];
      const bends: Bend[] = [];
      let exact = true;
      let priorError = 0;
      const same = (a: number, b: number, error: number): boolean =>
        Object.is(a, b) || Math.abs(a - b) <= error;
      const add = (t: number, v: number, error = 0): void => {
        const n = at.length;
        const prior = values[n - 1] as number;
        if (n > 0 && at[n - 1] === t && same(prior, v, priorError + error)) values[n - 1] = v;
        else {
          at.push(t);
          values.push(v);
        }
        priorError = error;
      };
      const begin = (a: number, right: number, error = 0): void => {
        const atKnot = value(a);
        if (same(atKnot, right, error)) {
          add(a, atKnot, error);
          return;
        }
        if (a !== from) {
          at.push(a);
          values.push(atKnot);
        }
        at.push(a);
        values.push(right);
        priorError = error;
      };
      add(from, value(from));
      const knots = [from, ...(plan?.knots.get(slot) ?? []), to];
      for (let i = 0; i + 1 < knots.length; i++) {
        const a = knots[i] as number;
        const b = knots[i + 1] as number;
        const bows = shaped ? bowsOver(a, b, over(a, b)) : null;
        if (bows !== null && bows.length === 0) {
          // Read inside, so a jump at either end is not read; the line reaches each end exactly.
          const t1 = a + (b - a) / 3;
          const t2 = b - (b - a) / 3;
          if (!(a < t1 && t1 < t2 && t2 < b)) {
            begin(a, value(a));
            if (t1 > a && t1 < b) add(t1, value(t1));
            if (t2 > t1 && t2 < b) add(t2, value(t2));
            add(b, value(b));
            continue;
          }
          const v1 = value(t1);
          const v2 = value(t2);
          const slope = (v2 - v1) / (t2 - t1);
          const error =
            32 * Number.EPSILON * Math.max(Math.abs(v1), Math.abs(v2)) +
            Math.abs(slope) * timeRounding(a, b);
          begin(a, v1 - slope * (t1 - a), error);
          add(b, v1 + slope * (b - t1), error);
          continue;
        }
        // A stretch that could bend but fits a line is a line, bends asked for or not.
        const fit = bows !== null && bows.length <= MOST_BENDS ? fitBent(a, b, bows, value) : null;
        if (fit !== null && (bending || fit.flat)) {
          begin(a, fit.va, fit.errors[0]);
          if (!fit.flat) bends.push({ index: at.length - 1, off: fit.off });
          add(b, fit.vb, fit.errors[1]);
          continue;
        }
        exact = false;
        const rounding = timeRounding(a, b);
        const e = Math.min(Math.max(NUDGE, rounding), Math.max(grid / 2, rounding), (b - a) / 4);
        const edge = (t: number, into: number): readonly [number, number] => {
          const near = value(t + into);
          const farther = value(t + 2 * into);
          const advance = near - farther;
          const limit = near + advance;
          const error =
            Math.abs(advance) + 32 * Number.EPSILON * Math.max(Math.abs(near), Math.abs(farther));
          return Number.isFinite(limit) ? [limit, error] : [near, 0];
        };
        begin(a, ...(a === from || a + e === a ? ([value(a), 0] as const) : edge(a, e)));
        const slack = Math.min(grid / 2, Number.EPSILON * Math.max(Math.abs(a), Math.abs(b)));
        for (let k = Math.max(0, Math.ceil((a - from) / grid)); ; k++) {
          const g = from + k * grid;
          if (g >= b - slack) break;
          if (g > a + slack) add(g, value(g));
        }
        if (b - e < b && (b !== to || plan?.endKnots.has(slot))) {
          const [left, error] = edge(b, -e);
          add(b, left, error);
        } else add(b, value(b));
      }
      add(to, value(to));
      return bending ? { at, value: values, exact, bends } : { at, value: values, exact };
    }),
  };
}

/**
 * Whether the mix's own state lets a trace know any shape: a window at or after the mix's time,
 * with no recorded call ahead.
 */
function knowable<I, O>(mix: Mixer<I, O>, from: number): boolean {
  const transport = mix.transport;
  if (!(from >= mix.now)) return false;
  const tape = transport.tape;
  return tape === undefined || tape.timestampAt(tape.undoDepth()) === undefined;
}
