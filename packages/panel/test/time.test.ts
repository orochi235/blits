import { describe, expect, it } from 'vitest';
import { clockText, gridText } from '../src/ui/time.js';

describe('clockText', () => {
  it('reads seconds under a minute', () => {
    expect(clockText(0)).toBe('0.00s');
    expect(clockText(59_994)).toBe('59.99s');
  });

  it('carries into minutes and hours', () => {
    expect(clockText(60_000)).toBe('1:00.00');
    expect(clockText(65_200)).toBe('1:05.20');
    expect(clockText(3_600_000)).toBe('1:00:00.00');
    expect(clockText(7_387_500)).toBe('2:03:07.50');
  });

  it('marks a reading that is not a time', () => {
    expect(clockText(Number.NaN)).toBe('—');
    expect(clockText(-1500)).toBe('-1.50s');
  });
});

describe('gridText', () => {
  it('names a grid in ms and per second, and none as nothing', () => {
    expect(gridText(1000 / 12)).toBe('grid 83 ms · 12/s');
    expect(gridText(40)).toBe('grid 40 ms · 25/s');
    expect(gridText(0.001)).toBe('grid 0.001 ms · 1000000/s');
    expect(gridText(1000 / 120)).toBe('grid 8.3 ms · 120/s');
    expect(gridText(1_000_000)).toBe('grid 1000000 ms · 0.001/s');
    expect(gridText(0)).toBe('');
    expect(gridText(undefined)).toBe('');
  });
});
