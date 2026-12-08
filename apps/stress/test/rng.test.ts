import { rng } from '@stress/rng';
import { expect, test } from 'vitest';

test('picking from an empty array throws without advancing the seed', () => {
  const source = rng(7);
  expect(() => source.pick<string>([])).toThrow(RangeError);
  expect(source.next()).toBe(rng(7).next());
  expect(source.pick([0])).toBe(0);
});
