import { expect, it } from 'vitest';
import { Grid } from '../../../src/values/geometry/grid.js';
import { nearly } from '../../../src/values/geometry/nearly.js';
import { shortWay } from '../../../src/values/geometry/turns.js';

it('indexes an exact point in an overflowing span', () => {
  const g = new Grid();
  g.axes = 1;
  g.xy = new Float64Array([-1e308, 1e308]);
  g.n = 2;
  expect(g.query(-1e308, 0, 0, 0, 0)).toBe(1);
  expect(g.found[0]).toBe(0);
});

it('rejects nonfinite strays even within an unbounded ball', () => {
  const g = new Grid();
  g.axes = 3;
  g.xy = new Float64Array([0, 0, 0, 1, 0, 0]);
  g.n = 2;
  expect(g.query(0, 0, 0, Infinity, Infinity)).toBe(2);
  g.put(1, Infinity, 0, 0);
  expect(g.query(0, 0, 0, Infinity, Infinity)).toBe(1);
  g.put(1, 1, 0, Infinity);
  expect(g.query(0, 0, 0, Infinity, Infinity)).toBe(1);
});

it('uses the actual distance where a finite radius squared overflows', () => {
  const g = new Grid();
  g.axes = 1;
  g.xy = new Float64Array([1e170, 1e180]);
  g.n = 2;
  g.cell = 1e181;
  expect(g.query(0, 0, 0, 1e170, Infinity)).toBe(1);
  expect(g.found[0]).toBe(0);
  expect(g.ring(0, 0, 0, 1e170)).toBe(1);
  expect(g.found[0]).toBe(1);
});

it('keeps a finite remainder when the angle or ratio is large', () => {
  expect(shortWay(1e20, 360)).toBe(-80);
  const tiny = shortWay(1, 1e-310);
  expect(Number.isFinite(tiny)).toBe(true);
  expect(Math.abs(tiny)).toBeLessThanOrEqual(5e-311);
});

it('distinguishes a transition to infinity from consecutive identical infinities', () => {
  expect(nearly(1, Infinity, 1e-12)).toBe(false);
  expect(nearly(Infinity, Infinity, 1e-12)).toBe(true);
  expect(nearly(Infinity, -Infinity, 1e-12)).toBe(false);
});
