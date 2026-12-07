import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { keys } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Part {
  id: string;
}
const part: Part = { id: 'a' };
const KIT = kit<Pose>({ x: sum() });
const hold = () =>
  keys<Part, Pose>(100, [
    { at: 0, delta: { x: 10 } },
    { at: 1, delta: { x: 10 } },
  ]);

/** An idle mix synced at 100 and read inert. */
function asleep() {
  const m = mix<Part, Pose>(KIT);
  m.sync(100);
  expect(m.inert).toBe(true);
  return m;
}

describe('a rate set while the mix sleeps', () => {
  it('lands at the next sync, even one at the same host time', () => {
    const m = asleep();
    m.rate = 0;
    m.sync(100);
    m.sync(116);
    expect(m.now).toBe(100);
  });

  it('wakes no listener from inside the sync that makes it', () => {
    const m = asleep();
    m.rate = 0;
    let inSync = false;
    let woke = 0;
    m.onWake(() => {
      if (inSync) woke++;
    });
    inSync = true;
    m.sync(116);
    inSync = false;
    expect(woke).toBe(0);
    expect(m.rate).toBe(0);
  });

  it('gives way to a rate a booker sets in that sync', () => {
    const m = mix<Part, Pose>(KIT);
    m.cue({ patch: hold(), subjects: [part] });
    m.sync(0);
    m.sync(500);
    let host = 500;
    m.announce('go', { at: 520 });
    m.sync(510);
    expect(m.inert).toBe(true);
    m.rate = 2;
    m.book({
      clock: () => host,
      ahead: 100,
      late: 40,
      take: () => {
        m.rate = 0.5;
        return undefined;
      },
    });
    host = 516;
    m.sync(516);
    expect(m.rate).toBe(0.5);
  });
});
