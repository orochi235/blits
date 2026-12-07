import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { reading } from '../../../../src/engine/mix/signals/reading.js';
import type { Projection } from '../../../../src/types.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const a = { id: 'a' };

describe('a projection probed inside another projection’s read', () => {
  it('hands the outer read its own context back', () => {
    const inner = mix<{ id: string }, Pose>(K, { name: 'inner' });
    inner.sync(0);
    inner.cue({ patch: patch(0, () => ({ x: 1 }), { writes: ['x'] }) });
    const innerAhead = inner.project(500);

    const outer = mix<{ id: string }, Pose>(K, { name: 'outer' });
    outer.sync(0);
    const seen: boolean[] = [];
    let nested: Projection<{ id: string }, Pose> | null = null;
    outer.cue({
      patch: patch(
        0,
        () => {
          nested?.probe(a);
          seen.push(reading.live);
          return { x: 1 };
        },
        { writes: ['x'] },
      ),
    });
    nested = innerAhead;
    outer.project(500).probe(a);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((live) => !live)).toBe(true);
    expect(reading.live).toBe(true);
  });
});
