import { describe, expect, it } from 'vitest';
import { insetRange, pathOf, rangeOf, timeSpan } from '../src/ui/path.js';

describe('ChannelPlot paths', () => {
  it('pads the range and never collapses it', () => {
    expect(rangeOf([{ id: 'a', hue: 0, values: [0, 10] }])).toEqual([-0.5, 10.5]);
    expect(rangeOf([{ id: 'a', hue: 0, values: [3, 3] }])).toEqual([2.5, 3.5]);
    expect(rangeOf([])).toEqual([-0.5, 0.5]);
  });
  it('leaves px pixels of room beyond each end of the range', () => {
    const [lo, hi] = insetRange([0, 1], 10, 100);
    expect(lo).toBeCloseTo(-0.125);
    expect(hi).toBeCloseTo(1.125);
    expect(((0 - lo) / (hi - lo)) * 100).toBeCloseTo(10);
  });
  it('shows at least a second of time, so one sample does not ask for ticks a nanosecond apart', () => {
    expect(timeSpan([1500])).toEqual([1500, 2500]);
    expect(timeSpan([])).toEqual([0, 1000]);
    expect(timeSpan([0, 40, 3000])).toEqual([0, 3000]);
    expect(timeSpan([0, 40], [200, 800])).toEqual([200, 800]);
    expect(timeSpan([0, 16])).toEqual([0, 1000]);
  });
  it('draws a given span as given, however short', () => {
    expect(timeSpan([0, 16], [0, 0.5])).toEqual([0, 0.5]);
  });
  it('marks a lone value with a zero-length segment, so a round cap draws it as a dot', () => {
    expect(
      pathOf(
        [0],
        [5],
        (t) => t,
        (v) => v,
      ),
    ).toBe('M0 5h0');
  });
  it('builds a polyline path, skipping non-finite values', () => {
    expect(
      pathOf(
        [0, 1, 2],
        [0, Number.NaN, 2],
        (t) => t * 10,
        (v) => v,
      ),
    ).toBe('M0 0h0M20 2h0');
    expect(
      pathOf(
        [0, 1],
        [1, 2],
        (t) => t,
        (v) => -v,
      ),
    ).toBe('M0 -1L1 -2');
  });
});
