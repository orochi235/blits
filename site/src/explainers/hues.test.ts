import { transport } from '@msb235/blits';
import { expect, it } from 'vitest';
import { shareLogoClock, watchLogoClock } from './hues';
import type { Attached } from './kit/scene';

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

it('tells the logo of each move the player makes, playing on or jumping', () => {
  const player: Attached = shareLogoClock(transport(), () => 0);
  let moves = 0;
  const unwatch = watchLogoClock((clock) => clock?.onMove(() => moves++));
  try {
    player.moving?.(true);
    player.moving?.(false);
    expect(moves).toBe(2);
  } finally {
    unwatch();
    player.close();
  }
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
