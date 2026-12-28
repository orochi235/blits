import { describe, expect, it } from 'vitest';
import { lines } from '../src/lines.js';

/** The points `lines` writes for `f` from 0 to `to`, both ends included. */
function pointsOf(f: (a: number) => number, to: number): [at: number, value: number][] {
  const points: [number, number][] = [[0, f(0)]];
  lines(f, 0, f(0), to, f(to), 5, (value, at) => points.push([at, value]));
  points.push([to, f(to)]);
  return points;
}

/** How far the lines through `points` stand off `f`, read `n` times in each. */
function worst(f: (a: number) => number, points: readonly [number, number][], n = 8): number {
  let max = 0;
  for (let i = 1; i < points.length; i++) {
    const [a, va] = points[i - 1] as [number, number];
    const [b, vb] = points[i] as [number, number];
    for (let k = 1; k < n; k++)
      max = Math.max(max, Math.abs(f(a + ((b - a) * k) / n) - (va + ((vb - va) * k) / n)));
  }
  return max;
}

describe('lines', () => {
  it.each([4, 16])('fit a %s kHz sine to a ten-thousandth of its size', (khz) => {
    const sine = (a: number) => Math.sin(2 * Math.PI * khz * a);
    expect(worst(sine, pointsOf(sine, 4))).toBeLessThan(2.1e-4);
  });

  it('close in on a jump inside a bend in a few dozen points', () => {
    const jump = 7.3;
    const f = (a: number) => (a / 20) ** 2 + (a < jump ? 0 : 1);
    const points = pointsOf(f, 20);
    expect(points.length).toBeLessThan(120);
    const after = points.findIndex(([at]) => at >= jump);
    expect((points[after]?.[0] ?? 0) - (points[after - 1]?.[0] ?? 0)).toBeLessThan(0.005);
  });

  it('stop on a function no line fits', () => {
    let seed = 1;
    const noise = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    expect(pointsOf(noise, 5).length).toBeLessThan(20_000);
  });

  it('take as many points for an eased stretch as its fit needs', () => {
    const smooth = (a: number) => (a / 40) ** 2 * (3 - (2 * a) / 40);
    const points = pointsOf(smooth, 40);
    expect(points).toHaveLength(91);
    expect(worst(smooth, points)).toBeLessThan(1.1e-4);
  });
});
