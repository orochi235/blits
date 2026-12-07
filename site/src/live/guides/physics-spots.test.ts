import { describe, expect, it } from 'vitest';
import { spotsFor } from './physics-spots';

const HALF = 0.3;
const FLOOR = 0.05;

/** Whether two boxes `HALF` a side across, upright at `a` and `b`, overlap. */
const overlap = (a: [number, number], b: [number, number]) =>
  Math.abs(a[0] - b[0]) < 2 * HALF && Math.abs(a[1] - b[1]) < 2 * HALF;

describe("the physics guide's tidy places", () => {
  for (const px of [200, 300, 640])
    it(`keep twelve boxes apart, above the floor and inside the walls at ${px} px`, () => {
      const width = px / 40;
      const spots = spotsFor(width, 12, HALF, FLOOR);
      for (const [i, a] of spots.entries()) {
        expect(a[1] - HALF).toBeGreaterThan(FLOOR);
        expect(a[0] - HALF).toBeGreaterThanOrEqual(0);
        expect(a[0] + HALF).toBeLessThanOrEqual(width);
        for (const b of spots.slice(i + 1)) expect(overlap(a, b)).toBe(false);
      }
    });
});
