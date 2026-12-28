import {
  type Composition,
  type Level,
  MAX_AHEAD,
  MAX_CLOCK_RATE,
  MAX_COLS,
  MAX_GROUPS,
  MAX_LENGTH,
  MAX_LEVELS,
  MAX_PLACE,
  MAX_ROWS,
  MAX_TEXT,
  type Move,
  type StageSpec,
} from './composition';
import { movesOk, withoutMoves, withTake } from './moves';
import { sameJson } from './same';
import { lettersIn } from './stage';

export const DEFAULT_DOTS = { cols: 12, rows: 6 } as const;
export const DEFAULT_TEXT = 'blits';

const whole = (v: number, max: number) => Math.min(Math.max(Math.round(v), 1), max);

/** The stage switched to `kind`, keeping the current one when it is that kind already. */
export function switchStage(stage: StageSpec, kind: StageSpec['kind']): StageSpec {
  if (stage.kind === kind) return stage;
  if (kind === 'dots') return { kind, ...DEFAULT_DOTS };
  return { kind, text: DEFAULT_TEXT };
}

/** A dots stage of that size, each side clamped to 1..MAX; a non-number keeps the old side. */
export function sizeDots(
  stage: { cols: number; rows: number },
  cols: number,
  rows: number,
): StageSpec {
  return {
    kind: 'dots',
    cols: Number.isFinite(cols) ? whole(cols, MAX_COLS) : stage.cols,
    rows: Number.isFinite(rows) ? whole(rows, MAX_ROWS) : stage.rows,
  };
}

/** A letters stage of `text`, cut to `MAX_TEXT` letters as `load` counts them. */
export const lettersOf = (text: string): StageSpec => ({
  kind: 'letters',
  text: lettersIn(text, MAX_TEXT).join(''),
});

/** The composition with that length in whole ms, clamped to 1..MAX_LENGTH; a non-number changes nothing. */
export function withLength(c: Composition, ms: number): Composition {
  if (!Number.isFinite(ms)) return c;
  const length = whole(ms, MAX_LENGTH);
  return length === c.length ? c : { ...c, length };
}

/** The composition on `stage`; a stage the same as the current one changes nothing. */
export function withStage(c: Composition, stage: StageSpec): Composition {
  const now = c.stage;
  const same =
    now.kind === 'dots' && stage.kind === 'dots'
      ? now.cols === stage.cols && now.rows === stage.rows
      : now.kind === 'letters' && stage.kind === 'letters' && now.text === stage.text;
  return same ? c : { ...c, stage };
}

/** The composition with `levels`; levels the same as the current ones, as a refused edit leaves them, change nothing. */
export function withLevels(c: Composition, levels: readonly Level[]): Composition {
  const now = c.levels;
  const same =
    levels.length === now.length &&
    levels.every((l, i) => {
      const o = now[i];
      return (
        o?.name === l.name &&
        o.value === l.value &&
        o.min === l.min &&
        o.max === l.max &&
        sameJson(o.moves, l.moves)
      );
    });
  return same ? c : { ...c, levels: [...levels] };
}

/**
 * The composition with level `name` given `take`'s moves over the ones it had, or with none for a
 * null take; a level it lacks or an empty take changes nothing.
 */
export function withLevelMoves(
  c: Composition,
  name: string,
  take: readonly Move[] | null,
): Composition {
  const levels = c.levels.map((l) =>
    l.name !== name ? l : take === null ? withoutMoves(l) : withTake(l, take),
  );
  return withLevels(c, levels);
}

/** The composition titled `title`; the same title changes nothing. */
export const withTitle = (c: Composition, title: string): Composition =>
  title === c.title ? c : { ...c, title };

/**
 * The composition placing its subjects by `code`, or on their grid places for blank code; code
 * longer than `MAX_PLACE` changes nothing.
 */
export function withPlace(c: Composition, code: string): Composition {
  if (code.length > MAX_PLACE) return c;
  if (code.trim() === '') {
    if (c.place === undefined) return c;
    const { place: _, ...rest } = c;
    return rest;
  }
  return code === c.place?.code ? c : { ...c, place: { code } };
}

/** How far ahead the booker reads where `ms` is asked for: in whole ms held to 0..MAX_AHEAD. */
export const heldAhead = (ms: number): number => Math.min(Math.max(Math.round(ms), 0), MAX_AHEAD);

/**
 * The composition with the booker reading `ms` ahead, as `heldAhead` holds it; undefined
 * goes back to the default, and a non-number changes nothing.
 */
export function withAhead(c: Composition, ms: number | undefined): Composition {
  if (ms !== undefined && !Number.isFinite(ms)) return c;
  const ahead = ms === undefined ? undefined : heldAhead(ms);
  if (ahead === c.book?.ahead) return c;
  return withBook(c, { ...c.book, ahead });
}

/**
 * The composition with the booker on a clock of its own at `rate` times the host's, held to
 * (0, MAX_CLOCK_RATE], or on the host's for undefined; a non-number changes nothing.
 */
export function withBookClock(c: Composition, rate: number | undefined): Composition {
  if (rate !== undefined && !(Number.isFinite(rate) && rate > 0)) return c;
  const held = rate === undefined ? undefined : Math.min(rate, MAX_CLOCK_RATE);
  if (held === c.book?.clock?.rate) return c;
  return withBook(c, { ...c.book, clock: held === undefined ? undefined : { rate: held } });
}

/** The composition with `book`, its unset fields left out, and no `book` where none is set. */
function withBook(c: Composition, book: { ahead?: number; clock?: { rate: number } | undefined }) {
  const { book: _book, ...rest } = c;
  const kept = {
    ...(book.ahead !== undefined ? { ahead: book.ahead } : {}),
    ...(book.clock !== undefined ? { clock: book.clock } : {}),
  };
  return Object.keys(kept).length === 0 ? rest : { ...rest, book: kept };
}

/** The levels with a fresh `level N` from 0 to 1 added, or unchanged at `MAX_LEVELS`. */
export function addLevel(levels: readonly Level[]): Level[] {
  if (levels.length >= MAX_LEVELS) return [...levels];
  const names = new Set(levels.map((l) => l.name.trim()));
  let n = levels.length + 1;
  while (names.has(`level ${n}`)) n++;
  return [...levels, { name: `level ${n}`, value: 0, min: 0, max: 1 }];
}

/** Whether the composition holds `MAX_GROUPS` groups, so no edit may add another. */
export const groupsFull = (c: Composition) => (c.groups?.length ?? 0) >= MAX_GROUPS;

export const removeLevel = (levels: readonly Level[], i: number): Level[] =>
  levels.filter((_, k) => k !== i);

/** Whether `name` is non-blank and no level but `i` has it, padding aside. */
export const nameFree = (levels: readonly Level[], i: number, name: string) =>
  name.trim() !== '' && !levels.some((l, k) => k !== i && l.name.trim() === name.trim());

const holdIn = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

/** Whether every level has a distinct non-blank name, min below max, and a value within them. */
export const levelsOk = (levels: readonly Level[]) =>
  levels.every(
    (l, i) =>
      nameFree(levels, i, l.name) &&
      l.min < l.max &&
      holdIn(l.value, l.min, l.max) === l.value &&
      (l.moves === undefined ||
        (movesOk(l.moves) && l.moves.every((m) => holdIn(m.value, l.min, l.max) === m.value))),
  );

/** Level `i` renamed; a blank name or one another level has leaves the levels as they were. */
export function renameLevel(levels: readonly Level[], i: number, name: string): Level[] {
  const next = name.trim();
  if (!nameFree(levels, i, next)) return [...levels];
  return levels.map((l, k) => (k === i ? { ...l, name: next } : l));
}

/**
 * Level `i` with new bounds or value. Bounds that would cross are refused, and the value is held
 * inside them, so the slider always has a range.
 */
export function tuneLevel(
  levels: readonly Level[],
  i: number,
  change: Partial<Pick<Level, 'min' | 'max' | 'value'>>,
): Level[] {
  const old = levels[i];
  if (!old || Object.values(change).some((v) => !Number.isFinite(v))) return [...levels];
  const min = change.min ?? old.min;
  const max = change.max ?? old.max;
  if (min >= max) return [...levels];
  const value = holdIn(change.value ?? old.value, min, max);
  const moves = old.moves?.map((m) => ({ at: m.at, value: holdIn(m.value, min, max) }));
  return levels.map((l, k) =>
    k === i ? { ...l, min, max, value, ...(moves ? { moves } : {}) } : l,
  );
}
