import { scenarios } from '@stress/registry';
import { draw } from '@stress/scenarios/heatmap/view';
import { expect, test } from 'vitest';

const play = (name: string, size: number, frames: number, seed = 1, lanes?: boolean) => {
  const entry = scenarios[name];
  if (!entry) throw new Error(name);
  const s = entry.make({ seed, size, lanes });
  const buf = new Float64Array(s.width);
  const trace: number[][] = [];
  for (let f = 0; f < frames; f++) {
    s.step(f);
    s.read(buf);
    trace.push(Array.from(buf));
  }
  return { s, trace };
};

test('cells settle on their last targets and the lanes agree with the general path', async () => {
  const { s } = play('heatmap', 0.1, 300);
  expect((await s.check()).filter((f) => f.kind === 'fail')).toEqual([]);
  s.close();
});

test('the same seed plays the same bits, lanes on or off', () => {
  const on = play('heatmap', 0.05, 120, 7, true);
  const off = play('heatmap', 0.05, 120, 7, false);
  expect(on.trace.length).toBe(120);
  expect(on.trace.every((row, f) => row.every((v, k) => Object.is(v, off.trace[f]?.[k])))).toBe(
    true,
  );
  on.s.close();
  off.s.close();
});

test('a single cell keeps retargeting at the 20 Hz trough', () => {
  const entry = scenarios.heatmap;
  if (!entry) throw new Error('missing heatmap');
  const s = entry.make({ seed: 1, size: 0.001 });
  try {
    for (let f = 0; f < 420; f++) s.step(f);
    const before = s.stats().retargets ?? 0;
    for (let f = 420; f < 480; f++) s.step(f);
    const ticks = (s.stats().retargets ?? 0) - before;
    expect(ticks).toBeGreaterThanOrEqual(20);
    expect(ticks).toBeLessThanOrEqual(21);
  } finally {
    s.close();
  }
});

test('heatmap tiles share edges and leave the incomplete row empty past its last cell', () => {
  const rects: number[][] = [];
  const ctx = {
    fillRect: (...rect: number[]) => rects.push(rect),
  } as unknown as CanvasRenderingContext2D;
  draw(ctx, 500, 497, 101, new Float64Array(505), 5);
  expect(rects[0]?.[2]).toBe(rects[1]?.[0]);
  expect((rects[87]?.[0] ?? 0) + (rects[87]?.[2] ?? 0)).toBe(500);
  for (const [, y, , height] of rects.slice(88, 99) as [number, number, number, number][]) {
    expect(y + height).toBe(rects[99]?.[1]);
  }
  expect((rects[100]?.[1] ?? 0) + (rects[100]?.[3] ?? 0)).toBe(497);
});
