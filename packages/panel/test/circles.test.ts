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

it('draws a piece that shows only between two of the points it starts from', () => {
  const a = Math.PI / 32;
  const along = (x: number, y: number) => x * Math.cos(a) + y * Math.sin(a);
  const clipped: Screen = (x, y) =>
    along(x, y) < 99.9 ? { x: Number.NaN, y: Number.NaN } : { x: 4 * x, y: 4 * y };
  const [cap = [], ...rest] = strokes(100, clipped);
  expect(rest).toEqual([]);
  const [first, last] = [cap[0] as XY, cap.at(-1) as XY];
  expect(Math.hypot(last[0] - first[0], last[1] - first[1])).toBeGreaterThan(34);
});

it.each([5000, 40, -5000])('ends on a mapping that jumps by %d, with no line across', (gap) => {
  const drawn = strokes(100, (x, y) => (x > 13 ? { x: x + gap, y } : { x, y }));
  expect(drawn.flat().length).toBeLessThan(500);
  for (const stroke of drawn)
    for (const [i, [x, y]] of stroke.slice(1).entries()) {
      const [px, py] = stroke[i] as XY;
      expect(Math.hypot(x - px, y - py)).toBeLessThan(39);
    }
  // Up to each side of the gap, above and below.
  const near = (x: number) => drawn.flat().filter((p) => Math.abs(p[0] - x) < 1e-6).length;
  expect(near(13)).toBe(2);
  expect(near(13 + gap)).toBe(2);
});

it('draws a circle far wider than the screen whole', () => {
  const [stroke = [], ...rest] = strokes(1e9, (x, y) => ({ x, y }));
  expect(rest).toEqual([]);
  expect(stroke.length).toBeGreaterThan(4000);
});

it('draws the same through a screen that writes one point each time', () => {
  const point = { x: 0, y: 0 };
  const reused: Screen = (x, y) => Object.assign(point, { x, y });
  expect(strokes(100, reused)).toEqual(strokes(100, (x, y) => ({ x, y })));
});

it('breaks a stroke at a clipped span between coarse samples', () => {
  const drawn = strokes(100, (x, y) =>
    x > 98.5 && x < 99.5 ? { x: Number.NaN, y: Number.NaN } : { x, y },
  );
  for (const stroke of drawn)
    for (let i = 1; i < stroke.length; i++)
      expect((stroke[i - 1]?.[0] ?? 0) > 99).toBe((stroke[i]?.[0] ?? 0) > 99);
});

it('draws a wrap excursion between coarse samples', () => {
  const angle = Math.PI / 32;
  const drawn = strokes(30, (x, y) => {
    const across = x * Math.cos(angle) + y * Math.sin(angle);
    return { x: across > 29.95 ? across - 200 : across, y };
  });
  expect(drawn.some((stroke) => stroke.length > 1 && stroke.every(([x]) => x < -160))).toBe(true);
});

it('breaks jumps in both halves of a final subdivision', () => {
  const drawn = strokes(3000, (x, y) => ({
    x: y >= 0.75 && y < 3.75 ? x + 200 : x,
    y: y >= 3.75 && y < 6 ? y + 300 : y,
  }));
  expect(drawn.flat().some(([x]) => x > 3150)).toBe(true);
  expect(drawn.flat().some(([, y]) => y > 250)).toBe(true);
  for (const stroke of drawn)
    for (const [i, [x, y]] of stroke.slice(1).entries()) {
      const [px, py] = stroke[i] as XY;
      expect(Math.hypot(x - px, y - py)).toBeLessThan(40);
    }
});

it('owns the circle stroke and fill even on a page that styles SVG paths', () => {
  const style = document.head.appendChild(document.createElement('style'));
  style.textContent = 'svg path { fill: red !important; stroke: none !important; }';
  try {
    strokes(10, (x, y) => ({ x, y }));
    const path = document.querySelector<SVGPathElement>('[data-blits-panel="circles"] path');
    expect(path?.style.getPropertyValue('fill')).toBe('none');
    expect(path?.style.getPropertyPriority('fill')).toBe('important');
    expect(path?.style.getPropertyPriority('stroke')).toBe('important');
    expect(path?.style.getPropertyValue('stroke')).not.toBe('none');
    expect(path?.style.getPropertyValue('stroke')).not.toBe('');
  } finally {
    style.remove();
  }
});
