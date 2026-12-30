import { describe, expect, it } from 'vitest';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { originOf } from '../../../src/engine/time/map.js';
import { type Past, stintsGiven, stintsLeft } from '../../../src/engine/time/old-clocks.js';
import { inForce } from '../../../src/engine/time/stints.js';
import { clock, K, type Part, type Pose } from '../../owner-fixtures.js';

/** Clocks as a store 2.0.0 wrote kept them once it had let some go: the fourth to ninth, here. */
const past = (n: number, at: number, e: number, until: number, over: Partial<Past> = {}): Past => ({
  anchorNow: at,
  anchorElapsed: e,
  rate: 1,
  ramp: null,
  until,
  rebuilds: 0,
  sought: false,
  n,
  ...over,
});
const last = { anchorNow: 1100, anchorElapsed: 100, rate: 2, ramp: null };

describe('a list read from an old store that had let clocks go', () => {
  it('runs straight over those let go between two it kept', () => {
    const d = {
      ...last,
      rebuilds: 0,
      past: 11,
      clocks: [past(0, 0, 0, 100), past(10, 200, 300, 1100)],
    };
    const stints = stintsLeft(d) ?? [];
    expect(stints.map(({ n, from }) => [n, from])).toEqual([
      [0, -Infinity],
      [1, 100],
      [10, 200],
      [11, 1100],
    ]);
    expect(stints[1]).toMatchObject({ anchorElapsed: 100, rate: 2, sought: false });
  });

  it('dates a rebuild among them where the clock after it began, not before', () => {
    const d = {
      ...last,
      rebuilds: 1,
      past: 11,
      clocks: [past(0, 0, 0, 990), past(10, 1000, 0, 1100, { rebuilds: 1 })],
    };
    const given = stintsGiven(d, stintsLeft(d));
    expect(given?.rebuiltAt).toBe(1000);
    const [, between, after] = given?.stints ?? [];
    // Held, so it reads nothing the voice did not.
    expect(between).toMatchObject({ n: 1, from: 990, anchorElapsed: 990, rate: 0, rebuilds: 0 });
    expect(after).toMatchObject({ n: 10, from: 1000, sought: true, rebuilds: 1 });
  });

  it('gives controls from before the first clock it kept their own', () => {
    const d = { ...last, rebuilds: 0, past: 12, clocks: [past(11, 200, 300, 1100)] };
    const early = { anchorNow: 50, anchorElapsed: 20, rate: 3, ramp: null, rebuilds: 0, past: 4 };
    const given = stintsGiven(early, stintsLeft(d));
    expect(given?.stint).toBe(4);
    expect(given?.stints).toHaveLength(1);
    expect(given?.stints[0]).toMatchObject({ n: 4, from: -Infinity, rate: 3, soughtBy: -Infinity });
  });

  it('takes only a seek for one: a rate change keeps the time of the seek before it, or none', () => {
    const d = {
      ...last,
      rebuilds: 0,
      past: 4,
      clocks: [
        past(0, 0, 0, 100),
        past(1, 100, 100, 200, { sought: true }),
        past(2, 200, 50, 300),
        past(3, 300, 150, 1100),
      ],
    };
    const stints = stintsLeft(d) ?? [];
    expect(stints.map((s) => s.sought)).toEqual([false, false, true, false, false]);
    expect(stints.map((s) => s.soughtBy)).toEqual([-Infinity, -Infinity, 200, 200, 200]);
    const beyond = { ...last, anchorNow: 1200, rebuilds: 0, past: 5 };
    expect(stintsGiven(beyond, stints)?.stints.at(-1)).toMatchObject({ n: 5, soughtBy: 200 });
    expect(stints).toHaveLength(5);
  });

  it('lands a seek that kept state where the store cut the clocks before it', () => {
    // Read to 150, sent back to 100, and at 2 rates since; the store kept the first and the newest.
    const cut = past(0, 0, 0, 150, { cut: 100 });
    const d = { ...last, anchorElapsed: 900, rebuilds: 0, past: 11, clocks: [cut] };
    const from = [
      { ...d, clocks: [cut, past(10, 200, 130, 1100)] },
      // The next kept began as the cut one was left.
      { ...d, clocks: [cut, past(10, 150, 80, 1100)] },
    ];
    for (const one of from) {
      const stints = stintsLeft(one) ?? [];
      expect(stints.map((s) => [s.n, s.sought, s.soughtBy])).toEqual([
        [0, false, -Infinity],
        [1, true, 150],
        [10, false, 150],
        [11, false, 150],
      ]);
      expect(stints[1]?.anchorElapsed).toBe(100);
    }
    const m = mix<Part, Pose>(K, { history: { ms: 5000 } });
    m.sync(0);
    m.cue({ patch: clock });
    m.sync(1200);
    const voice = (m as unknown as Mixer<Part, Pose>).cued[0] as Mixer<Part, Pose>['cued'][number];
    voice.stints = stintsLeft(from[0] as (typeof from)[number]);
    voice.stint = 11;
    Object.assign(voice, { ...last, anchorElapsed: 900 });
    // At or below where it landed, a record that keeps state is dated on the clock before; past it, after.
    expect(originOf(voice, 80, true)).toBe(80);
    expect(originOf(voice, 100, true)).toBe(100);
    expect(originOf(voice, 120, true)).toBeGreaterThan(150);
    expect(originOf(voice, 120, false)).toBe(120);
  });

  it('lands one seek once, after the last clock it cut, and none where no clock was let go of', () => {
    const clocks = [past(0, 0, 0, 150, { cut: 100 }), past(3, 160, 155, 200, { cut: 100 })];
    const stints = stintsLeft({ ...last, rebuilds: 0, past: 9, clocks }) ?? [];
    expect(stints.map((s) => [s.n, s.sought])).toEqual([
      [0, false],
      [1, false],
      [3, false],
      [4, true],
      [9, false],
    ]);
    const next = stintsLeft({ ...last, rebuilds: 0, past: 4, clocks }) ?? [];
    expect(next.at(-1)).toMatchObject({ n: 4, sought: true, soughtBy: 200 });
  });
});

it('dates an owned voice’s clocks from an old store by the controls it logged beside them', () => {
  // Its owner ran past 150 and back, and at 300, passing 100 again, the voice's rate was written.
  const first = {
    anchorNow: 0,
    anchorElapsed: 0,
    rate: 1,
    ramp: null,
    rebuilds: 0,
    skipped: false,
  };
  const then = { ...first, anchorNow: 100, anchorElapsed: 100, rate: 5 };
  const before = { ...first, at: 0, earlier: null, later: null };
  const after = { ...then, at: 300, earlier: { ...first, prev: null }, later: null };
  const { stints = [] } = stintsGiven(after, null, structuredClone([before, after])) ?? {};
  expect(stints.map((s) => s.since)).toEqual([-Infinity, 300]);
  expect(inForce(stints, 150, 200).rate).toBe(1);
  expect(inForce(stints, 150, 320).rate).toBe(5);
  // In the oldest controls kept, or in none, a clock was written before any read they reach.
  expect(stintsGiven(after, null, [after])?.stints.map((s) => s.since)).toEqual([
    -Infinity,
    -Infinity,
  ]);
});

it('dates an equal legacy clock anew after a write replaced it', () => {
  const base = { anchorNow: 0, anchorElapsed: 0, rate: 1, ramp: null, rebuilds: 0, skipped: false };
  const earlier = { ...base, prev: null };
  const a = { ...base, earlier, anchorNow: 100, anchorElapsed: 100, rate: 2, at: 100 };
  const b = { ...a, rate: 3, at: 110 };
  const again = { ...a, at: 300 };
  const log = structuredClone([{ ...base, at: 0 }, a, b, again]);
  expect(stintsGiven(a, null, log)?.stints.map((s) => s.since)).toEqual([-Infinity, 100]);
  expect(stintsGiven(again, null, log)?.stints.map((s) => s.since)).toEqual([-Infinity, 300]);
});
