import { seamRange } from '@pg/app/Layout';
import { expect, it } from 'vitest';

it('holds a seam to the room its grid has, and keeps the kept size where there is room again', () => {
  // 240 for the diagrams, 4 for the seam and 4 on each side of it.
  expect(seamRange(1600, 240, 1600, 1000, 240)).toEqual({ min: 240, max: 748, value: 748 });
  expect(seamRange(640, 240, 1600, 1000, 240)).toEqual({ min: 240, max: 748, value: 640 });
  expect(seamRange(1600, 240, 1600, 3000, 240)).toEqual({ min: 240, max: 1600, value: 1600 });
});

it('gives a grid with no room to spare its minimum, and one not measured yet the whole range', () => {
  expect(seamRange(640, 240, 1600, 400, 240)).toEqual({ min: 240, max: 240, value: 240 });
  expect(seamRange(640, 240, 1600, undefined, 240)).toEqual({ min: 240, max: 1600, value: 640 });
});
