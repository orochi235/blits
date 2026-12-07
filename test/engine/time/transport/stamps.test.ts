import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { above } from '../../../../src/engine/time/transport/stamps.js';
import { patch } from '../../../../src/values/motion/patch.js';

describe('above', () => {
  it.each([1000, 1000.0000000000001, -1000, 3, -0.5, 2 ** 44])(
    'gives the very next number above %s',
    (x) => {
      const next = above(x);
      expect(next).toBeGreaterThan(x);
      // Nothing lies between: their midpoint rounds to one of them.
      const mid = x + (next - x) / 2;
      expect(mid === x || mid === next).toBe(true);
    },
  );
});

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

describe("the tape's stamps", () => {
  it('tell apart the calls of two frames at one host time', () => {
    const m = mix<Part, Pose>(KIT, { history: { ms: 100_000, tape } });
    m.sync(0);
    m.sync(100);
    m.cue({ patch: climb(1000), subjects: [part] });
    m.cue({ patch: climb(1000), subjects: [part] });
    const first = m.seq;
    m.sync(100);
    m.cue({ patch: climb(1000), subjects: [part] });
    m.sync(600);
    expect(m.probe(part).x).toBeCloseTo(15, 6);
    m.seek({ frame: first });
    expect(m.probe(part).x).toBe(0);
    m.sync(700);
    m.sync(1100);
    // The later frame's cue plays again: two voices at 5 and a third that started by 200.
    expect(m.probe(part).x).toBeGreaterThan(14);
  });

  it('play the first call kept after a prune no sooner than it was made', () => {
    const m = mix<Part, Pose>(KIT, { history: { ms: 1000, tape } });
    m.sync(0);
    m.sync(100);
    m.cue({ patch: climb(10_000), subjects: [part] });
    m.sync(150);
    m.sync(200);
    m.cue({ patch: climb(1000), subjects: [part] });
    m.sync(1150);
    m.seek(150);
    m.sync(1160);
    expect(m.tape?.undoDepth()).toBe(0);
    m.sync(1260);
    expect(m.tape?.undoDepth()).toBe(1);
    expect(m.probe(part).x).toBeCloseTo(0.16 + 0.6, 6);
  });
});
