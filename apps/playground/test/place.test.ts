import { compile } from '@pg/blits/compile';
import { MAX_PLACE } from '@pg/blits/composition';
import { load } from '@pg/blits/load';
import { Player } from '@pg/blits/player';
import { describe, expect, it } from 'vitest';
import { comp, play, subjects, voice } from './helpers';

// Each dot slides one column right per second; the glow is lit within half a dot of the pointer.
const placed = {
  ...comp([
    voice({
      id: 'glow',
      weight: { code: '(s, set) => around(0.5)(s, set)' },
      patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] },
    }),
  ]),
  place: { code: '(s, t) => [s.col + t / 1000, s.row]' },
};

describe('a composition placing its dots', () => {
  it('moves what around reads and what the stage draws, played and sought back', () => {
    const p = new Player(() => compile(placed, subjects, { listed: false }), subjects);
    p.point(1, 0);
    expect([p.columns.glow[0], p.columns.glow[1]]).toEqual([0, 1]);
    play(p, 1000);
    expect(p.columns.glow[0]).toBeGreaterThan(0.9);
    expect(p.columns.glow[1]).toBe(0);
    expect(p.places?.[0]).toBeCloseTo(p.t / 1000 + 0, 6);
    p.seek(0);
    expect([p.columns.glow[0], p.columns.glow[1]]).toEqual([0, 1]);
    expect(p.places?.[0]).toBe(0);
  });

  it('keeps a dot at its grid place where the answer is not a pair', () => {
    const c = { ...placed, place: { code: '(s) => [s.col + 2, s.row, 0]' } };
    const p = new Player(() => compile(c, subjects, { listed: false }), subjects);
    expect(Array.from(p.places ?? [])).toEqual(subjects.flatMap((s) => [s.col, s.row]));
  });

  it('is refused by load past MAX_PLACE characters', () => {
    expect(load(placed)).not.toBeNull();
    expect(load({ ...placed, place: { code: 'x'.repeat(MAX_PLACE + 1) } })).toBeNull();
  });
});

it('keeps the grid place of a throwing coordinate and places subsequent subjects', () => {
  const c = {
    ...placed,
    place: {
      code: `s => s.index === 1
      ? Object.defineProperty([s.col, s.row], '0', { get() { throw Error('missing column'); } })
      : [s.col + 1, s.row]`,
    },
  };
  const p = new Player(() => compile(c, subjects, { listed: false }), subjects);
  expect(Array.from(p.places ?? []).slice(0, 6)).toEqual([1, 0, 1, 0, 3, 0]);
});
