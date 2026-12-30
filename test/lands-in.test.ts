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

describe('a staggered subject met and not read since', () => {
  const b = { id: 'b' };
  const late = (s: Part) => (s === b ? 200 : 0);

  for (const lanes of [false, true])
    it(`counts by the stretch its first read starts, lanes ${lanes ? 'on' : 'off'}`, () => {
      const m = mix<Part, Pose>(K, { lanes });
      m.sync(0);
      const h = m.cue({
        patch: tween<Part, Pose>('x', { from: 100, to: 400, ms: 300 }),
        stagger: late,
      });
      m.probe(a);
      m.probe(b);
      const seen: string[] = [];
      for (let t = 200; t <= 600; t += 100) {
        m.sync(t);
        m.probe(a);
        seen.push(`${h.landed} ${h.landsIn}`);
      }
      expect(seen).toEqual(['false 300', 'false 200', 'false 100', 'true 0', 'true 0']);
      expect(m.inert).toBe(true);
      expect(m.probe(b).x).toBe(400);
    });

  for (const lanes of [false, true])
    it(`lands under a weight signal once turned forward from running back, lanes ${lanes ? 'on' : 'off'}`, () => {
      const m = mix<Part, Pose>(K, { lanes });
      m.sync(0);
      const h = m.cue({
        patch: spring<Part, Pose>('x', { from: 100, to: 400 }),
        weight: () => 1,
        stagger: late,
        rate: -1,
        seek: 100,
      });
      m.probe(a);
      m.probe(b);
      for (const t of [16, 32]) {
        m.sync(t);
        m.probe(a);
      }
      h.rate = 1;
      for (let t = 48; t < 6000; t += 16) {
        m.sync(t);
        m.probe(a);
      }
      expect(h.landed).toBe(true);
      expect(m.probe(b).x).toBe(400);
      expect(h.landed).toBe(true);
    });
});

describe.each([false, true])('mixed landing estimates, lanes %s', (lanes) => {
  const b = { id: 'b' };

  it('gives a pending change priority over an unread stagger', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({
      patch: tween<Part, Pose>('x', { from: 100, to: 400, ms: 300 }),
      stagger: (s) => (s === b ? 200 : 0),
    });
    m.probe(a);
    m.probe(b);
    m.sync(200);
    m.probe(a);
    expect(h.landsIn).toBe(300);
    h.to(a, 500);
    expect(h.landsIn).toBe(0);
  });

  it('counts a moving subject beside an unread stagger that has landed', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({
      patch: tween<Part, Pose>('x', { from: 100, to: 400, ms: 300 }),
      stagger: (s) => (s === b ? 200 : 100),
    });
    m.probe(a);
    m.probe(b);
    m.sync(450);
    m.probe(b);
    expect(h.landsIn).toBe(50);
  });
});

it('keeps sampling a spring that only briefly lands', () => {
  const m = mix<Part, Pose>(K);
  const h = m.cue({
    patch: spring<Part, Pose>('x', { from: 0, to: 1, stiffness: 100, damping: 5, settle: 1 }),
  });
  m.sync(0);
  expect(m.probe(a).x).toBe(1);
  expect(h.landed).toBe(true);
  expect(m.inert).toBe(false);
  m.sync(50);
  expect(m.probe(a).x).toBeLessThan(1);
  expect(h.landed).toBe(false);
  m.sync(5000);
  expect(m.probe(a).x).toBe(1);
  expect(m.inert).toBe(true);
});

it('keeps a low-frequency spring awake when it crosses its target within tolerance', () => {
  const m = mix<Part, Pose>(K);
  const h = m.cue({
    patch: spring<Part, Pose>('x', {
      from: 0,
      to: 0,
      velocity: 0.8,
      stiffness: 0.25,
      damping: 0.1,
      settle: 1,
    }),
  });
  m.sync(0);
  expect(m.probe(a).x).toBe(0);
  expect(h.landed).toBe(true);
  expect(m.inert).toBe(false);
  m.sync(2500);
  expect(m.probe(a).x).toBeGreaterThan(1);
  m.sync(100_000);
  expect(m.probe(a).x).toBe(0);
  expect(m.inert).toBe(true);
});

it('lands a linear tween on its final hold within the pass', () => {
  const cases: [import('../src/types.js').LinearPoint[], number][] = [
    [[0, [1, 0.5, 1.05], [0.8, 1.2]], 500],
    [[0, [1, 1.2], [1, 1.4]], 1000],
    [[0, [0.5, 0.5], [1, 0.5, 0.8]], 500],
    [[0, [1, 0.5], [1, 0.8], [0.5, 1], [0.5, 1.2]], 1000],
    [[0, [1, 0.5, 1], [0.5, 1]], 500],
    [[0, [1, 0.8]], 1000],
  ];
  for (const [linear, end] of cases) {
    const m = mix<Part, Pose>(K);
    const h = m.cue({
      patch: tween<Part, Pose>('x', { from: 0, to: 100, ms: 1000, ease: { linear } }),
      start: 0,
    });
    m.sync(end - 1);
    m.probe(a);
    expect(h.landsIn).toBeCloseTo(1);
    m.sync(end);
    expect(m.probe(a).x).toBe(100);
    expect(h.landed).toBe(true);
    expect(h.landsIn).toBe(0);
  }
});
