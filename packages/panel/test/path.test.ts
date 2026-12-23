import { describe, expect, it } from 'vitest';
import { insetRange, pathOf, rangeOf, timeSpan } from '../src/ui/path.js';

describe('ChannelPlot paths', () => {
  it('pads the range and never collapses it', () => {
    expect(rangeOf([{ id: 'a', hue: 0, values: [0, 10] }]).range).toEqual([-0.5, 10.5]);
    expect(rangeOf([{ id: 'a', hue: 0, values: [3, 3] }]).range).toEqual([2.5, 3.5]);
    expect(rangeOf([])).toEqual({ range: [-0.5, 0.5], unit: 1 });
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

it('uses finite sample bounds when a requested span is empty', () => {
  expect(timeSpan([0, 1000, 3000], [2000, 2000])).toEqual([0, 3000]);
  expect(timeSpan([NaN, 1500, 3000, Infinity])).toEqual([1500, 3000]);
});

it('lifts the trace at a non-finite timestamp and continues with the next segment', () => {
  expect(
    pathOf(
      [0, NaN, 200, 300],
      [0, 1, 2, 3],
      (t) => t,
      (v) => v,
    ),
  ).toBe('M0 0h0M200 2L300 3');
});

it('scales to the values and segment intersections drawn in the window', () => {
  const series = [{ id: 'x', hue: 0, values: [10_000, 0, 1, 2] }];
  expect(rangeOf(series, { times: [0, 1, 2, 3], span: [1, 3] }).range).toEqual([-0.1, 2.1]);
  const [lo, hi] = rangeOf(series, { times: [0, 1, 2, 3], span: [1.25, 1.75] }).range;
  expect(lo).toBeCloseTo(0.225);
  expect(hi).toBeCloseTo(0.775);
});
