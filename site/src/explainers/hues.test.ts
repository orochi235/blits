import { transport } from '@msb235/blits';
import { expect, it } from 'vitest';
import { shareLogoClock, watchLogoClock } from './hues';

it('disconnects only the Home player currently sharing a transport with the logo', () => {
  const first = transport();
  const second = transport();
  const clocks: (typeof first | undefined)[] = [];
  const unwatch = watchLogoClock((clock) => clocks.push(clock?.transport));
  const old = shareLogoClock(first, () => 100);
  const current = shareLogoClock(second, () => 200);
  old.close();
  current.close();
  unwatch();
  expect(clocks).toEqual([undefined, first, second, undefined]);
});

it('takes a clock back where a logo fails to follow it', () => {
  const clocks: unknown[] = [];
  const unwatch = [
    watchLogoClock((clock) => {
      if (clock !== undefined) throw new Error('no logo');
    }),
    watchLogoClock((clock) => clocks.push(clock)),
  ];
  try {
    expect(() => shareLogoClock(transport(), () => 0)).toThrow('no logo');
    watchLogoClock((clock) => clocks.push(clock))();
    expect(clocks.every((clock) => clock === undefined)).toBe(true);
  } finally {
    for (const off of unwatch) off();
  }
});
