import { describe, expect, it } from 'vitest';
import { createFit } from './three-fit';

const fake = () => {
  const calls: string[] = [];
  const renderer = {
    setPixelRatio: (r: number) => calls.push(`ratio ${r}`),
    setSize: (w: number, h: number) => calls.push(`size ${w}x${h}`),
  };
  const camera = { aspect: 1, fov: 40, updateProjectionMatrix: () => calls.push('projection') };
  return { calls, renderer, camera };
};

describe("the Three guide's canvas fit", () => {
  it('sizes on the first frame even where the canvas already has its default width', () => {
    const { calls, renderer, camera } = fake();
    createFit(renderer, camera, 360)(300, 1);
    expect(calls).toEqual(['ratio 1', 'size 300x360', 'projection']);
    expect(camera.aspect).toBeCloseTo(300 / 360);
  });

  it('resizes once when the pixel ratio changes, then stays put', () => {
    const { calls, renderer, camera } = fake();
    const fit = createFit(renderer, camera, 360);
    fit(301, 1);
    fit(301, 1.5);
    fit(301, 1.5);
    fit(301, 1.5);
    expect(calls).toEqual([
      'ratio 1',
      'size 301x360',
      'projection',
      'ratio 1.5',
      'size 301x360',
      'projection',
    ]);
  });
});

it('waits for a positive width without disturbing the last projection', () => {
  const { calls, renderer, camera } = fake();
  const fit = createFit(renderer, camera, 360);
  fit(0, 1);
  expect(calls).toEqual([]);
  fit(300, 1);
  fit(0, 1);
  expect(calls).toEqual(['ratio 1', 'size 300x360', 'projection']);
  expect(Number.isFinite(camera.aspect)).toBe(true);
  expect(camera.aspect).toBeGreaterThan(0);
});
