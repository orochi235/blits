import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Part {
  id: string;
}
const part: Part = { id: 'a' };
const KIT = kit<Pose>({ x: sum() });
const climb = (ms: number) =>
  patch<Part, Pose>(ms, (phase) => ({ x: phase * 10 }), { writes: ['x'] });

const taped = () => mix<Part, Pose>(KIT, { history: { ms: 100_000, tape } });

describe('a sync under a drive', () => {
  it('counts the time it moves the clock on toward played', () => {
    const m = taped();
    m.sync(0);
    m.sync(100);
    m.cue({ patch: climb(100), subjects: [part] });
    m.sync(200);
    m.seek(50);
    m.rate = 1;
    const was = m.played;
    m.sync(216);
    expect(m.played - was).toBe(16);
  });
});

describe('a drive running back', () => {
  it('stops at the earliest time history reaches when it lands exactly there', () => {
    const m = taped();
    m.sync(0);
    m.sync(100);
    m.rate = -1;
    m.sync(200);
    expect(m.now).toBe(0);
    expect(m.rate).toBe(0);
  });
});

describe('when, under a drive running back', () => {
  it('uses retained host times and answers Infinity before history', () => {
    const m = taped();
    m.sync(0);
    m.sync(100);
    m.rate = -1;
    expect(m.when(-50)).toBe(Number.POSITIVE_INFINITY);
    expect(m.when(50)).toBe(50);
    expect(m.time(50)).toBe(50);
    expect(m.time(150)).toBe(50);
  });
});
