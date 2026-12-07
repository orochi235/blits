import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { Pace } from '../../../../src/engine/time/transport/pace.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
interface Part {
  id: string;
}
const still = patch<Part, Pose>(400, () => ({ x: 1 }), { writes: ['x'] });

describe('Pace', () => {
  it('reads a kept hold as standing still through it', () => {
    const p = new Pace(true);
    p.sync(0);
    p.hold(100, 150, 1);
    expect(p.reading(125)).toBe(100);
    expect(p.reading(150)).toBe(100);
    expect(p.reading(160)).toBe(110);
    expect(p.timeOf(100)).toBe(100);
    expect(p.timeOf(110)).toBe(160);
  });
});

describe('a rate change without history', () => {
  it('leaves a live voice’s start where it was', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: still, loop: false });
    m.sync(100);
    m.rate = 2;
    m.sync(116);
    expect(m.marks(-1, 1).map((k) => k.mark)).toContain('start');
    expect(m.marks(40, 60).map((k) => k.mark)).not.toContain('start');
  });
});
