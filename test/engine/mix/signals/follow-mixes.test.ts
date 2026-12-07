import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { slew } from '../../../../src/engine/mix/signals/follow.js';
import { level } from '../../../../src/engine/mix/signals/signals.js';
import type { Signal } from '../../../../src/types.js';
import { keys } from '../../../../src/values/motion/patch.js';

interface Pose {
  crawl: number;
}
const K = kit<Pose>({ crawl: sum() });
interface Part {
  id: string;
}
const part: Part = { id: 'a' };

/** A mix playing crawl 10, frozen after 100 ms, at the weight given. */
function rig(name: string, weight: Signal<Part>) {
  const m = mix<Part, Pose>(K, { name });
  m.sync(0);
  m.cue({
    patch: keys<Part, Pose>(100, [
      { at: 0, delta: { crawl: 10 } },
      { at: 1, delta: { crawl: 10 } },
    ]),
    weight,
    freeze: 'after',
  });
  const frame = (t: number) => {
    m.sync(t);
    return m.probe(part).crawl;
  };
  return { m, frame };
}

describe('one follower weighting two mixes on their own clocks', () => {
  it('counts one mix’s wake from that mix alone', () => {
    const k = level<Part>(0);
    const w = slew<Part>(k, { riseMs: 1000 });
    const a = rig('a', w);
    const b = rig('b', w);
    a.frame(200);
    expect(a.m.inert).toBe(true);
    for (let t = 0; t <= 284; t += 16) b.frame(t);
    k.set(1);
    a.frame(60_000);
    const first = b.frame(300);
    expect(first).toBeGreaterThan(0);
    expect(b.frame(316)).toBeGreaterThan(first);
  });

  it('keeps one mix from sleeping on another’s landed read', () => {
    const k = level<Part>(0);
    const w = slew<Part>(k, { riseMs: 1000 });
    const a = rig('a', w);
    a.frame(0);
    k.set(1);
    expect(a.frame(100)).toBeGreaterThan(0);
    const b = rig('b', w);
    b.frame(200);
    expect(b.frame(216)).toBeCloseTo(10, 9);
    a.m.sync(216);
    expect(a.m.inert).toBe(false);
  });
});
