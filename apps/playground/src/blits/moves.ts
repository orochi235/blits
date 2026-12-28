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
    moves.push({ at, value });
  };
  return {
    passes,
    add,
    /** The score jumped mid-take: the held value runs to `from`, and a new pass starts at `to`. */
    jump(from: number, to: number): void {
      const last = moves.at(-1);
      if (!last) return;
      add(from, last.value);
      next();
      add(to, last.value);
    },
  };
}

/** Fit a recording to its budget, keeping its endpoints whenever the budget permits. */
function thin(moves: readonly Move[], count: number): readonly Move[] {
  if (moves.length <= count) return moves;
  if (count === 0) return [];
  if (count === 1) return moves.slice(-1);
  const first = moves[0] as Move;
  const last = moves.at(-1) as Move;
  const middle = moves.slice(1, -1).map((move, i) => ({
    move,
    change: Math.abs(move.value - (moves[i] as Move).value),
  }));
  middle.sort((a, b) => b.change - a.change);
  return [first, ...middle.slice(0, count - 2).map(({ move }) => move), last].sort(
    (a, b) => a.at - b.at,
  );
}

/** Lay each pass over its range, giving the recorded moves first claim on the move budget. */
export function withTake(level: Level, take: Take): Level {
  let older = level.moves ?? [];
  let recorded: Move[] = [];
  const held = (v: number) => Math.min(level.max, Math.max(level.min, v));
  for (const pass of take) {
    const first = pass[0];
    const last = pass.at(-1);
    if (!first || !last) continue;
    const outside = (m: Move) => m.at < first.at || m.at > last.at;
    older = older.filter(outside);
    recorded = recorded.filter(outside);
    for (const { at, value } of pass) recorded.push({ at, value: held(value) });
  }
  if (recorded.length === 0) return level;
  recorded.sort((a, b) => a.at - b.at);
  const recent = thin(recorded, MAX_MOVES);
  const moves = [...thin(older, MAX_MOVES - recent.length), ...recent].sort((a, b) => a.at - b.at);
  return { ...level, moves };
}

/** `level` with no moves. */
export function withoutMoves(level: Level): Level {
  if (level.moves === undefined) return level;
  const { moves: _, ...rest } = level;
  return rest;
}
