import { idle } from '@stress/scenarios/idle';
import { expect, test } from 'vitest';

test('idle draws the voice position across its fixed range', () => {
  const positions: number[] = [];
  const ctx = {
    arc: (x: number) => positions.push(x),
    beginPath() {},
    fill() {},
  } as unknown as CanvasRenderingContext2D;
  const s = idle({ seed: 1, size: 1 });
  try {
    for (let f = 0; f <= 30; f++) {
      s.step(f);
      if (f % 30 === 0) s.draw?.(ctx, 240, 120);
    }
    expect(positions).toHaveLength(2);
    expect(positions[0]).toBeCloseTo(5);
    expect(positions[1]).toBeCloseTo(120);
  } finally {
    s.close();
  }
});
