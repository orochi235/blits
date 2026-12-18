import { expect, test } from 'vitest';
import { Ambient, Loans } from '../src/nest.js';

test('a nested call is lent buffers of its own, and the next call the first ones again', () => {
  const loans = new Loans((n) => new Float64Array(n));
  const outer = loans.take(3);
  outer.fill(1);
  const inner = loans.take(3);
  inner.fill(2);
  expect([...outer]).toEqual([1, 1, 1]);
  loans.give();
  expect(loans.take(3)).toBe(inner);
  loans.give();
  loans.give();
  expect(loans.take(2)).toBe(outer);
});

test('a set too short for a call is made again, and one that fails to be made lends nothing', () => {
  let fails = false;
  const loans = new Loans((n) => {
    if (fails) throw new Error('no room');
    return new Float64Array(n);
  });
  const short = loans.take(2);
  loans.give();
  const long = loans.take(5);
  expect(long).toHaveLength(5);
  expect(long).not.toBe(short);
  loans.give();
  fails = true;
  expect(() => loans.take(9)).toThrow('no room');
  expect(loans.take(5)).toBe(long);
});

test('an ambient value is put back as each call ends, thrown out of or not', () => {
  const ambient = new Ambient('none');
  ambient.within('outer', () => {
    expect(() =>
      ambient.within('inner', () => {
        expect(ambient.now).toBe('inner');
        throw new Error('stop');
      }),
    ).toThrow('stop');
    expect(ambient.now).toBe('outer');
  });
  expect(ambient.now).toBe('none');
  expect(ambient.within('outer', () => 4)).toBe(4);
});
