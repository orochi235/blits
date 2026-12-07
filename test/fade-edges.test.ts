import { createHistory as tape } from '@weasel-js/history';
import { expect, test } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import type { Mix } from '../src/types.js';
import { keys, patch } from '../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Part {
  id: string;
}
const K = kit<Pose>({ x: sum() });
const a = { id: 'a' };
const ten = patch<Part, Pose>(0, () => ({ x: 10 }), { writes: ['x'] });
const ramp = (ms: number, from: number, to: number) =>
  keys<Part, Pose>(
    ms,
    [
      { at: 0, delta: { x: from } },
      { at: 1, delta: { x: to } },
    ],
    { ease: 'linear' },
  );
const x = (m: Mix<Part, Pose>, t: number) => {
  m.sync(t);
  return m.probe(a).x;
};

for (const lanes of [true, false]) {
  // Handle.rise: "It climbs back from where its fade had got to"; rise.test.ts: "no jump where it turns".
  test(`rise during a fade in has no jump, lanes ${lanes}`, () => {
    const m = mix<Part, Pose>(K, { lanes });
    const h = m.cue({ patch: ten, fade: { in: 100, out: 100 } });
    x(m, 0);
    expect(x(m, 50)).toBeCloseTo(5, 9);
    h.fade();
    const before = x(m, 70); // 0.5 * 0.8 = 4
    h.rise({ over: 100 });
    expect(x(m, 70)).toBeCloseTo(before, 9);
    // The fade in climbs on from 0.5, 20 ms behind: 0.6 at 80, times the rise's 0.9.
    expect(x(m, 80)).toBeCloseTo(5.4, 9);
    expect(x(m, 120)).toBeCloseTo(10, 9);
  });

  // envelope(): "A fade in stops climbing where a fade out begins, or the two ramps multiply into a rise."
  test(`a subject faded out during its fade in never rises, lanes ${lanes}`, () => {
    const m = mix<Part, Pose>(K, { lanes });
    const h = m.cue({ patch: ten, fade: { in: 100 } });
    x(m, 0);
    expect(x(m, 50)).toBeCloseTo(5, 9);
    h.fade({ subject: a, over: 100 });
    expect(x(m, 60)).toBeCloseTo(4.5, 9);
  });

  test(`a subject's fade in stays held past where it would have ended, lanes ${lanes}`, () => {
    const m = mix<Part, Pose>(K, { lanes });
    const h = m.cue({ patch: ten, fade: { in: 100 } });
    x(m, 0);
    x(m, 50);
    h.fade({ subject: a, over: 200 });
    expect(x(m, 120)).toBeCloseTo(10 * 0.5 * 0.65, 9);
  });

  // ownWeight: "Its fade in counts from when it started".
  test(`an owner's fade in under an owner turned back stays done, lanes ${lanes}`, () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const outer = m.owns({ start: 0 });
    const inner = m.owns({ owner: outer, start: 0, fade: { in: 100 } });
    m.cue({ owner: inner, patch: ramp(1000, 0, 1000), start: 0 });
    expect(x(m, 50)).toBeCloseTo(25, 6);
    expect(x(m, 500)).toBeCloseTo(500, 6);
    outer.rate = -1;
    expect(x(m, 600)).toBeCloseTo(400, 6);
  });

  test(`an owner's fade in under a slowed owner counts from where it started, lanes ${lanes}`, () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const outer = m.owns({ start: 0 });
    const inner = m.owns({ owner: outer, start: 0, fade: { in: 100 } });
    m.cue({ owner: inner, patch: ramp(1000, 0, 1000), start: 0 });
    expect(x(m, 50)).toBeCloseTo(25, 6);
    outer.rate = 0.25;
    expect(x(m, 90)).toBeCloseTo(0.9 * 60, 6);
  });

  // VoiceFade.at: "at or behind now, the fade began then and is partway".
  test(`fade at now under an owner turned back begins now, lanes ${lanes}`, () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const o = m.owns({ start: 0 });
    const c = m.cue({ owner: o, patch: ramp(1000, 0, 1000), start: 0 });
    x(m, 500);
    o.rate = -1;
    expect(x(m, 600)).toBeCloseTo(400, 6);
    c.fade({ at: 600, over: 100 });
    expect(x(m, 650)).toBeCloseTo(350 * 0.5, 6);
  });
}

// A ramp takes a finite time of 0 or more, as a rate ramp's `over` does.
test('a fade, a rise, a mute and a cue refuse a fade time that is not finite and 0 or more', () => {
  const m = mix<Part, Pose>(K);
  const h = m.cue({ patch: ten });
  m.sync(0);
  for (const over of [Number.NaN, -1, Number.POSITIVE_INFINITY]) {
    expect(() => h.fade({ over })).toThrow(RangeError);
    expect(() => h.fade({ over, at: 50 })).toThrow(RangeError);
    expect(() => h.fade({ over, subject: a })).toThrow(RangeError);
    expect(() => m.mute({ over })).toThrow(RangeError);
    expect(() => m.cue({ patch: ten, fade: { in: over } })).toThrow(RangeError);
    expect(() => m.cue({ patch: ten, fade: { out: over } })).toThrow(RangeError);
  }
  h.fade({ over: 100 });
  expect(() => h.rise({ over: Number.NaN })).toThrow(RangeError);
  expect(x(m, 50)).toBeCloseTo(5, 9);
});

// Under history an owned child that has run out stays live and quiet; fading it must not bring
// back its last frame, since history must not change what plays.
for (const lanes of [true, false])
  for (const how of ['mute', 'fade'] as const)
    test(`a ${how} leaves a finished owned child quiet under history (lanes ${lanes})`, () => {
      const run = (hist: boolean) => {
        const m = mix<Part, Pose>(K, {
          lanes,
          stepMs: 4,
          ...(hist ? { history: { ms: 1e6, every: 50, tape } } : {}),
        });
        const out: number[] = [];
        let first: ReturnType<typeof m.cue> | undefined;
        for (let t = 0; t <= 224; t += 16) {
          m.sync(t);
          if (t === 0) {
            const o = m.owns({});
            first = m.cue({ patch: ramp(100, 1, 2), owner: o });
            m.cue({ patch: ramp(100, 1, 2), owner: o, start: 300 });
          }
          if (t === 160) {
            if (how === 'mute') m.mute({ over: 100 });
            else first?.fade({ over: 100 });
          }
          out.push(m.probe(a).x);
        }
        return out;
      };
      expect(run(true)).toEqual(run(false));
    });

// docs/schema.html, Placement: "A voice whose anchor has no answer yet waits pending." Faded before
// the first sync, before its anchor answers, it has shown nothing, so it leaves.
test('a voice faded before the first sync, its anchor still unanswered, leaves', () => {
  const m = mix<Part, Pose>(K);
  const h = m.cue({ patch: ten, subjects: [a], anchor: { start: { with: 'reply' } } });
  h.fade({ over: 100 });
  m.sync(0);
  m.announce('reply');
  m.sync(50);
  expect([h.state, m.probe(a).x]).toEqual(['done', 0]);
});

// The same for one subject: faded out before its voice's anchor answers, it never shows.
test('a subject faded before the first sync, its voice’s anchor still unanswered, never shows', () => {
  const b = { id: 'b' };
  const m = mix<Part, Pose>(K);
  const h = m.cue({ patch: ten, subjects: [a, b], anchor: { start: { with: 'reply' } } });
  h.fade({ subject: a, over: 100 });
  m.sync(0);
  m.announce('reply');
  m.sync(50);
  m.sync(300);
  expect([m.probe(a).x, m.probe(b).x]).toEqual([0, 10]);
});
