import { expect, it } from 'vitest';
import { left } from '../../../../src/values/motion/easing/tweened.js';

it('retries an easing when its first evaluation at a progress value threw', () => {
  let calls = 0;
  const ease = (u: number) => {
    if (++calls === 2) throw new Error('transient');
    return u;
  };
  expect(left(ease, 0.25)).toBe(0.75);
  expect(() => left(ease, 0.5)).toThrow('transient');
  expect(left(ease, 0.5)).toBe(0.5);
  expect(left(ease, 0.5)).toBe(0.5);
  expect(calls).toBe(3);
});
