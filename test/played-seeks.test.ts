import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { type MixOptions, mix, type Patch, sum } from '../src/index.js';

interface Pose {
  x: number;
}
const on = (duration = 1e6): Patch<number, Pose> => ({
  form: 'fn',
  duration,
  writes: ['x'],
  at: () => ({ x: 1 }),
});
const made = (opts: MixOptions) => {
  const m = mix<number, Pose>({ x: sum() }, opts);
  const start = (h: { id: number }) =>
    m.marks(-1e6, 1e6).find((k) => k.voice === h.id && k.mark === 'start')?.timestamp;
  return { m, start };
};
const kinds: [string, MixOptions][] = [
  ['without history', {}],
  ['with history', { history: { ms: 1e6, tape: createHistory } }],
];

describe.each(kinds)('a played start and a seek of its owner, %s', (_, opts) => {
  it('A: follows an end its owner was sought over', () => {
    const { m, start } = made(opts);
    const owner = m.owns({});
    m.cue({ patch: on(), owner });
    m.cue({ patch: on(60), owner, start: 50, name: 'a' });
    for (const t of [0, 60, 105]) m.sync(t);
    owner.seek(200);
    m.sync(120);
    const f = m.cue({ patch: on(), owner, anchor: { start: { after: 'a', by: 300 } } });
    m.sync(120);
    expect(start(f)).toBeCloseTo(315);
  });

  it.each([
    ['mid', {}],
    ['coast', {}],
    ['end', {}],
    ['end', { fade: { out: 10 } }],
    ['out', { anchor: { out: 90 } }],
    ['end', { anchor: { end: 90 }, fade: { out: 10 } }],
  ] as [string, object][])(
    'A: follows %s of one its owner was sought over, given %j',
    (mark, more) => {
      for (const last of [10, 200]) {
        const { m, start } = made(opts);
        const owner = m.owns({ rate: 0.5 });
        m.cue({ patch: on(), owner });
        m.cue({ patch: on(60), owner, start: 50, name: 'a', marks: { mid: 25 }, ...more });
        for (let t = 0; t <= 100; t += 2.5) m.sync(t);
        owner.seek(200);
        m.sync(100 + last);
        const f = m.cue({
          patch: on(),
          owner,
          anchor: { start: { of: 'a', mark, by: 300 } as never },
        });
        m.sync(100 + last);
        const at = {
          mid: 75,
          coast: 110,
          // A fade is timed by the mix, so half as long to an owner at half rate.
          in: 62.5,
          out: 90,
          // Fades are timed by the mix, so half as long to an owner at half rate. The placed one played its own out.
          end: 'anchor' in more ? 205 : 'fade' in more ? 115 : 110,
        }[mark] as number;
        expect(start(f), `${last}`).toBeCloseTo(100 + (at + 300 - 200) / 0.5);
      }
    },
  );

  it('A: follows the end of a group its owner was sought over', () => {
    const { m, start } = made(opts);
    const owner = m.owns({});
    m.cue({ patch: on(), owner });
    const group = m.owns({ owner, start: 50, name: 'a' });
    m.cue({ patch: on(60), owner: group });
    for (const t of [0, 60, 105]) m.sync(t);
    owner.seek(200);
    m.sync(120);
    const f = m.cue({ patch: on(), owner, anchor: { start: { after: 'a', by: 300 } } });
    m.sync(120);
    expect(start(f)).toBeCloseTo(315);
  });

  it('B: plays again after a seek short of it in the frame it played', () => {
    const { m, start } = made(opts);
    const owner = m.owns({});
    const x = m.cue({ patch: on(), owner, start: 100 });
    m.sync(0);
    m.sync(100);
    owner.seek(40);
    m.sync(130);
    expect(start(x)).toBeCloseTo(160);
  });

  it('C1: plays again on a clock that opened back, turned forward and sought short', () => {
    const { m, start } = made(opts);
    const owner = m.owns({ rate: -1, seek: 300 });
    const x = m.cue({ patch: on(), owner, start: 100, freeze: 'both' });
    m.sync(0);
    m.sync(250);
    owner.rate = 1;
    owner.seek(40);
    m.sync(400);
    expect(start(x)).toBeCloseTo(310);
  });

  it('C2: plays again on a clock turned back in the frame it opened', () => {
    const { m, start } = made(opts);
    const owner = m.owns({});
    const x = m.cue({ patch: on(), owner, start: 100, freeze: 'both' });
    m.sync(0);
    m.sync(100);
    owner.rate = -1;
    m.sync(150);
    owner.rate = 1;
    owner.seek(40);
    m.sync(300);
    expect(start(x)).toBeCloseTo(210);
  });

  it('D: is not dated before it played where an owner above is sought', () => {
    const { m, start } = made(opts);
    m.sync(0);
    const top = m.owns({ rate: 2 });
    const owner = m.owns({ owner: top, start: 10, rate: 0.5 });
    const x = m.cue({ patch: on(), owner, start: 45, freeze: 'both' });
    m.sync(31.5);
    owner.rate = 0;
    top.seek(100);
    m.sync(131.5);
    owner.rate = 1;
    m.sync(135);
    m.sync(200);
    expect(start(x)).toBeCloseTo(140.75);
  });
});

it('E: a start on a clock that opened back keeps its date as clocks are trimmed', () => {
  const { m, start } = made({});
  const owner = m.owns({ rate: -1, seek: 1000 });
  const x = m.cue({ patch: on(1e7), owner, start: 100.5, freeze: 'both' });
  m.sync(0);
  let early: number | undefined;
  for (let i = 1; i < 9000; i++) {
    m.sync(i * 10);
    owner.rate = i < 150 ? -1 - 0.1 * Math.sin(i) : 1 + 0.5 * Math.sin(i);
    if (i === 200) early = start(x);
  }
  expect(start(x)).toBeCloseTo(early as number);
});
