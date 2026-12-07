import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import type { Blend } from '../../../../src/engine/mix/signals/blend.js';
import { level } from '../../../../src/engine/mix/signals/signals.js';
import type { Voice } from '../../../../src/engine/voice/voice.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  crawl: number;
}
const K = kit<Pose>({ crawl: sum() });
interface Part {
  id: string;
}
const holds = (v: number) => patch<Part, Pose>(0, () => ({ crawl: v }), { writes: ['crawl'] });

/** The blend the mix's first voice belongs to. */
const blendIn = (m: unknown): Blend<Part, Pose> =>
  (m as { cued: Voice<Part, Pose>[] }).cued[0]?.blend?.of as Blend<Part, Pose>;

describe('a blend after a drop', () => {
  it('holds the dropped subject no longer', () => {
    const m = mix<Part, Pose>(K, { lanes: false });
    m.sync(0);
    m.blend([holds(0), holds(10)], level<Part>(0.5));
    const a = { id: 'a' };
    m.sync(16);
    expect(m.probe(a).crawl).toBe(5);
    expect(blendIn(m).subject).toBe(a);
    m.drop(a);
    expect(blendIn(m).subject).toBeUndefined();
    expect(m.probe(a).crawl).toBe(5);
  });
});
