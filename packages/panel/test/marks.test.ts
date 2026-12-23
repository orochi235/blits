import { kit, mix, sum, watched } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { marksOf } from '../src/marks.js';

function clock() {
  const m = mix(kit({ x: sum() }), { name: 'test-marks', history: { ms: 20_000, tape } });
  const e = watched()
    .entries()
    .find((entry) => entry.mix === m);
  if (e === undefined) throw new Error('mix was not registered');
  return { m, e };
}

it('keeps history on the plot in order with upcoming reverse marks', () => {
  const { m, e } = clock();
  try {
    m.sync(0);
    m.announce('before', { at: 500 });
    m.announce('recent', { at: 900 });
    m.sync(1000);
    m.rate = -1;
    m.announce('near', { at: 1010 });
    m.announce('far', { at: 1020 });
    expect(marksOf(e, 1000).map(({ name, at }) => [name, at])).toEqual([
      ['before', 500],
      ['recent', 900],
      ['far', 980],
      ['near', 990],
    ]);
  } finally {
    m.close();
  }
});

it('shows late host marks reached by a slow ramp to a pause', () => {
  const { m, e } = clock();
  try {
    m.rate = 0.1;
    m.sync(0);
    m.ramp(0, 100_000);
    m.announce('while moving', { at: 40_000 });
    m.announce('at the stop', { at: 100_000 });
    m.announce('after stopping', { at: 110_000 });
    const marks = marksOf(e, 1000);
    expect(marks.map(({ name }) => name)).toEqual(['while moving', 'at the stop']);
    expect(marks[0]?.at).toBeCloseTo(3200, 8);
  } finally {
    m.close();
  }
});

it('shows the marks a turned clock passes both ways, and every one it already played', () => {
  const { m, e } = clock();
  try {
    m.sync(0);
    m.ramp(-1, 1000);
    m.announce('back', { at: 750 });
    expect(marksOf(e, 1000).map(({ name, at }) => [name, at])).toEqual([['back', 187.5]]);
  } finally {
    m.close();
  }
});

it('lists the marks of a copy of blits that does not place them itself', () => {
  const { m, e } = clock();
  const old = Object.create(e, { marks: { value: undefined } }) as typeof e;
  try {
    m.sync(0);
    m.rate = 2;
    m.announce('played', { at: 40 });
    m.sync(100);
    m.announce('ahead', { at: 150 });
    const names = () => marksOf(old, 1000).map(({ name, at }) => [name, at]);
    expect(names()).toEqual([
      ['played', 80],
      ['ahead', 300],
    ]);
    m.rate = 0;
    expect(names()).toEqual([['played', 80]]);
  } finally {
    m.close();
  }
});
