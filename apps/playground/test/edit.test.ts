import { compile } from '@pg/blits/compile';
import {
  type Composition,
  type Group,
  type Level,
  MAX_AHEAD,
  MAX_COLS,
  MAX_GROUPS,
  MAX_LENGTH,
  MAX_LEVELS,
  MAX_ROWS,
  MAX_TEXT,
} from '@pg/blits/composition';
import {
  addLevel,
  DEFAULT_DOTS,
  DEFAULT_TEXT,
  groupsFull,
  lettersOf,
  removeLevel,
  renameLevel,
  sizeDots,
  switchStage,
  tuneLevel,
  withAhead,
  withLength,
  withLevels,
  withStage,
  withTitle,
} from '@pg/blits/edit';
import { load } from '@pg/blits/load';
import { DEFAULT } from '@pg/blits/presets';
import { subjectsOf } from '@pg/blits/stage';
import { describe, expect, it } from 'vitest';

const k: Level = { name: 'k', value: 0.5, min: 0, max: 1 };

it('generates a level name that stays unique after trimming on reload', () => {
  const levels = [{ ...k, name: ' level 2 ' }];
  const next = addLevel(levels);
  expect(next.map((l) => l.name)).toEqual([' level 2 ', 'level 3']);
  expect(load({ ...DEFAULT, levels: next })).not.toBeNull();
});

describe('stage edits', () => {
  it('switching kind starts from a default; switching to the same kind keeps the stage', () => {
    const dots = { kind: 'dots', cols: 3, rows: 2 } as const;
    expect(switchStage(dots, 'dots')).toBe(dots);
    expect(switchStage(dots, 'letters')).toEqual({ kind: 'letters', text: DEFAULT_TEXT });
    expect(switchStage({ kind: 'letters', text: 'x' }, 'dots')).toEqual({
      kind: 'dots',
      ...DEFAULT_DOTS,
    });
  });

  it('clamps dots to 1..MAX and keeps a side given no number', () => {
    const old = { cols: 3, rows: 2 };
    expect(sizeDots(old, 999, 0)).toEqual({ kind: 'dots', cols: MAX_COLS, rows: 1 });
    expect(sizeDots(old, Number.NaN, 4.6)).toEqual({ kind: 'dots', cols: 3, rows: 5 });
    expect(MAX_ROWS).toBeGreaterThan(5);
  });

  it('cuts text to MAX_TEXT code points, as load counts them', () => {
    const long = '😀'.repeat(MAX_TEXT + 5);
    const stage = lettersOf(long);
    expect(stage.kind === 'letters' && [...stage.text].length).toBe(MAX_TEXT);
    expect(load({ ...DEFAULT, stage })).not.toBeNull();
  });
});

describe('length', () => {
  it('rounds and clamps to 1..MAX_LENGTH, ignoring a non-number', () => {
    expect(withLength(DEFAULT, 1e9).length).toBe(MAX_LENGTH);
    expect(withLength(DEFAULT, -5).length).toBe(1);
    expect(withLength(DEFAULT, Number.NaN)).toBe(DEFAULT);
    expect(withLength(DEFAULT, DEFAULT.length)).toBe(DEFAULT);
  });
});

describe('booking ahead', () => {
  it('rounds and clamps to 0..MAX_AHEAD, blank going back to the default', () => {
    expect(withAhead(DEFAULT, 1e9).book).toEqual({ ahead: MAX_AHEAD });
    expect(withAhead(DEFAULT, -5).book).toEqual({ ahead: 0 });
    expect(withAhead(DEFAULT, 12.6).book).toEqual({ ahead: 13 });
    expect(withAhead(DEFAULT, Number.NaN)).toBe(DEFAULT);
    expect(withAhead(DEFAULT, undefined)).toBe(DEFAULT);
    const set = withAhead(DEFAULT, 250);
    expect(withAhead(set, 250)).toBe(set);
    expect(withAhead(set, undefined)).not.toHaveProperty('book');
    expect(load(set)).toEqual(set);
    expect(compile(set, subjectsOf(set.stage)).ahead).toBe(250);
  });
});

describe('level edits', () => {
  it('adds uniquely named levels up to MAX_LEVELS and no further', () => {
    let levels: Level[] = [{ ...k, name: 'level 2' }];
    levels = addLevel(levels);
    expect(levels[1]).toEqual({ name: 'level 3', value: 0, min: 0, max: 1 });
    while (levels.length < MAX_LEVELS) levels = addLevel(levels);
    expect(addLevel(levels)).toHaveLength(MAX_LEVELS);
    expect(new Set(levels.map((l) => l.name)).size).toBe(MAX_LEVELS);
    expect(load({ ...DEFAULT, levels })).not.toBeNull();
  });

  it('renames, refusing a blank name or a taken one', () => {
    const two = [k, { ...k, name: 'j' }];
    expect(renameLevel(two, 0, ' mouse ')[0]?.name).toBe('mouse');
    expect(renameLevel(two, 0, 'j')).toEqual(two);
    expect(renameLevel(two, 0, '  ')).toEqual(two);
  });

  it('refuses crossed bounds and holds the value inside them', () => {
    expect(tuneLevel([k], 0, { min: 1 })).toEqual([k]);
    expect(tuneLevel([k], 0, { max: 0.2 })[0]).toEqual({ ...k, max: 0.2, value: 0.2 });
    expect(tuneLevel([k], 0, { value: 7 })[0]?.value).toBe(1);
    expect(tuneLevel([k], 0, { value: Number.NaN })).toEqual([k]);
    expect(removeLevel([k, { ...k, name: 'j' }], 0)).toEqual([{ ...k, name: 'j' }]);
  });

  it('an expression naming a removed or renamed level compiles, reading 0', () => {
    const c: Composition = {
      ...DEFAULT,
      levels: [k],
      voices: DEFAULT.voices.map((v) => ({ ...v, weight: { code: 'level("k")' } })),
    };
    for (const levels of [removeLevel(c.levels, 0), renameLevel(c.levels, 0, 'j')]) {
      const built = compile({ ...c, levels }, subjectsOf(c.stage));
      expect(built.errors).toEqual([]);
      expect(built.levels.has('k')).toBe(false);
    }
  });
});

describe('an edit that changes nothing', () => {
  it('keeps the composition itself, so it is not an undo step', () => {
    const c: Composition = { ...DEFAULT, levels: [k, { ...k, name: 'j' }] };
    expect(withLevels(c, renameLevel(c.levels, 0, 'j'))).toBe(c);
    expect(withLevels(c, tuneLevel(c.levels, 0, { min: 1 }))).toBe(c);
    expect(withLevels(c, tuneLevel(c.levels, 0, { value: k.value }))).toBe(c);
    expect(withLevels(c, renameLevel(c.levels, 0, 'm')).levels[0]?.name).toBe('m');
    const dots: Composition = { ...DEFAULT, stage: { kind: 'dots', cols: 3, rows: 4 } };
    expect(withStage(dots, sizeDots({ cols: 3, rows: 4 }, Number.NaN, 4))).toBe(dots);
    expect(withStage(dots, sizeDots({ cols: 3, rows: 4 }, 5, 4)).stage).toEqual({
      kind: 'dots',
      cols: 5,
      rows: 4,
    });
    const letters: Composition = { ...DEFAULT, stage: lettersOf('hi') };
    expect(withStage(letters, lettersOf('hi'))).toBe(letters);
    expect(withTitle(c, c.title)).toBe(c);
    expect(withTitle(c, 'other').title).toBe('other');
  });
});

describe('group cap', () => {
  it('is full at MAX_GROUPS, which load still accepts', () => {
    const group = (i: number): Group => ({
      id: `g${i}`,
      name: `g${i}`,
      hue: 0,
      kind: 'owner',
      start: 0,
      rate: 1,
      weight: 1,
      fade: {},
    });
    const groups = (n: number) => Array.from({ length: n }, (_, i) => group(i));
    expect(groupsFull(DEFAULT)).toBe(false);
    expect(groupsFull({ ...DEFAULT, groups: groups(MAX_GROUPS - 1) })).toBe(false);
    const full = { ...DEFAULT, groups: groups(MAX_GROUPS) };
    expect(groupsFull(full)).toBe(true);
    expect(load(full)).not.toBeNull();
  });
});
