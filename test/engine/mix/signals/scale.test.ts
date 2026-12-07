import { describe, expect, it } from 'vitest';
import { scale } from '../../../../src/engine/mix/signals/signals.js';
import type { Setting } from '../../../../src/types.js';

interface Part {
  id: string;
}
const part = { id: 'a' };
const setting = { timestamp: 0, dt: 16 } as Setting;

describe('scale with a curve', () => {
  const along = (v: number, curve: Parameters<typeof scale>[3]) =>
    scale<Part>(() => v, 0, 100, curve)(part, setting);

  it('holds 0 at and below from, and 1 at and above to, whatever the curve', () => {
    const jumpStart = { curve: { steps: 4, jump: 'start' } } as const;
    expect(along(-10, jumpStart)).toBe(0);
    expect(along(0, jumpStart)).toBe(0);
    expect(along(100, { curve: () => 0.5 })).toBe(1);
    expect(along(200, { curve: () => 0.5 })).toBe(1);
    expect(along(50, jumpStart)).toBe(0.75);
  });

  it('keeps NaN through a curve that would answer for it', () => {
    expect(along(Number.NaN, { curve: () => 0.5 })).toBeNaN();
  });
});
