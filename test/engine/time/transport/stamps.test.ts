import { describe, expect, it } from 'vitest';
import { above } from '../../../../src/engine/time/transport/stamps.js';

describe('above', () => {
  it.each([1000, 1000.0000000000001, -1000, 3, -0.5, 2 ** 44])(
    'gives the very next number above %s',
    (x) => {
      const next = above(x);
      expect(next).toBeGreaterThan(x);
      // Nothing lies between: their midpoint rounds to one of them.
      const mid = x + (next - x) / 2;
      expect(mid === x || mid === next).toBe(true);
    },
  );
});
