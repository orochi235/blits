import { describe, expect, it } from 'vitest';
import { mix } from '../src/engine/mix/mixer.js';
import { glide, spring, tween } from '../src/values/motion/motion.js';
import { a, K, type Part, type Pose, runLanding as run } from './landing.js';

describe("a handle's landsIn", () => {
  it('is exact for a coast that lands on its speed', () => {
    const tau = 2;
    const { asked } = run(
      glide<Part, Pose>('x', {
        from: 0,
        velocity: 100,
        ms: tau * 1000,
        settle: 1,
        settleOn: 'speed',
      }),
      16,
    );
    expect((asked[0] as { landsIn: number }).landsIn).toBeCloseTo(tau * 1000 * Math.log(100), 3);
  });

  it("is a tween's time left, 0 once landed, and Infinity for a spring with no damping", () => {
    const tw = run(tween<Part, Pose>('x', { from: 0, to: 1, ms: 500 }), 100);
    expect(tw.asked.map((q) => q.landsIn)).toEqual([500, 400, 300, 200, 100]);
    expect(tw.h.landsIn).toBe(0);
    const m = mix<Part, Pose>(K);
    const h = m.cue({ patch: spring<Part, Pose>('x', { from: 0, to: 1, damping: 0 }) });
    m.sync(0);
    m.probe(a);
    m.sync(16);
    m.probe(a);
    expect(h.landsIn).toBe(Number.POSITIVE_INFINITY);
    h.fade({ over: 0 });
    m.sync(32);
    m.probe(a);
    expect(h.landsIn).toBe(Number.POSITIVE_INFINITY);
  });

  it('is 0 while a change waits', () => {
    const s = spring<Part, Pose>('x', { from: 0, to: 1 });
    const m = mix<Part, Pose>(K);
    const h = m.cue({ patch: s });
    m.sync(0);
    m.probe(a);
    m.sync(16);
    m.probe(a);
    expect(h.landsIn).toBeGreaterThan(0);
    h.to(a, 5);
    expect(h.landsIn).toBe(0);
  });
});
