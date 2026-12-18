import { createHistory } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { kit, mix, patch, sum } from '../src/index.js';

it('a call made after a rate that followed a seek back is made again where it was made', () => {
  const m = mix<object, { y: number }>(kit<{ y: number }>({ y: sum() }), {
    history: { ms: 5000, tape: createHistory },
  });
  const subject = {};
  m.sync(0);
  const voice = m.cue({
    patch: patch(1000, (u) => ({ y: u * 1000 }), { writes: ['y'] }),
    loop: true,
  });
  m.sync(120);
  m.rate = 1;
  m.seek(0);
  // Playback control, so the tape does not hold it.
  m.rate = 0.4;
  voice.seek(250);
  m.sync(136);
  const now = m.now;
  expect(now).toBeCloseTo(6.4);
  voice.seek(304);
  m.seek(0);
  m.seek(now);
  expect(m.probe(subject).y).toBeCloseTo(304);
});
