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
