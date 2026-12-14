import { describe, expect, it } from 'vitest';
import { kit, sum, vec } from '../src/engine/fold/channels.js';
import { mean } from '../src/engine/fold/mean.js';
import { fold } from '../src/engine/fold/stack.js';
import { mix } from '../src/engine/mix/mixer.js';
import { patch } from '../src/values/motion/patch.js';

interface Pose {
  x: number;
  aim?: number;
  goal?: number[];
}
interface Part {
  id: string;
}
const PART = kit<Pose>({ x: sum(), aim: mean(), goal: vec(2, mean()) });
const part = { id: 'a' };

const holds = <K extends keyof Pose>(channel: K, value: Pose[K]) =>
  patch<Part, Pose>(1000, () => ({ [channel]: value }) as Partial<Pose>, { writes: [channel] });

describe('mean', () => {
  for (const lanes of [false, true])
    it(`takes the weighted mean of the voices writing it${lanes ? ', on lanes' : ''}`, () => {
      const m = mix<Part, Pose>(PART, { lanes });
      m.cue({ patch: holds('aim', 0), weight: 0.25 });
      m.cue({ patch: holds('aim', 8), weight: 0.75 });
      m.cue({ patch: holds('goal', [0, 10]), weight: 0.5 });
      m.cue({ patch: holds('goal', [4, 20]), weight: 0.5 });
      m.sync(16);
      const pose = m.probe(part);
      expect(pose.aim).toBeCloseTo(6, 9);
      expect(pose.goal?.[0]).toBeCloseTo(2, 9);
      expect(pose.goal?.[1]).toBeCloseTo(15, 9);
    });

  it('gives a lone voice its own value at any weight above 0', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: holds('aim', 3), weight: 0.01 });
    m.sync(16);
    expect(m.probe(part).aim).toBe(3);
  });

  it('is absent from a pose no voice writes it in', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: holds('x', 1) });
    m.cue({ patch: holds('aim', 3), weight: 0 });
    m.sync(16);
    expect(m.probe(part).aim).toBeUndefined();
    expect('goal' in m.probe(part)).toBe(false);
  });

  it('crossfades from one voice to another, cued in that order', () => {
    const m = mix<Part, Pose>(PART);
    m.sync(0);
    const a = m.cue({ patch: holds('aim', 0) });
    m.cue({ patch: holds('aim', 10), fade: { in: 100 } });
    a.fade({ over: 100 });
    const seen: number[] = [];
    for (const t of [0, 25, 50, 75, 99]) {
      m.sync(t);
      seen.push(m.probe(part).aim as number);
    }
    expect(seen[0]).toBeCloseTo(0, 9);
    expect(seen[2]).toBeCloseTo(5, 6);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThan(seen[i - 1] as number);
  });

  it('averages the members of a role by weight', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: holds('goal', [0, 0]), role: 'walk', weight: 0.5 });
    m.cue({ patch: holds('goal', [2, 4]), role: 'walk', weight: 0.5 });
    m.sync(16);
    expect(m.probe(part).goal).toEqual([1, 2]);
  });

  for (const lanes of [false, true])
    it(`pulls the mean into columns, NaN where no voice writes it${lanes ? ', on lanes' : ''}`, () => {
      const m = mix<Part, Pose>(PART, { lanes });
      const b = { id: 'b' };
      m.cue({ patch: holds('goal', [0, 10]), weight: 0.5, subjects: [part] });
      m.cue({ patch: holds('goal', [4, 20]), weight: 0.5, subjects: [part] });
      m.cue({ patch: holds('x', 1) });
      m.sync(16);
      const out = { x: new Float64Array(2), goal: new Float64Array(4) };
      m.pull([part, b], out);
      expect([...out.goal.slice(0, 2)]).toEqual([2, 15]);
      expect(out.goal.slice(2).every(Number.isNaN)).toBe(true);
    });

  it('folds the same way with no mix', () => {
    expect(fold(PART, [{ aim: 2 }, { aim: 6 }], [0.5, 0.5]).aim).toBe(4);
    expect(fold(PART, [{ x: 1 }]).aim).toBeUndefined();
  });

  it('refuses a vec that mixes means with other rules', () => {
    expect(() => vec([mean(), sum()])).toThrow(/means on every axis/);
    expect(() => vec([mean(), mean()])).not.toThrow();
  });
});
