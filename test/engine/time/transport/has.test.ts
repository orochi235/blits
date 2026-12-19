import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import { patch } from '../../../../src/values/motion/patch.js';

const make = (show: ReturnType<typeof transport>, x: number) => {
  const m = mix<string, { x: number }>(kit({ x: sum() }), { transport: show });
  m.cue({ patch: patch<string, { x: number }>(100, () => ({ x }), { writes: ['x'] }), loop: true });
  return m;
};

it('answers for the frame a seek stands at, not just membership', () => {
  const show = transport({ history: { ms: 1000, tape } });
  show.sync(0);
  const a = make(show, 1);
  show.sync(20);
  const before = show.seq;
  show.sync(40);
  show.drop(a);
  const b = make(show, 2);
  show.sync(60);
  expect([show.has(a), show.has(b)]).toEqual([false, true]);
  show.seek({ frame: before });
  expect([show.has(a), show.has(b)]).toEqual([true, false]);
  show.seek(60);
  expect([show.has(a), show.has(b)]).toEqual([false, true]);
});

it('answers false for a mix that joined on a branch a later call replaced', () => {
  const show = transport({ history: { ms: 1000, tape } });
  show.sync(0);
  const a = make(show, 1);
  show.sync(20);
  const before = show.seq;
  show.sync(40);
  show.drop(a);
  const b = make(show, 2);
  show.sync(60);
  show.seek({ frame: before });
  show.drop(a);
  const c = make(show, 3);
  show.sync(80);
  expect([show.has(a), show.has(b), show.has(c)]).toEqual([false, false, true]);
  // Its branch is gone, so it is off the transport, not just answered for.
  expect(() => b.mute()).toThrow('was dropped from its transport');
});

it('keeps answering true once the join is older than history keeps', () => {
  const show = transport({ history: { ms: 100, tape } });
  show.sync(0);
  const a = make(show, 1);
  show.drop(make(show, 0));
  for (let t = 20; t <= 600; t += 20) {
    show.sync(t);
    if (t % 100 === 0) show.rate = show.rate === 1 ? 0.5 : 1;
  }
  expect(show.has(a)).toBe(true);
});

it('is plain membership without history', () => {
  const show = transport();
  show.sync(0);
  const a = make(show, 1);
  expect(show.has(a)).toBe(true);
  show.drop(a);
  expect(show.has(a)).toBe(false);
});
