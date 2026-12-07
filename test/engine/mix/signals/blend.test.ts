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

describe('a blend on lanes', () => {
  it('reads its signal once a frame for a subject, NaN reads included', () => {
    const calls = (v: number) => {
      let n = 0;
      const m = mix<Part, Pose>(K, { name: 'calls' });
      m.sync(0);
      m.blend([holds(0), holds(10)], () => {
        n++;
        return v;
      });
      const a = { id: 'a' };
      for (let t = 16; t <= 64; t += 16) {
        m.sync(t);
        m.probe(a);
      }
      return n;
    };
    expect(calls(Number.NaN)).toBe(calls(0.5));
  });
});

describe('a blend whose level is set between two probes of one frame', () => {
  for (const lanes of [true, false])
    it(`reads the level afresh, as a voice weighted by it alone does (lanes ${lanes})`, () => {
      const m = mix<Part, Pose>(K, { name: 'set', lanes });
      const k = level<Part>(0);
      m.sync(0);
      m.blend([holds(0), holds(10)], k);
      const a = { id: 'a' };
      m.sync(16);
      expect(m.probe(a).crawl).toBe(0);
      m.sync(32);
      expect(m.probe(a).crawl).toBe(0);
      k.set(1);
      expect(m.probe(a).crawl).toBe(10);
    });
});
