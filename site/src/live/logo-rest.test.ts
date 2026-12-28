import type { Pass, PassScene } from '@msb235/blinken';
import { expect, it } from 'vitest';
import { CYCLE, LEAVE, SHADE } from '../explainers/hues';
import { stillAs, stillFor } from './logo-rest';

const scene = (n: number, start: number, ms: number, enter = 0): PassScene => ({
  scene: n,
  start,
  ms,
  parts: {
    enter: { start, ms: enter },
    active: { start: start + enter, ms: ms - enter },
    exit: { start: start + ms, ms: 0 },
  },
  falls: {},
});
const pass = (at: number): Pass => ({
  at,
  waiting: false,
  length: 28_000,
  scenes: [scene(0, 0, 14_000, 500), scene(1, 14_000, 14_000)],
});

it('sleeps through the standing scene until the next hue sweep or the scene ends', () => {
  expect(stillFor(pass(1000), null)).toBe(13_000);
  expect(stillFor(pass(1000), 0)).toBe(LEAVE);
  expect(stillFor(pass(1000), SHADE + LEAVE - 100)).toBe(100);
  expect(stillFor(pass(13_900), 0)).toBe(100);
});

it('draws every frame while a hue sweeps, the standing scene enters, or another scene plays', () => {
  expect(stillFor(pass(1000), LEAVE + 10)).toBe(0);
  expect(stillFor(pass(200), 0)).toBe(0);
  expect(stillFor(pass(15_000), 0)).toBe(0);
  expect(stillFor(null, 0)).toBe(0);
});

it('tells one still hue from another, however the clock got there', () => {
  expect(stillAs(pass(1000), null)).toBe(-1);
  expect(stillAs(pass(1000), 0)).toBe(0);
  expect(stillAs(pass(1000), LEAVE)).toBe(null);
  expect(stillAs(pass(1000), SHADE)).toBe(1);
  expect(stillAs(pass(1000), CYCLE)).toBe(0);
  expect(stillAs(pass(15_000), 0)).toBe(null);
});
