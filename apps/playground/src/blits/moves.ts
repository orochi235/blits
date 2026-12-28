import type { Level, Move } from './composition';
import { MAX_MOVES } from './composition';

/** The value `moves` hold the level at at score ms `t`: the last at or before it, else `value`. */
export function valueAt(level: Pick<Level, 'value' | 'moves'>, t: number): number {
  const moves = level.moves;
  if (!moves || moves.length === 0 || t < (moves[0] as Move).at) return level.value;
  let lo = 0;
  let hi = moves.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if ((moves[mid] as Move).at <= t) lo = mid;
    else hi = mid - 1;
  }
  return (moves[lo] as Move).value;
}

/** Whether `moves` are in time order, none before 0, and as many as `MAX_MOVES` at most. */
export const movesOk = (moves: readonly Move[]): boolean =>
  moves.length <= MAX_MOVES &&
  moves.every((m, i) => m.at >= 0 && (i === 0 || (moves[i - 1] as Move).at < m.at));

/** A take's contiguous passes in recording order. Each pass is in score time order. */
export type Take = readonly (readonly Move[])[];

export function createTake() {
  let moves: Move[] = [];
  const passes = [moves];
  const next = () => {
    moves = [];
    passes.push(moves);
  };
  const add = (at: number, value: number): void => {
    if (!Number.isFinite(at) || !Number.isFinite(value) || at < 0) return;
    const last = moves.at(-1);
    if (last?.at === at) {
      last.value = value;
      return;
    }
    if (last && last.at > at) next();
    if (moves.length < MAX_MOVES) moves.push({ at, value });
  };
  return {
    passes,
    add,
    lap(length: number): void {
      const last = moves.at(-1);
      if (!last) return;
      add(length, last.value);
      next();
      add(0, last.value);
    },
  };
}

/**
 * `level` with a take laid over its moves: the take replaces whatever it recorded over, from its
 * first move to its last, and the merge keeps the earliest `MAX_MOVES`.
 */
export function withTake(level: Level, take: Take): Level {
  return take.reduce((result, pass) => overlaid(result, pass), level);
}

function overlaid(level: Level, take: readonly Move[]): Level {
  if (take.length === 0) return level;
  const from = (take[0] as Move).at;
  const to = (take.at(-1) as Move).at;
  const kept = (level.moves ?? []).filter((m) => m.at < from || m.at > to);
  const held = (v: number) => Math.min(level.max, Math.max(level.min, v));
  const moves = [...kept, ...take.map((m) => ({ at: m.at, value: held(m.value) }))]
    .sort((a, b) => a.at - b.at)
    .slice(0, MAX_MOVES);
  return { ...level, moves };
}

/** `level` with no moves. */
export function withoutMoves(level: Level): Level {
  if (level.moves === undefined) return level;
  const { moves: _, ...rest } = level;
  return rest;
}
