import { transport } from '@msb235/blits';
import { expect, it } from 'vitest';
import { shareLogoClock, watchLogoClock } from './hues';

it('disconnects only the Home player currently sharing a transport with the logo', () => {
  const first = transport();
  const second = transport();
  const clocks: (typeof first | undefined)[] = [];
  const unwatch = watchLogoClock((clock) => clocks.push(clock?.transport));
  const closeOld = shareLogoClock(first, () => 100);
  const closeCurrent = shareLogoClock(second, () => 200);
  closeOld();
  closeCurrent();
  unwatch();
  expect(clocks).toEqual([undefined, first, second, undefined]);
});
