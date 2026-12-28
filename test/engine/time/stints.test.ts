import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { leastRead } from '../../../src/engine/time/history-range.js';
import {
  inForce,
  nextBelow,
  type Stint,
  stintCount,
  stintsAt,
  stintsBy,
  undozed,
} from '../../../src/engine/time/stints.js';
import type { Voice } from '../../../src/engine/voice/voice.js';
import { clock, K, type Part, type Pose } from '../../owner-fixtures.js';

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
  it('has the one its controls ran on put back in its place, with those since still counted', () => {
    const all = list([-Infinity, -Infinity], [100, 100], [200, 200], [300, 300]);
    const by = (kept: Stint[], stint: number) =>
      stintsBy(kept, { ...(all[stint] as Stint), given: 4, stint });
    const kept = [all[0], all[3]] as Stint[];
    expect(by(all, 1)).toBe(all);
    expect(by(kept, 1)?.map((s) => s.n)).toEqual([0, 1, 3]);
    // The newest let go of: none written next takes its number, and nothing reads it.
    const back = by(kept.slice(0, 1), 1) as Stint[];
    expect(stintCount(back)).toBe(4);
    expect([50, 150, 900].map((t) => inForce(back, t).n)).toEqual([0, 1, 1]);
    // Read again by a control made when it ran on the newest.
    expect(
      inForce(stintsBy(back, { ...(all[3] as Stint), given: 4, stint: 3 }) as Stint[], 900),
    ).toMatchObject({ n: 3, from: 300 });
  });
});

it('restores only the stints from the chosen sleep when two wakes share a mix time', () => {
  const asleep = list([-Infinity, -Infinity], [100, 100], [200, 200], [200, 200]);
  const stints = asleep.map((s, i) => (i === 0 ? s : { ...s, since: 200, asleep: s }));
  const voice = { stints, stint: 3, dozedStints: 2 } as unknown as Voice<unknown, unknown>;
  undozed(voice);
  expect(voice.stints?.[1]).toBe(stints[1]);
  expect(voice.stints?.slice(2)).toEqual(asleep.slice(2));
});

it('recomputes the least clock reading when the history window changes in one frame', () => {
  const stints = list([0, -Infinity], [200, 200]);
  const voice = { ...stints[1], owner: null, stints, stopsAt: Infinity } as unknown as Voice<
    unknown,
    unknown
  >;
  expect(leastRead(voice, 300, 500, 1)).toBe(100);
  expect(leastRead(voice, 450, 500, 1)).toBe(250);
});

it.each([false, true])('lets go of superseded rate writes in a pause (owned %s)', (owned) => {
  const m = mix<Part, Pose>(K, { history: { ms: 100, tape: createHistory } }) as Mixer<Part, Pose>;
  m.sync(0);
  const owner = owned ? m.owns({}) : undefined;
  const child = m.cue({ owner, patch: clock });
  m.sync(100);
  m.rate = 0;
  for (let t = 101; t < 2100; t++) {
    m.sync(t);
    child.rate = t % 2 === 0 ? 1 : 2;
  }
  const voice = m.cued.find((v) => v.holding === null);
  expect(voice?.stints?.length).toBeLessThan(512);
  expect(child.rate).toBe(2);
  m.seek(50);
  expect(child.rate).toBe(1);
  expect(child.elapsed).toBe(50);
});
