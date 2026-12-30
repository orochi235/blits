import { describe, expect, it } from 'vitest';
import {
  backWith,
  type Clock,
  clampWeight,
  crossingWith,
  elapsedWith,
  envelope,
  passAt,
  passesOf,
  phaseAt,
  phaseBefore,
  rampTurn,
  rateWith,
  rebaseWith,
  retime,
  timeWith,
} from '../../../src/engine/time/clock.js';

describe('clock', () => {
  it('counts passes from a loop', () => {
    expect(passesOf(undefined)).toBe(1);
    expect(passesOf(true)).toBe(Number.POSITIVE_INFINITY);
    expect(passesOf(false)).toBe(1);
    expect(passesOf(3)).toBe(3);
  });

  it('places elapsed time within a pass, and holds phase 1 once the passes are done', () => {
    const at = (e: number, duration: number, passes: number) => ({
      phase: phaseAt(e, duration, passes),
      pass: passAt(e, duration, passes),
    });
    expect(at(250, 1000, Number.POSITIVE_INFINITY)).toEqual({ phase: 0.25, pass: 0 });
    expect(at(2250, 1000, Number.POSITIVE_INFINITY)).toEqual({ phase: 0.25, pass: 2 });
    expect(at(2250, 1000, 2)).toEqual({ phase: 1, pass: 1 });
    expect(at(500, 0, 1)).toEqual({ phase: 0, pass: 0 });
  });

  it('clamps a weight to 0..1', () => {
    expect(clampWeight(-0.5)).toBe(0);
    expect(clampWeight(0.4)).toBe(0.4);
    expect(clampWeight(1.7)).toBe(1);
  });

  it('reaches the furthest a turning ramp reads at the moment it turns', () => {
    const check = (from: number, to: number, over: number, anchorNow: number, e: number) => {
      const ramp = { from, to, over };
      const c: Clock = { anchorNow, anchorElapsed: e, rate: to, ramp };
      const turn = rampTurn(c, ramp);
      const furthest = elapsedWith(c, turn);
      const first = Math.sign(from);
      expect(crossingWith(c, furthest, first)).toBe(turn);
      expect(first > 0 ? timeWith(c, furthest) : backWith(c, furthest)).toBe(turn);
      const inside = furthest - first * 2 * Number.EPSILON * Math.max(1, Math.abs(furthest));
      if ((inside - e) * first > 0)
        expect(crossingWith(c, inside, first)).toBeLessThanOrEqual(turn);
    };
    check(3, -2, 100, 0, 0);
    check(-3, 2, 100, 0, 0);
    check(7, -43, 50, 0, 100);
    check(-7, 43, 50, 0, -100);
    for (let i = 1; i < 40; i++)
      for (let j = 1; j < 40; j += 3) {
        check(i / 7, -j / 3, 10 * i + j, 1e5 / j, i * 0.3);
        check(-i / 7, j / 3, 10 * i + j, 1e5 / j, i * 0.3);
      }
  });

  it('reaches what a ramp to rest reads at its end when it ends', () => {
    for (let i = 1; i < 60; i++) {
      const c: Clock = {
        anchorNow: 1000 / i,
        anchorElapsed: i / 3,
        rate: 0,
        ramp: { from: i / 7, to: 0, over: 100 / i },
      };
      const end = c.anchorNow + 100 / i;
      expect(timeWith(c, elapsedWith(c, end))).toBe(end);
    }
  });

  it('reaches the target of a ramp at its end, where host time far from 0 lands a few ulps short', () => {
    const anchorNow = 1e7 + 0.1;
    const c: Clock = {
      anchorNow,
      anchorElapsed: 0,
      rate: 2.3,
      ramp: { from: 1, to: 2.3, over: 100 },
    };
    const end = anchorNow + 100;
    const short = end - 2 * Number.EPSILON * end;
    expect(short).toBeLessThan(end);
    expect(rateWith(c, short)).toBe(2.3);
    rebaseWith(c, short);
    expect(c.ramp).toBeNull();
    expect(rateWith(c, short + 1)).toBe(2.3);
  });
});

it('inverts the first crossing of a ramp that turns forward', () => {
  const c: Clock = {
    anchorNow: 0,
    anchorElapsed: 100,
    rate: 1,
    ramp: { from: -1, to: 1, over: 100 },
  };
  const t = timeWith(c, 80);
  expect(t).toBeCloseTo(27.639320225, 8);
  expect(elapsedWith(c, t)).toBeCloseTo(80);
});

it('inverts the reachable endpoint of a stopping ramp', () => {
  const c: Clock = {
    anchorNow: 0,
    anchorElapsed: 0,
    rate: 0,
    ramp: { from: 0.1, to: 0, over: 11 },
  };
  expect(elapsedWith(c, 11)).toBe(0.55);
  expect(timeWith(c, 0.55)).toBe(11);
});

it('inverts a shallow ramp from rest', () => {
  const c: Clock = {
    anchorNow: 30,
    anchorElapsed: 0,
    rate: 1e-6,
    ramp: { from: 0, to: 1e-6, over: 1e6 },
  };
  expect(timeWith(c, 0.125)).toBe(500_030);
});

it('reads the start of an exact negative loop pass', () => {
  expect(phaseBefore(-3 * 0.1, 0.1)).toBe(0);
  expect(phaseBefore(-0.29, 0.1)).toBeCloseTo(0.1);
});

it('keeps a pending ramp anchored until a rate write supersedes it', () => {
  const c: Clock = {
    anchorNow: 100,
    anchorElapsed: 0,
    rate: 3,
    ramp: { from: 1, to: 3, over: 100 },
  };
  rebaseWith(c, 50);
  expect(elapsedWith(c, 100) - elapsedWith(c, 50)).toBe(50);
  expect(rateWith(c, 100)).toBe(1);
  retime(c, 50, 2, 25);
  expect(elapsedWith(c, 50)).toBe(-50);
  expect(rateWith(c, 75)).toBe(2);
});

it('keeps phase zero for an endless patch running backward', () => {
  expect(phaseBefore(-16, Infinity)).toBe(0);
});

it('uses full weight at the full endpoint of each fade', () => {
  const ease = (u: number) => u * 0.5;
  expect(envelope(100, null, ease, false, 100, 0)).toBe(1);
  expect(envelope(0, null, ease, false, 100, 0, { at: 50, from: 0.5, over: 100 })).toBe(1);
  expect(envelope(0, { at: 100, over: 100, rest: false }, ease, false, 100, 0)).toBe(1);
});
