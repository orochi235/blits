import { beforeEach, describe, expect, it } from 'vitest';
import { gate, lag, slew } from '../../../../src/engine/mix/signals/follow.js';
import { level } from '../../../../src/engine/mix/signals/signals.js';
import type { Setting } from '../../../../src/types.js';

interface Part {
  id: string;
}
const part = { id: 'a' };

// One voice and one subject's worth of kept state, as the mix would hold it.
let kept = new Map<object, unknown>();
beforeEach(() => {
  kept = new Map();
});
const frame = (now: number, dt: number): Setting => ({
  timestamp: now,
  dt,
  elapsed: now,
  pass: 0,
  weight: 0,
  state: undefined as never,
  host: undefined,
  keep: (owner, init) => {
    if (!kept.has(owner)) kept.set(owner, init());
    return kept.get(owner) as never;
  },
  send: () => {},
});

describe('a follower on a clock standing still', () => {
  for (const make of [slew, lag])
    it(`${make.name} with no times follows an input set while mix time holds`, () => {
      const k = level<Part>(0);
      const w = make<Part>(k);
      expect(w(part, frame(100, 16))).toBe(0);
      k.set(1);
      expect(w(part, frame(100, 0))).toBe(1);
    });

  for (const make of [slew, lag])
    it(`${make.name} snaps on an infinite dt read in a frame it already moved in`, () => {
      const k = level<Part>(0);
      const w = make<Part>(k, { riseMs: 100 });
      w(part, frame(0, 0));
      k.set(1);
      expect(w(part, frame(50, 50))).toBeLessThan(1);
      expect(w(part, frame(50, Number.POSITIVE_INFINITY))).toBe(1);
    });
});

describe('a follower over an input that reads NaN a while', () => {
  for (const make of [slew, lag])
    it(`${make.name} takes its input again once it reads a number`, () => {
      let v = 0;
      const w = make<Part>((() => v) as never, { riseMs: 100, fallMs: 100 });
      w(part, frame(0, 0));
      v = Number.NaN;
      expect(w(part, frame(16, 16))).toBeNaN();
      v = 1;
      expect(w(part, frame(32, 16))).toBe(1);
      expect(w(part, frame(48, 16))).toBe(1);
    });
});

describe('a gate on a clock standing still', () => {
  it('switches on an input set while mix time holds', () => {
    const k = level<Part>(0);
    const w = gate<Part>(k, { on: 0.6, off: 0.4 });
    expect(w(part, frame(100, 16))).toBe(0);
    k.set(1);
    expect(w(part, frame(100, 0))).toBe(1);
    k.set(0.5);
    expect(w(part, frame(100, 0))).toBe(1);
    k.set(0);
    expect(w(part, frame(100, 0))).toBe(0);
  });
});
