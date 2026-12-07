import type { Handle } from '@msb235/blits';

/** Stands in for another voice's handle inside a solo mix, so an event aimed at it does nothing. */
export const inert: Handle = {
  id: -1,
  state: 'done',
  weight: 0,
  rate: 1,
  elapsed: Number.NaN,
  seek: () => 'exact',
  fade() {},
  ramp() {},
  rise() {},
  to() {},
  push() {},
  set() {},
  read: () => undefined,
  landed: false,
  landsIn: Number.POSITIVE_INFINITY,
  weightOf: () => 0,
  done: Promise.resolve(),
  played: Promise.resolve(false),
  owner: undefined,
};
