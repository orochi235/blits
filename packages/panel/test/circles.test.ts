// @vitest-environment happy-dom

import { afterEach, expect, it } from 'vitest';
import { Circles, type Screen } from '../src/circles.js';

const circles = new Circles();
afterEach(() => circles.clear());

type XY = [number, number];
/** Each stroke of the path drawn for a ring at the origin, as its points. */
function strokes(r: number, screen: Screen): XY[][] {
  circles.draw([{ voice: 1, x: 0, y: 0, r }], screen);
  const d = document.querySelector('[data-blits-panel="circles"] path')?.getAttribute('d') ?? '';
  return d
    .replace('Z', '')
    .split('M')
    .slice(1)
    .map((s) => s.split('L').map((p) => p.split(' ').map(Number) as XY));
}
const off = ([px, py]: XY, [ax, ay]: XY, [bx, by]: XY) => {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};

it('follows the boundary through a tilted perspective camera to within the stroke', () => {
  const screen: Screen = (x, y) => ({ x: (600 * x) / (300 + y), y: (600 * y) / (300 + y) });
  const [points = [], ...rest] = strokes(200, screen);
  expect(rest).toEqual([]);
  for (let i = 0; i < 1000; i++) {
    const a = (i / 1000) * 2 * Math.PI;
    const p = screen(200 * Math.cos(a), 200 * Math.sin(a));
    const near = Math.min(...points.slice(1).map((b, j) => off([p.x, p.y], points[j] as XY, b)));
    expect(near).toBeLessThan(0.8);
  }
});

it('leaves out the part of the boundary behind the camera', () => {
  const behind: Screen = (x, y) => (y < -50 ? { x: Number.NaN, y: Number.NaN } : { x, y });
  const drawn = strokes(100, behind);
  expect(drawn.length).toBe(2); // broken once, and once where the circle starts
  expect(drawn.flat().every(([, y]) => y >= -50)).toBe(true);
  // The arc reaches the edge rather than stopping at the last coarse point before it.
  expect(Math.min(...drawn.flat().map(([, y]) => y))).toBeLessThan(-49);
});

it('ends on a mapping that jumps', () => {
  const drawn = strokes(100, (x, y) => (x > 13 ? { x: x + 5000, y } : { x, y }));
  expect(drawn.flat().length).toBeLessThan(500);
});

it('draws the same through a screen that writes one point each time', () => {
  const point = { x: 0, y: 0 };
  const reused: Screen = (x, y) => Object.assign(point, { x, y });
  expect(strokes(100, reused)).toEqual(strokes(100, (x, y) => ({ x, y })));
});
