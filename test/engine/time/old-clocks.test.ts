import { describe, expect, it } from 'vitest';
import { type Past, stintsGiven, stintsLeft } from '../../../src/engine/time/old-clocks.js';

/** Clocks as a store 2.0.0 wrote kept them once it had let some go: the fourth to ninth, here. */
const past = (n: number, at: number, e: number, until: number, over: Partial<Past> = {}): Past => ({
  anchorNow: at,
  anchorElapsed: e,
  rate: 1,
  ramp: null,
  until,
  rebuilds: 0,
  sought: false,
  n,
  ...over,
});
const last = { anchorNow: 1100, anchorElapsed: 100, rate: 2, ramp: null };

describe('a list read from an old store that had let clocks go', () => {
  it('runs straight over those let go between two it kept', () => {
    const d = {
      ...last,
      rebuilds: 0,
      past: 11,
      clocks: [past(0, 0, 0, 100), past(10, 200, 300, 1100)],
    };
    const stints = stintsLeft(d) ?? [];
    expect(stints.map(({ n, from }) => [n, from])).toEqual([
      [0, -Infinity],
      [1, 100],
      [10, 200],
      [11, 1100],
    ]);
    expect(stints[1]).toMatchObject({ anchorElapsed: 100, rate: 2, sought: false });
  });

  it('dates a rebuild among them where the clock after it began, not before', () => {
    const d = {
      ...last,
      rebuilds: 1,
      past: 11,
      clocks: [past(0, 0, 0, 990), past(10, 1000, 0, 1100, { rebuilds: 1 })],
    };
    const given = stintsGiven(d, stintsLeft(d));
    expect(given?.rebuiltAt).toBe(1000);
    const [, between, after] = given?.stints ?? [];
    // Held, so it reads nothing the voice did not.
    expect(between).toMatchObject({ n: 1, from: 990, anchorElapsed: 990, rate: 0, rebuilds: 0 });
    expect(after).toMatchObject({ n: 10, from: 1000, sought: true, rebuilds: 1 });
  });
});
