import { createHistory } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { kit, mix, patch, sum } from '../src/index.js';

it('a rate written in a sleep that a seek back ends plays again from where it was written', () => {
  const played = (sleeps: boolean): number[] => {
    const m = mix<object, { y: number }>(kit<{ y: number }>({ y: sum() }), {
      history: { ms: 2000, tape: createHistory },
    });
    const subject = {};
    m.sync(0);
    const voice = m.cue({
      patch: patch(1000, (u) => ({ y: u * 1000 }), { writes: ['y'] }),
      loop: true,
    });
    for (let i = 1; i <= 10; i++) m.sync(i * 10);
    m.rate = 0;
    m.sync(110);
    // A host that reads this as true may stop its frame loop.
    if (sleeps) expect(m.inert).toBe(true);
    voice.rate = 0.5;
    m.seek(70);
    const ys: number[] = [];
    for (let t = 120; t <= 180; t += 10) {
      if (t === 170) m.rate = 1;
      m.sync(t);
      ys.push(m.probe(subject).y);
    }
    return ys;
  };
  expect(played(true)).toEqual(played(false));
});

for (const owned of [false, true])
  for (const state of ['keep', undefined] as const)
    it(`a projection into a sleep leaves the live clock as the wake counted it: ${owned ? 'owned' : 'alone'}, ${state ?? 'rebuilt'}`, () => {
      const run = (projects: boolean) => {
        const m = mix<{ d: number }, { x: number }>(
          { x: sum() },
          { stepMs: 5, history: { ms: 1e5, tape: createHistory } },
        );
        m.sync(0);
        const owner = owned ? m.owns({}) : undefined;
        const h = m.cue({
          ...(owner && { owner }),
          patch: patch<{ d: number }, { x: number }, { n: number }>(
            60,
            (_u, _s, st) => ({ x: st.state.n }),
            {
              writes: ['x'],
              state: () => ({ n: 0 }),
              step: (s, dt) => {
                s.n += dt;
              },
            },
          ),
          freeze: 'after',
          stagger: (s) => s.d,
          subjects: undefined,
        });
        const s = { d: 0 };
        for (let t = 0; t <= 120; t += 10) {
          m.sync(t);
          m.probe(s);
        }
        expect(m.inert).toBe(true);
        h.seek(10, state && { state });
        h.rate = 0.1;
        for (const t of [500, 510]) {
          m.sync(t);
          m.probe(s);
        }
        if (projects) for (const t of [120, 121, 300, 499]) m.project(t).probe(s);
        m.sync(700);
        return m.probe({ d: 0 }).x;
      };
      expect(run(true)).toBe(run(false));
    });
