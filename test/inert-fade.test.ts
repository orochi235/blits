import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import type { Mixer } from '../src/engine/mix/mixer.js';
import { kit, mix, patch, sum, tween } from '../src/index.js';

// Cases the review of the waiting fade and the run-back fixes found.

interface C {
  i: number;
}
interface P {
  x: number;
}
const K = () => kit<P>({ x: sum() });
const hold = (ms: number) => patch<C, P>(ms, () => ({ x: 1 }), { writes: ['x'] });

for (const lanes of [true, false])
  describe(`lanes ${lanes}`, () => {
    it('a mix is awake until the fade in of a voice that waited is over', () => {
      const m = mix<C, P>(K(), { lanes });
      const c = { i: 0 };
      m.sync(0);
      const owner = m.owns({});
      m.cue({ patch: hold(100), owner, start: 300, freeze: 'both', fade: { in: 200 } });
      const at = (t: number) => {
        m.sync(t);
        return m.probe(c).x;
      };
      at(0);
      expect(at(50)).toBe(0.25);
      owner.seek(1000);
      expect(at(60)).toBeCloseTo(0.3, 9);
      expect(m.inert).toBe(false);
      expect(at(250)).toBe(1);
      expect(m.inert).toBe(true);
    });

    it('a mix rests under a ramp whose owner stands still', () => {
      const m = mix<C, P>(K(), { lanes });
      const c = { i: 0 };
      m.sync(0);
      const owner = m.owns({});
      const v = m.cue({ patch: tween<C, P>('x', { from: 0, to: 1, ms: 100 }), owner });
      for (const t of [0, 200]) {
        m.sync(t);
        m.probe(c);
      }
      v.ramp(-1, 200);
      owner.rate = 0;
      m.sync(216);
      m.probe(c);
      expect(m.inert).toBe(true);
    });

    it('a stateful patch waiting at rate 0 takes no step', () => {
      const m = mix<C, P>(K(), { lanes });
      const c = { i: 0 };
      const steps: number[] = [];
      m.sync(0);
      const owner = m.owns({});
      const v = m.cue({
        owner,
        start: 300,
        freeze: 'before',
        patch: patch<C, P, { n: number }>(300, (_u, _s, { state }) => ({ x: state.n }), {
          writes: ['x'],
          state: () => ({ n: 0 }),
          step: (state, dt) => {
            steps.push(dt);
            state.n += dt;
          },
        }),
      });
      v.rate = 0;
      owner.rate = 0;
      for (const t of [180, 200, 220]) {
        m.sync(t);
        m.probe(c);
      }
      expect(steps.every((d) => d === 0)).toBe(true);
    });

    it('a child cued past its start reads back as it showed after a later change', () => {
      const m = mix<C, P>(K(), { lanes, history: { ms: 5000, tape } });
      const c = { i: 0 };
      m.sync(0);
      const owner = m.owns({ start: 200, seek: 500 });
      const v = m.cue({
        patch: hold(1000),
        owner,
        start: 100,
        freeze: 'before',
        fade: { in: 200 },
      });
      const was: number[] = [];
      for (const t of [50, 100, 150]) {
        m.sync(t);
        was.push(m.probe(c).x);
        if (t === 100) v.rate = 0.5;
      }
      expect([50, 100, 150].map((t) => m.project(t).probe(c).x)).toEqual(was);
      for (let i = 1; i < was.length; i++)
        expect(was[i] as number).toBeGreaterThanOrEqual(was[i - 1] as number);
    });
  });

it.each([0, 100])('keeps a frozen voice awake through a rise over %s ms', (over) => {
  const m = mix<C, P>(K(), { lanes: false });
  const c = { i: 0 };
  m.sync(0);
  const h = m.cue({ patch: hold(20), freeze: 'after', fade: { in: 100 } });
  m.probe(c);
  m.sync(50);
  m.probe(c);
  h.fade({ over: 100 });
  m.sync(90);
  m.probe(c);
  h.rise({ over });
  m.sync(110);
  expect(m.probe(c).x).toBeLessThan(1);
  expect(m.inert).toBe(false);
  m.sync(250);
  expect(m.probe(c).x).toBe(1);
  expect(m.inert).toBe(true);
});

it('keeps a landed child awake at the zero crossing of its ramp', () => {
  const m = mix<C, P>(K()) as Mixer<C, P>;
  const c = { i: 0 };
  m.sync(0);
  const owner = m.owns({});
  const h = m.cue({ patch: tween<C, P>('x', { from: 0, to: 1, ms: 100 }), owner });
  m.probe(c);
  m.sync(200);
  m.probe(c);
  owner.ramp(0, 400);
  h.ramp(-1, 175);
  m.sync(300);
  m.probe(c);
  expect(h.rate).toBe(0);
  expect(h.landed).toBe(true);
  expect(m.restful()).toBe(false);
});

it('keeps a landed child awake while its owner ramps off zero', () => {
  const m = mix<C, P>(K()) as Mixer<C, P>;
  const c = { i: 0 };
  m.sync(0);
  const owner = m.owns({});
  const h = m.cue({ patch: tween<C, P>('x', { from: 0, to: 1, ms: 100 }), owner });
  m.probe(c);
  m.sync(200);
  m.probe(c);
  owner.rate = 0;
  h.rate = -1;
  h.ramp(0, 600);
  owner.ramp(1, 100);
  m.sync(200);
  m.probe(c);
  expect(h.landed).toBe(true);
  expect(m.restful()).toBe(false);
});

it('keeps a frozen voice awake through a rise with carried gain', () => {
  const m = mix<C, P>(K(), { lanes: false });
  const c = { i: 0 };
  m.sync(0);
  const h = m.cue({ patch: hold(20), freeze: 'after' });
  m.probe(c);
  m.sync(50);
  h.fade({ over: 100 });
  m.sync(100);
  h.rise({ over: 100 });
  m.sync(110);
  m.probe(c);
  h.fade({ over: 100 });
  h.rise({ over: 100 });
  m.sync(185);
  expect(m.probe(c).x).toBeLessThan(1);
  expect(m.inert).toBe(false);
  m.sync(220);
  expect(m.probe(c).x).toBe(1);
  expect(m.inert).toBe(true);
});

it('rests once a frozen voice reaches its incoming easing’s final plateau', () => {
  const m = mix<C, P>(K());
  m.sync(0);
  m.cue({
    patch: hold(100),
    freeze: 'after',
    fade: { in: 1000, ease: { steps: 2, jump: 'start' } },
  });
  m.sync(499);
  expect(m.probe({ i: 0 }).x).toBe(0.5);
  expect(m.inert).toBe(false);
  m.sync(500);
  expect(m.probe({ i: 0 }).x).toBe(1);
  expect(m.inert).toBe(true);
});
