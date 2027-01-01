import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { elapsedThen } from '../../../src/engine/history/history.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { elapsedAt } from '../../../src/engine/time/origin.js';
import type { Handle } from '../../../src/types.js';
import { tween } from '../../../src/values/motion/motion.js';
import { a, clock, K, type Part, type Pose, x } from '../../owner-fixtures.js';

const make = (ms = 100) => mix<Part, Pose>(K, { history: { ms, tape } });

/** The horizon a voice's motion is let go behind, with the least any read of history gives it. */
function reach(m: ReturnType<typeof make>, h: Handle<Part>, now: number, ms = 100) {
  const raw = m as unknown as Mixer<Part, Pose>;
  const voice = raw.cued.find((v) => v.id === h.id) as Mixer<Part, Pose>['cued'][number];
  let least = Number.POSITIVE_INFINITY;
  for (let t = now - ms; t <= now; t += 0.25) {
    const e = elapsedAt(voice, t);
    if (Number.isFinite(e)) least = Math.min(least, e);
  }
  return { horizon: raw.horizonFor(voice, 0, now), least };
}

it('covers an older clock of a child that an owner dips back onto between two syncs', () => {
  const m = make();
  m.sync(0);
  const outer = m.owns({});
  const o = m.owns({ owner: outer });
  const h = m.cue({ patch: clock, owner: o, loop: true, rate: 10 });
  x(m, 100);
  h.rate = 1;
  x(m, 110);
  outer.ramp(-3, 20);
  x(m, 125);
  outer.ramp(3, 20);
  for (const now of [160, 200, 220]) {
    x(m, now);
    const { horizon, least } = reach(m, h, now);
    expect(horizon).toBeLessThanOrEqual(least);
    expect(horizon).toBeGreaterThan(least - 5);
  }
});

it('stays at the position an arc holds a child at while the arc’s clock runs on', () => {
  const m = make(50);
  m.sync(0);
  m.arc({ enter: { patch: clock, duration: 100 }, hold: 1000 });
  const enter = (m as unknown as Mixer<Part, Pose>).cued.find((v) => v.owner !== null);
  let held = 0;
  for (const now of [80, 120, 150, 200, 260]) {
    x(m, now);
    const { horizon, least } = reach(m, enter as unknown as Handle<Part>, now, 50);
    expect(horizon).toBeLessThanOrEqual(least);
    expect(horizon).toBeGreaterThan(least - 1);
    held = least;
  }
  expect(held).toBe(100);
});

it('retains the held clock when an arc opens its enter during a fade', () => {
  const m = make(50);
  m.sync(0);
  const arc = m.arc({ enter: { patch: clock, duration: 100 }, hold: 1000 });
  const raw = m as unknown as Mixer<Part, Pose>;
  const enter = raw.cued.find((v) => v.owner !== null);
  if (enter === undefined) throw new Error('missing enter');
  x(m, 150);
  x(m, 200);
  expect(raw.horizonFor(enter, 0, 200)).toBe(100);
  arc.fade({ at: 50, over: 1000 });
  expect(elapsedThen(raw, enter, 175)).toBe(100);
  expect(raw.horizonFor(enter, 0, 200)).toBe(100);
  x(m, 275);
  expect(raw.horizonFor(enter, 0, 275)).toBeGreaterThan(100);
});

it('projects the held motion pose after a live read commits an edit beyond the hold', () => {
  const m = make(50);
  m.sync(0);
  const motion = tween<Part, Pose>('x', { from: 0, to: 100, ms: 1000 });
  const arc = m.arc({ enter: { patch: motion, duration: 100 }, hold: 1000 });
  x(m, 100);
  motion.set(a, 50, 125);
  const held = x(m, 150);
  x(m, 200);
  arc.fade({ at: 50, over: 1000 });
  expect(m.probe(a).x).not.toBeCloseTo(held);
  expect(m.project(175).probe(a).x).toBeCloseTo(held);
});
