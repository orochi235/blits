import type { Bend, Run } from '@msb235/blits';

/** The end of the clock's forward run, which can turn back before the lookahead ends. */
export function forwardEnd(time: (audio: number) => number, from: number, to: number): number {
  const edge = Math.min(0.01, (to - from) / 1024);
  if (!(edge > 0)) return to;
  const end = time(to);
  if (end >= time(from + edge) && end >= time(to - edge)) return to;
  let lo = from;
  let hi = to;
  for (let i = 0; i < 36; i++) {
    const a = lo + (hi - lo) / 3;
    const b = hi - (hi - lo) / 3;
    if (time(a) < time(b)) lo = a;
    else hi = b;
  }
  const turn = lo + (hi - lo) / 2;
  return time(turn) > end ? turn : to;
}

/** A stretch of mix time, and the spacing to sample it at. */
export interface Piece {
  from: number;
  to: number;
  grid: number;
}

/**
 * Splits mix time `start` to `end`, which plays over audio `from` to `to`, wherever the clock has
 * come to run twice or half as fast. Each piece's spacing is the least an audio step of `grid`
 * covers in it, so all of them take at most about two samples a step however slow the clock gets,
 * and a stretch where it stands still takes none.
 */
export function pieces(
  time: (audio: number) => number,
  from: number,
  to: number,
  start: number,
  end: number,
  grid: number,
): Piece[] {
  const out: Piece[] = [];
  const steps = Math.ceil((to - from) / grid);
  let a = start;
  let b = start;
  let least = Infinity;
  let most = 0;
  for (let k = 1; k <= steps; k++) {
    const t = k === steps ? end : Math.min(end, time(from + k * grid));
    const step = t - b;
    if (!(step > 0)) continue;
    if (Math.max(most, step) > 2 * Math.min(least, step)) {
      out.push({ from: a, to: b, grid: least });
      a = b;
      least = step;
      most = step;
    } else {
      least = Math.min(least, step);
      most = Math.max(most, step);
    }
    b = t;
  }
  if (b > a) out.push({ from: a, to: b, grid: least });
  return out;
}

/** Runs over stretches that meet end to end, as one, without the point two of them share. */
export function join(runs: readonly Run[]): Run {
  if (runs.length === 1) return runs[0] as Run;
  const at: number[] = [];
  const value: number[] = [];
  const bends: Bend[] = [];
  let exact = true;
  for (const run of runs) {
    const n = at.length;
    const shared = n > 0 && at[n - 1] === run.at[0] && Object.is(value[n - 1], run.value[0]);
    const first = shared ? 1 : 0;
    for (let i = first; i < run.at.length; i++) {
      at.push(run.at[i] as number);
      value.push(run.value[i] as number);
    }
    for (const bend of run.bends ?? [])
      bends.push({ index: n - first + bend.index, off: (u) => bend.off(u) });
    exact &&= run.exact;
  }
  return { at, value, exact, bends };
}
