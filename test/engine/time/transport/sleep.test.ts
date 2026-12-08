import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { level } from '../../../../src/engine/mix/signals/signals.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Part {
  id: string;
}
const part: Part = { id: 'a' };
const KIT = kit<Pose>({ x: sum() });
const climb = (ms: number) =>
  patch<Part, Pose>(ms, (phase) => ({ x: phase * 10 }), { writes: ['x'] });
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

describe('a rate the clock cannot take, set in a sleep', () => {
  it('throws at once, and the next sync runs', () => {
    const m = asleep();
    expect(() => {
      m.rate = -1;
    }).toThrow(RangeError);
    m.sync(116);
    expect(m.now).toBe(116);
  });
});

describe('a rate on a shared transport one of whose mixes sleeps', () => {
  it('lands at once while another still plays', () => {
    const t = transport();
    const a = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
    const b = mix<Part, Pose>(KIT, { transport: t, name: 'b' });
    b.cue({ patch: climb(1000), subjects: [part], loop: true });
    t.sync(100);
    expect(a.inert).toBe(true);
    t.rate = 0;
    t.sync(116);
    expect(t.now).toBe(100);
  });
});

describe("a shared transport's inert", () => {
  it('puts no mix to sleep when it answers false', () => {
    const t = transport();
    const a = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
    const b = mix<Part, Pose>(KIT, { transport: t, name: 'b' });
    b.cue({ patch: climb(100), subjects: [part], loop: true });
    t.sync(100);
    expect(t.inert).toBe(false);
    a.cue({ patch: climb(1000), subjects: [part], loop: false });
    t.sync(116);
    t.sync(132);
    expect(a.probe(part).x).toBeCloseTo(0.32, 6);
  });
});

describe('a sync repeating the host time after a cue in a sleep', () => {
  it('starts the cue there', () => {
    const m = asleep();
    m.cue({ patch: climb(1000), subjects: [part], loop: false });
    m.sync(100);
    m.sync(116);
    expect(m.probe(part).x).toBeCloseTo(0.16, 6);
  });
});

it('suppresses input wakes during sync and wakes normally on a later change', () => {
  const weight = level<Part>(0.5);
  let changeInReduce = false;
  const m = mix<Part, Pose>(KIT, {
    reduce: () => {
      if (changeInReduce) weight.set(0.75);
      return false;
    },
  });
  m.cue({ patch: hold(), weight, freeze: 'after' });
  m.sync(0);
  m.sync(200);
  m.probe(part);
  expect(m.inert).toBe(true);
  let wakes = 0;
  m.onWake(() => wakes++);
  changeInReduce = true;
  m.sync(216);
  expect(wakes).toBe(0);
  expect(m.probe(part).x).toBe(7.5);

  expect(m.inert).toBe(true);
  weight.set(1);
  expect(wakes).toBe(1);
});

it('wakes only after mute has retired all voices', () => {
  const m = mix<Part, Pose>(KIT);
  m.cue({ patch: hold() });
  m.cue({ patch: hold() });
  m.sync(0);
  expect(m.probe(part).x).toBe(20);
  const poses: number[] = [];
  m.onWake(() => poses.push(m.probe(part).x));
  m.mute({ over: 0 });
  expect(poses).toEqual([0]);
});
