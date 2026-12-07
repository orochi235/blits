import { parse } from '@stress/flags';
import { expect, test } from 'vitest';

test('reports a flag named for an object property as unknown', () => {
  for (const flag of ['--toString', '--__proto__', '--constructor', '--hasOwnProperty']) {
    expect(parse([flag, 'x'])).toBe(`unknown flag ${flag}`);
  }
});
