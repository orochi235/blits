import { describe, expect, it } from 'vitest';
import { kit } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import type { Channel } from '../../../src/types.js';
import { darken } from '../../../src/values/color/blend-modes.js';
import { min, norm } from '../../../src/values/color/extremes.js';
import { patch } from '../../../src/values/motion/patch.js';

interface Pose {
  v: number;
}
const part = { id: 'a' };

/** The value `voices`, each a number and a weight, fold to under `v`, cued in order. */
function folded(v: Channel<number>, voices: [number, number][]): number | undefined {
  const m = mix<object, Pose>(kit<Pose>({ v }));
  for (const [value, weight] of voices)
    m.cue({ patch: patch<object, Pose>(0, () => ({ v: value }), { writes: ['v'] }), weight });
  m.sync(0);
  return m.probe(part).v;
}

it.each([
  ['min', min],
  ['norm', norm],
])('%s keeps the bounds it was made with', (name, make) => {
  const bounds: [number, number] = [0, 100];
  const channel = make({ bounds });
  bounds[1] = 50;
  expect(channel.bounds).toEqual([0, 100]);
  expect(channel.kind).toContain('[0, 100]');
  expect(folded(channel, [[name === 'min' ? 0 : 75, name === 'min' ? 0.25 : 1]])).toBe(75);
});

describe('min', () => {
  it('takes the smallest contribution', () => {
    expect(
      folded(min(), [
        [0.7, 1],
        [0.4, 1],
        [0.9, 1],
      ]),
    ).toBe(0.4);
  });

  it('rests at its top bound, or at 1, and a weight fades toward it', () => {
    expect(folded(min({ bounds: [0, 400] }), [])).toBe(400);
    expect(folded(min(), [])).toBe(1);
    expect(folded(min({ bounds: [0, 10] }), [[2, 0.5]])).toBe(6);
  });

  it('preserves a fully weighted value when the top bound is large', () => {
    expect(folded(min({ bounds: [0, 1e18] }), [[1, 1]])).toBe(1);
  });

  it('folds as darken does on numbers, resting at 1', () => {
    const voices: [number, number][] = [
      [0.3, 0.5],
      [0.6, 1],
    ];
    expect(folded(min(), voices)).toBe(folded(darken(), voices));
  });

  it('names its bounds in its kind, and refuses a top it cannot rest at', () => {
    expect(min().kind).toBe('min');
    expect(min({ bounds: [0, 400] }).kind).toBe('min[0, 400]');
    expect(() => min({ bounds: [0, Number.POSITIVE_INFINITY] })).toThrow(/finite/);
  });
});

describe('norm', () => {
  it('gives one voice its own value', () => {
    expect(folded(norm(), [[0.8, 1]])).toBe(0.8);
    expect(folded(norm(), [])).toBe(0);
  });

  it('builds up between sum and max', () => {
    const two: [number, number][] = [
      [1, 1],
      [1, 1],
    ];
    expect(folded(norm(), two)).toBeCloseTo(Math.SQRT2, 12);
    expect(folded(norm({ power: 1 }), two)).toBe(2);
    expect(folded(norm({ power: 40 }), two)).toBeCloseTo(1, 1);
  });

  it('keeps each contribution sign, and scales one by its weight first', () => {
    expect(
      folded(norm(), [
        [3, 1],
        [-4, 1],
      ]),
    ).toBeCloseTo(-Math.sqrt(7), 12);
    expect(folded(norm(), [[0.8, 0.5]])).toBeCloseTo(0.4, 12);
  });

  it('normalizes high powers before folding large and small finite values', () => {
    const channel = norm({ power: 1024 });
    const factor = 2 ** (1 / 1024);
    expect(channel.merge(2, 2)).toBeCloseTo(2 * factor, 14);
    expect(channel.merge(0.25, 0.25)).toBeCloseTo(0.25 * factor, 14);
    expect(channel.merge(-2, -2)).toBeCloseTo(-2 * factor, 14);
    expect(channel.merge(-2, 2)).toBe(0);
  });

  it('names its power in its kind, and refuses one below 1', () => {
    expect(norm().kind).toBe('norm(2)');
    expect(norm({ power: 3, bounds: [0, 1] }).kind).toBe('norm(3)[0, 1]');
    expect(() => norm({ power: 0.5 })).toThrow(/at least 1/);
    expect(() => norm({ power: Number.POSITIVE_INFINITY })).toThrow(/finite/);
  });
});

it('invalidates the stock compatibility kind when extreme arithmetic changes', () => {
  const channel = min();
  channel.merge = Math.max;
  expect(compatibleKind(channel)).toBeUndefined();
});
