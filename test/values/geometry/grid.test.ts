import { describe, expect, it } from 'vitest';
import { Grid } from '../../../src/values/geometry/grid.js';

function grid(xy: number[]): Grid {
  const g = new Grid();
  g.xy = new Float64Array(xy);
  g.n = xy.length / 2;
  return g;
}

describe('Grid', () => {
  it('finds finite places beside a place at an infinity, as beside one at NaN', () => {
    for (const bad of [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN]) {
      const g = grid([0, 0, bad, 1]);
      expect(g.query(0, 0, 0, 1, 1)).toBe(1);
      expect(g.found[0]).toBe(0);
      expect(Number.isFinite(g.cols)).toBe(true);
    }
  });

  it('finds a new index after rebuilding a shorter plot', () => {
    const g = grid([0, 0, 0, 0, 2, 0]);
    g.cell = 1;
    expect(g.query(0, 0, 0, 1, 1)).toBe(2);
    g.n = 1;
    g.dirty = true;
    expect(g.query(0, 0, 0, 1, 1)).toBe(1);
    g.n = 2;
    g.put(1, 0, 0, 0);
    expect(g.query(0, 0, 0, 1, 1)).toBe(2);
  });

  it('finds no one where a place is put at an infinity', () => {
    const g = grid([0, 0, 2, 2]);
    expect(g.query(0, 0, 0, 1, 1)).toBe(1);
    g.put(1, Number.POSITIVE_INFINITY, 0, 0);
    expect(g.query(0, 0, 0, 1, 1)).toBe(1);
    expect(g.ring(0, 0, 0, 1)).toBe(0);
  });
});

it('finds the point accepted by a query at a rounded edge', () => {
  const g = grid([1e-17, 0]);
  g.cell = 1e-20;
  expect(g.query(-1, 0, 0, 1, 1)).toBe(1);
});

it('finds the point accepted by a ring at a rounded edge', () => {
  const g = grid([1e-17, 0]);
  g.cell = 0.5;
  expect(g.ring(-1, 0, 0, 0.5)).toBe(1);
});

it('includes a rounded distance in the disk and excludes it from its ring', () => {
  const g = grid([1, 5, 1, 5.1]);
  g.cell = 1;
  const radius = Math.sqrt(26);
  expect(g.query(0, 0, 0, radius)).toBe(1);
  expect(g.found[0]).toBe(0);
  expect(g.ring(0, 0, 0, radius)).toBe(1);
  expect(g.found[0]).toBe(1);
});
