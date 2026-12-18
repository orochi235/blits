import { describe, expect, it } from 'vitest';
import { inForce, nextBelow, type Stint, stintsAt } from '../../../src/engine/time/stints.js';

/** A list of stints, each `[from, since]`, in the order they were written. */
const list = (...all: [from: number, since: number][]): Stint[] =>
  all.map(([from, since], n) => ({
    anchorNow: from,
    anchorElapsed: 0,
    rate: 1,
    ramp: null,
    from,
    since,
    n,
    rebuilds: 0,
    sought: false,
    soughtBy: Number.NEGATIVE_INFINITY,
    skipped: false,
    rateWritten: false,
    pendingSeek: false,
    pendingKeep: false,
  }));

describe('the stint in force', () => {
  it('is the newest that covers the time', () => {
    const l = list([-Infinity, -Infinity], [100, 100], [200, 200]);
    expect([50, 100, 150, 200, 900].map((t) => inForce(l, t).n)).toEqual([0, 1, 1, 2, 2]);
  });
  it('is never one a write behind it hid', () => {
    const l = list([-Infinity, -Infinity], [100, 100], [200, 200], [50, 350]);
    expect([40, 60, 150, 250].map((t) => inForce(l, t).n)).toEqual([0, 3, 3, 3]);
  });
  it('leaves out those written later than asked', () => {
    const l = list([-Infinity, -Infinity], [100, 100], [50, 350]);
    expect(inForce(l, 150, 300).n).toBe(1);
    expect(inForce(l, 150, 350).n).toBe(2);
  });
  it('is the oldest kept before them all', () => {
    const l = list([100, 100], [200, 200]);
    expect(inForce(l, 10).n).toBe(0);
  });
  it('is the last of two written at one time', () => {
    const l = list([-Infinity, -Infinity], [100, 100], [100, 100]);
    expect(inForce(l, 100).n).toBe(2);
  });
});

describe('what stands', () => {
  const stands = (l: Stint[]) => {
    const out: number[] = [];
    for (let i = l.length - 1; i >= 0; i = nextBelow(l, i)) out.push((l[i] as Stint).n);
    return out;
  };
  it('is walked from the latest to apply down, past those a write behind them hid', () => {
    expect(stands(list([-Infinity, 0], [100, 100], [200, 200], [50, 350], [80, 400]))).toEqual([
      4, 3, 0,
    ]);
  });
  it('takes the last of two written at one time', () => {
    expect(stands(list([-Infinity, 0], [100, 100], [100, 100]))).toEqual([2, 0]);
  });
});

describe('a list as it stood', () => {
  const l = list([-Infinity, -Infinity], [100, 100], [200, 200]);
  it('drops what was written since', () => {
    expect(stintsAt(l, 2)?.map((s) => s.n)).toEqual([0, 1]);
    expect(stintsAt(l, 3)).toBe(l);
    expect(stintsAt(l, 0)).toBeNull();
  });
  it('counts those let go of', () => {
    expect(stintsAt(l.slice(1), 2)?.map((s) => s.n)).toEqual([1]);
  });
});
