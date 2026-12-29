import { createRange, drawGrid } from '@stress/grid';
import { fillTiles, tiling } from '@stress/paint';
import { draw as drawHeatmap } from '@stress/scenarios/heatmap/view';
import { expect, test } from 'vitest';

type Rect = [x: number, y: number, w: number, h: number];

const canvas = (ratio = 1) => {
  const fills: string[] = [];
  const rects: Rect[] = [];
  const images: Uint8ClampedArray[] = [];
  const ctx = {
    createImageData: (w: number, h: number) =>
      ({ data: new Uint8ClampedArray(w * h * 4) }) as ImageData,
    putImageData: (image: ImageData) => images.push(image.data),
    fillStyle: '' as string | CanvasGradient | CanvasPattern,
    getTransform: () => ({ a: ratio, d: ratio }) as DOMMatrix,
    fillRect(...rect: Rect) {
      fills.push(ctx.fillStyle as string);
      rects.push(rect);
    },
  };
  return { ctx, fills, rects, images };
};

test('scales a reading to the range seen across frames, not one frame alone', () => {
  const range = createRange();
  const { ctx, fills } = canvas();
  for (const v of [0, 1, 0.5]) drawGrid(ctx, Float64Array.of(v), 10, 10, range);
  expect(fills).toEqual(['#000000', '#ffffff', '#808080']);
});

test('keeps both ends of a range whose width exceeds the number range', () => {
  const { ctx, fills } = canvas();
  drawGrid(ctx, Float64Array.of(-1e308, 0, 1e308), 30, 10, createRange());
  expect(fills).toEqual(['#000000', '#808080', '#ffffff']);
});

test('draws a reading that is not a number in a color of its own', () => {
  const { ctx, fills } = canvas();
  drawGrid(ctx, Float64Array.of(0, 1, Number.NaN), 30, 10, createRange());
  expect(fills[2]).toBe('#cc3333');
  expect(fills[2]).not.toBe(fills[1]);
});

test('dense tiles average their colors before rounding, with opaque full coverage', () => {
  const { ctx, images } = canvas();
  fillTiles(ctx, 2, 1, 1, (i) => (i === 0 ? 0xff0000 : 0x0000ff));
  expect(Array.from(images[0] ?? [])).toEqual([128, 0, 128, 255]);
});

test('tiling chooses the integer grid with squarest cells', () => {
  expect(tiling(3, 700, 500)).toEqual({ cols: 2, rows: 2 });
  expect(tiling(3, 500, 1500)).toEqual({ cols: 1, rows: 3 });
  expect(tiling(3, 1500, 500)).toEqual({ cols: 3, rows: 1 });
});

test.each([1, 1.5])(
  'neighbors share an edge on a whole device pixel at pixel ratio %s',
  (ratio) => {
    const { ctx, rects } = canvas(ratio);
    drawGrid(ctx, Float64Array.of(0, 1), 101, 50, createRange());
    drawHeatmap(ctx as unknown as CanvasRenderingContext2D, 101, 50, 2, new Float64Array(10), 5);
    expect(rects).toHaveLength(4);
    for (const k of [0, 2]) {
      const [left, right] = rects.slice(k, k + 2) as [Rect, Rect];
      expect(left[0]).toBe(0);
      expect(left[2]).toBe(right[0]);
      expect(right[0] * ratio).toBeCloseTo(Math.round(right[0] * ratio), 9);
      // The canvas's own edge is on no whole pixel at 1.5, so the last cell ends within one of it.
      expect(Math.abs(right[0] + right[2] - 101)).toBeLessThan(1 / ratio);
    }
  },
);
