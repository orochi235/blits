import { createRange, drawGrid } from '@stress/grid';
import { expect, test } from 'vitest';

const canvas = () => {
  const fills: string[] = [];
  const ctx = {
    fillStyle: '' as string | CanvasGradient | CanvasPattern,
    fillRect() {
      fills.push(ctx.fillStyle as string);
    },
  };
  return { ctx, fills };
};

test('scales a reading to the range seen across frames, not one frame alone', () => {
  const range = createRange();
  const { ctx, fills } = canvas();
  for (const v of [0, 1, 0.5]) drawGrid(ctx, Float64Array.of(v), 10, 10, range);
  expect(fills).toEqual(['rgb(0 0 0)', 'rgb(255 255 255)', 'rgb(128 128 128)']);
});

test('keeps both ends of a range whose width exceeds the number range', () => {
  const { ctx, fills } = canvas();
  drawGrid(ctx, Float64Array.of(-1e308, 0, 1e308), 30, 10, createRange());
  expect(fills).toEqual(['rgb(0 0 0)', 'rgb(128 128 128)', 'rgb(255 255 255)']);
});

test('draws a reading that is not a number in a color of its own', () => {
  const { ctx, fills } = canvas();
  drawGrid(ctx, Float64Array.of(0, 1, Number.NaN), 30, 10, createRange());
  expect(fills[2]).not.toMatch(/^rgb\(/);
  expect(fills[2]).not.toBe(fills[1]);
});
