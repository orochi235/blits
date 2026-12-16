import { describe, expect, it } from 'vitest';
import { kit, mix, patch, sum, tween } from '../src/index.js';

// What a voice does once its clock turns back after it landed, or is sought while it runs back.

interface C {
  i: number;
}
interface P {
  x: number;
}
const K = () => kit<P>({ x: sum() });

describe('a mix whose landed motion runs back', () => {
  for (const lanes of [true, false]) {
    for (const how of ['rate', 'ramp', 'owner'] as const)
      it(`is not inert while it plays back by its ${how}, lanes ${lanes}`, () => {
        const m = mix<C, P>(K(), { lanes });
        const c = { i: 0 };
        m.sync(0);
        const owner = how === 'owner' ? m.owns({}) : undefined;
        const v = m.cue({ patch: tween<C, P>('x', { from: 100, to: 400, ms: 100 }), owner });
        for (const t of [0, 200, 216]) {
          m.sync(t);
          m.probe(c);
        }
        expect(m.inert).toBe(true);
        if (how === 'ramp') v.ramp(-1, 20);
        else (owner ?? v).rate = -1;
        m.sync(232);
        m.probe(c);
        expect(m.inert).toBe(false);
        m.sync(390);
        expect(m.probe(c).x).toBeLessThan(400);
      });

    it(`is inert where a landed motion's clock stands still, lanes ${lanes}`, () => {
      const m = mix<C, P>(K(), { lanes });
      const c = { i: 0 };
      m.sync(0);
      const v = m.cue({ patch: tween<C, P>('x', { from: 100, to: 400, ms: 100 }) });
      for (const t of [0, 200]) {
        m.sync(t);
        m.probe(c);
      }
      v.rate = 0;
      m.sync(216);
      m.probe(c);
      expect(m.inert).toBe(true);
    });
  }
});

describe('a stateful patch sought while its clock runs back', () => {
  for (const lanes of [true, false])
    for (const stepMs of [undefined, 10])
      it(`steps by finite times, lanes ${lanes}, stepMs ${stepMs}`, () => {
        const m = mix<C, P>(K(), { lanes });
        const c = { i: 0 };
        const steps: number[] = [];
        const dts: number[] = [];
        m.sync(0);
        const v = m.cue({
          rate: -1,
          seek: 250,
          ...(stepMs !== undefined && { stepMs }),
          patch: patch<C, P, { n: number }>(
            300,
            (_u, _s, { state, dt }) => {
              dts.push(dt);
              return { x: state.n };
            },
            {
              writes: ['x'],
              state: () => ({ n: 0 }),
              step: (state, dt) => {
                steps.push(dt);
                state.n += dt;
              },
            },
          ),
        });
        m.sync(10);
        m.probe(c);
        v.ramp(1, 130);
        m.sync(26);
        v.seek(50);
        for (const t of [36, 60, 200, 260]) {
          m.sync(t);
          m.probe(c);
        }
        expect([...steps, ...dts].every((d) => Number.isFinite(d) && d >= 0)).toBe(true);
        expect(m.probe(c).x).toBeGreaterThan(0);
        expect(m.probe(c).x).toBeLessThanOrEqual(260);
      });
});
