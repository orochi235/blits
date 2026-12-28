import { describe, expect, it } from 'vitest';
import { hold, ramp, set } from '../src/held.js';
import { lines } from '../src/lines.js';
import { Tone } from './audio.js';

describe('a hold', () => {
  it.each([5e-7, 1e-6, -1e-6])(
    'keeps the line into a point scheduled %s s from it',
    async (gap) => {
      const b = await Tone.Offline(
        () => {
          const s = new Tone.Signal(0).toDestination();
          hold(s, 0);
          ramp(s, 10, 0.01);
          ramp(s, 20, 0.02 + gap);
          ramp(s, 30, 0.03);
          ramp(s, 30, hold(s, 0.02) + 0.01);
        },
        0.04,
        1,
        48000,
      );
      const d = b.getChannelData(0);
      expect(d[480]).toBeCloseTo(10, 2);
      expect(d[720]).toBeCloseTo(15, 2);
      expect(d[1200]).toBeCloseTo(25, 1);
    },
  );
});

it('prefers an exact scheduled time over a nearby preceding point', () => {
  const target = {
    cancelAndHoldAtTime: () => {},
    setValueAtTime: () => {},
    linearRampToValueAtTime: () => {},
  };
  hold(target, 0);
  ramp(target, 10, 1);
  ramp(target, 20, 1.000001);
  expect(hold(target, 1.000001)).toBe(1.000001);
});

it('subdivides a short eased segment until its lines fit', () => {
  const points: [number, number][] = [[0, 0]];
  lines(
    (t) => t * t,
    0,
    0,
    1,
    1,
    5,
    (value, at) => points.push([at, value]),
  );
  points.push([1, 1]);
  for (let i = 1; i < points.length; i++) {
    const [a, va] = points[i - 1] as [number, number];
    const [b, vb] = points[i] as [number, number];
    expect(Math.abs((va + vb) / 2 - ((a + b) / 2) ** 2)).toBeLessThan(1e-4);
  }
});

it('never snaps a hold forward across a near scheduled step', () => {
  const target = {
    cancelAndHoldAtTime: () => {},
    setValueAtTime: () => {},
    linearRampToValueAtTime: () => {},
  };
  hold(target, 0);
  ramp(target, 10, 0.1);
  set(target, 20, 0.1);
  expect(hold(target, 0.099999)).toBe(0.099999);
});
