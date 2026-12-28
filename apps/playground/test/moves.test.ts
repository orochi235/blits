import { compile } from '@pg/blits/compile';
import { type Composition, type Level, MAX_MOVES } from '@pg/blits/composition';
import { tuneLevel, withLevelMoves, withLevels } from '@pg/blits/edit';
import { load } from '@pg/blits/load';
import { createTake, valueAt, withTake } from '@pg/blits/moves';
import { Player } from '@pg/blits/player';
import { describe, expect, it } from 'vitest';
import { comp, play, subjects, voice } from './helpers';

const level: Level = {
  name: 'x',
  value: 0,
  min: 0,
  max: 1,
  moves: [
    { at: 100, value: 0.5 },
    { at: 300, value: 1 },
  ],
};

describe('recorded level moves', () => {
  it('hold each value from its ms to the next, and the level value before the first', () => {
    expect([0, 100, 299, 300, 5000].map((t) => valueAt(level, t))).toEqual([0, 0.5, 0.5, 1, 1]);
  });

  it('lay a take over what it recorded across, keeping the moves around it', () => {
    const take = createTake();
    take.add(150, 0.2);
    take.add(150, 0.3);
    take.jump(400, 120);
    take.add(120, 0.9);
    take.add(180, 0.8);
    expect(take.passes).toEqual([
      [
        { at: 150, value: 0.3 },
        { at: 400, value: 0.3 },
      ],
      [
        { at: 120, value: 0.9 },
        { at: 180, value: 0.8 },
      ],
    ]);
    expect(withTake(level, take.passes).moves).toEqual([
      { at: 100, value: 0.5 },
      { at: 120, value: 0.9 },
      { at: 180, value: 0.8 },
      { at: 400, value: 0.3 },
    ]);
  });

  it('start a new pass at a sample earlier than the last', () => {
    const take = createTake();
    take.add(150, 0.2);
    take.add(150, 0.3);
    take.add(120, 0.9);
    take.add(400, 0.4);
    expect(take.passes).toEqual([
      [{ at: 150, value: 0.3 }],
      [
        { at: 120, value: 0.9 },
        { at: 400, value: 0.4 },
      ],
    ]);
    expect(withTake(level, take.passes).moves).toEqual([
      { at: 100, value: 0.5 },
      { at: 120, value: 0.9 },
      { at: 400, value: 0.4 },
    ]);
  });

  it('keeps the held value across several laps, with the last pass winning', () => {
    const take = createTake();
    take.add(350, 0.75);
    take.jump(500, 0);
    take.add(125, 0.25);
    take.jump(500, 0);
    take.add(50, 0.4);
    const recorded = withTake(level, take.passes);
    expect([0, 50, 125, 300, 500].map((at) => valueAt(recorded, at))).toEqual([
      0.25, 0.4, 0.25, 0.25, 0.25,
    ]);
  });

  it.each([0, MAX_MOVES + 2])('keeps a take at %i on a full level', (at) => {
    const full = {
      ...level,
      moves: Array.from({ length: MAX_MOVES }, (_, i) => ({
        at: i + 1,
        value: i % 2,
      })),
    };
    const result = withTake(full, [[{ at, value: 0.25 }]]);
    expect(result.moves).toHaveLength(MAX_MOVES);
    expect(result.moves).toContainEqual({ at, value: 0.25 });
  });

  it('keeps the endpoints of a drag longer than the move limit', () => {
    const take = createTake();
    for (let at = 0; at <= MAX_MOVES; at++) take.add(at, at / MAX_MOVES);
    const result = withTake(level, take.passes);
    expect(result.moves).toHaveLength(MAX_MOVES);
    expect(result.moves?.[0]).toEqual({ at: 0, value: 0 });
    expect(result.moves?.at(-1)).toEqual({ at: MAX_MOVES, value: 1 });
  });

  it('play back in the player, played and sought back, unless a slider holds the level', () => {
    const c: Composition = {
      ...comp([
        voice({
          id: 'v',
          weight: { code: "level('x')" },
          patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] },
        }),
      ]),
      levels: [level],
    };
    const p = new Player(() => compile(c, subjects, { listed: false }), subjects, {
      levels: c.levels,
    });
    play(p, 200);
    expect(p.columns.glow[0]).toBeCloseTo(0.5);
    expect(p.levelOf('x')).toBe(0.5);
    play(p, 400);
    expect(p.columns.glow[0]).toBeCloseTo(1);
    p.seek(50);
    expect(p.columns.glow[0]).toBeCloseTo(0);
    p.setLevel('x', 0.25);
    play(p, 400);
    expect(p.columns.glow[0]).toBeCloseTo(0.25);
    p.release('x');
    expect(p.columns.glow[0]).toBeCloseTo(1);
  });

  it('keeps composition identity for unchanged levels and takes', () => {
    const c: Composition = { ...comp([]), levels: [level] };
    expect(withLevels(c, tuneLevel(c.levels, 0, { max: 1 }))).toBe(c);
    expect(withLevels(c, tuneLevel(c.levels, 0, { value: 0 }))).toBe(c);
    expect(withLevelMoves(c, 'x', [level.moves ?? []])).toBe(c);
    expect(tuneLevel(c.levels, 0, { max: 0.75 })[0]?.moves?.at(-1)?.value).toBe(0.75);
  });

  it('are refused by load past MAX_MOVES, and cleared as one edit', () => {
    const c: Composition = { ...comp([]), levels: [level] };
    expect(load(c)).not.toBeNull();
    const many = Array.from({ length: MAX_MOVES + 1 }, (_, i) => ({ at: i, value: 0 }));
    expect(load({ ...c, levels: [{ ...level, moves: many }] })).toBeNull();
    expect(withLevelMoves(c, 'x', null).levels[0]?.moves).toBeUndefined();
  });
});
