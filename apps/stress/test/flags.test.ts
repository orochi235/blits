import { MAX_WINDOW, parse } from '@stress/flags';
import { expect, test } from 'vitest';

test('reports a flag named for an object property as unknown', () => {
  for (const flag of ['--toString', '--__proto__', '--constructor', '--hasOwnProperty']) {
    expect(parse([flag, 'x'])).toBe(`unknown flag ${flag}`);
  }
});

test('takes a seed only within the generator’s 32 bits', () => {
  expect(parse(['--seed', '4294967295'])).toEqual({ seed: 4294967295 });
  for (const bad of ['', '   ', '4294967296', '1e21'])
    expect(typeof parse(['--seed', bad])).toBe('string');
});

test('rejects an empty output root', () => {
  expect(parse(['--root', ''])).toBe('--root cannot be ""');
});

test('caps the samples retained for one aggregation window', () => {
  expect(parse(['--window', String(MAX_WINDOW)])).toEqual({ window: MAX_WINDOW });
  for (const size of [0, 1.5, MAX_WINDOW + 1]) {
    expect(parse(['--window', String(size)])).toContain(String(MAX_WINDOW));
  }
});
