import type { Run } from '../../types.js';
import { standingAt } from '../history/tape/project.js';
import { callTimes, nextStamp } from '../history/tape/tape.js';
import type { Mixer } from '../mix/mixer.js';
import { boundariesIn, griddedIn } from '../time/grid.js';
import { above } from '../time/transport/stamps.js';
import { overLimit } from './trace-time.js';

/** Where a gridded mix's held values can change in a window. */
export interface Steps {
  /** Every time one can, after the window's start and before its end, ascending. */
  at: readonly number[];
  /** Those a call was made at, which a read at that very time may not show yet. */
  calls: ReadonlySet<number>;
  /** Whether that is every one: not known behind the mix, where the host may have touched it. */
  exact: boolean;
}

/**
 * Where `mix` may step from `from` to `to`: at the boundaries of its grids, and at the calls its
 * tape holds, which can cue or drop a voice inside a cell. Null where a grid is not on for the
 * whole window: the mix moves on every frame where none is, so a trace samples it. With calls
 * ahead the grids are those a read there plays them into, as every value is. Throws for more than
 * `most` times, `from` and `to` counted.
 */
export function stepsIn<I, O>(
  mix: Mixer<I, O>,
  from: number,
  to: number,
  most: number,
): Steps | null {
  const next = nextStamp(mix.transport);
  const replayed = next !== undefined && next.at <= to ? standingAt(mix, to) : undefined;
  const calls = callTimes(mix.transport, from, to);
  const last = calls.at(-1);
  // A read that exhausts the tape can discard a grid it sampled by before its last call.
  const split =
    replayed !== undefined &&
    mix.transport.gridsHeld &&
    last !== undefined &&
    last > from &&
    last > mix.now
      ? last
      : from;
  const read = replayed ?? mix;
  const before = split > from ? (standingAt(mix, -above(-split)) ?? mix) : read;
  if (split > from && griddedIn(before, from, split) !== 'all') return null;
  if (split < to && griddedIn(read, split, to) !== 'all') return null;
  const cells = [
    ...boundariesIn(before, from, split, most),
    ...boundariesIn(read, split, to, most),
  ];
  const inside = calls.filter((t) => t > from && t < to);
  const at =
    inside.length === 0 ? cells : [...new Set([...cells, ...inside])].sort((a, b) => a - b);
  // Counted whole: the window's two ends, and the calls between the cells.
  if (at.length + 2 > most) throw overLimit(most);
  return {
    at,
    calls: new Set(calls),
    exact: !(from < mix.now),
  };
}

/**
 * A run over a gridded mix, which holds each value from one step to the next: the value at `from`,
 * then at each of `steps` where it changes, the left limit and the value there, and the value at
 * `to`, which can be a step of its own. Where a call was made, or the host changed the mix since
 * its last frame, the value just after can be another, and has a point of its own.
 */
export function stepRun(from: number, to: number, steps: Steps, value: (t: number) => number): Run {
  const at = [from];
  const values = [value(from)];
  let held = values[0] as number;
  const step = (t: number, ...points: number[]): void => {
    for (const v of points) {
      at.push(t);
      values.push(v);
    }
    held = points[points.length - 1] as number;
  };
  const opened = value(above(from));
  if (!Object.is(opened, held)) step(from, opened);
  for (const b of steps.at) {
    const v = value(b);
    const after = steps.calls.has(b) ? value(above(b)) : v;
    if (!Object.is(v, after)) step(b, held, v, after);
    else if (!Object.is(v, held)) step(b, held, v);
  }
  const end = value(to);
  if (Object.is(end, held)) step(to, end);
  else step(to, held, end);
  return { at, value: values, exact: steps.exact };
}
