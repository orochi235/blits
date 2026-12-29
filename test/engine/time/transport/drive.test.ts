import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { type Transport, transport } from '../../../../src/engine/time/transport/transport.js';

import { keys, patch } from '../../../../src/values/motion/patch.js';
import { memoryStore } from '../../../store.js';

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

const taped = () => mix<Part, Pose>(KIT, { history: { ms: 100_000, tape } });

describe('a sync under a drive', () => {
  it('counts the time it moves the clock on toward played', () => {
    const m = taped();
    m.sync(0);
    m.sync(100);
    m.cue({ patch: climb(100), subjects: [part] });
    m.sync(200);
    m.seek(50);
    m.rate = 1;
    const was = m.played;
    m.sync(216);
    expect(m.played - was).toBe(16);
  });
});

describe('a drive running back', () => {
  it('stops at the earliest time history reaches when it lands exactly there', () => {
    const m = taped();
    m.sync(0);
    m.sync(100);
    m.rate = -1;
    m.sync(200);
    expect(m.now).toBe(0);
    expect(m.rate).toBe(0);
  });
});

describe('when, under a drive running back', () => {
  it('uses retained host times and answers Infinity before history', () => {
    const m = taped();
    m.sync(0);
    m.sync(100);
    m.rate = -1;
    expect(m.when(-50)).toBe(Number.POSITIVE_INFINITY);
    expect(m.when(50)).toBe(50);
    expect(m.time(50)).toBe(50);
    expect(m.time(150)).toBe(50);
  });
});

it('stops on a reverse floor crossing even if a forward turn falls in the same host frame', () => {
  for (const step of [20, 100]) {
    const m = taped();
    m.sync(0);
    m.sync(10);
    m.rate = -1;
    m.ramp(1, 100);
    expect(m.time(10 + step)).toBe(0);
    m.sync(10 + step);
    expect(m.now).toBe(0);
    expect(m.rate).toBe(0);
  }
});

it('cannot predict a later forward arrival past the reverse floor crossing', () => {
  const m = taped();
  m.sync(0);
  m.sync(20);
  m.rate = -1;
  m.ramp(1, 200);
  expect(m.when(30)).toBe(Infinity);
  m.sync(120);
  expect(m.now).toBe(0);
  expect(m.rate).toBe(0);
});

it('runs on from a new seek a drive listener makes', () => {
  const m = taped();
  m.sync(0);
  m.sync(100);
  m.rate = -1;
  const off = m.onSeek(() => {
    off();
    m.seek(80);
  });
  m.sync(150);
  expect(m.now).toBe(80);
  m.sync(160);
  expect(m.now).toBe(70);
});

it('wakes remaining members when another member drops itself during its wake', () => {
  const t = transport({ history: { ms: 1000, tape } });
  const a = mix(KIT, { transport: t });
  const b = mix(KIT, { transport: t });
  t.sync(0);
  t.sync(100);
  let wakes = 0;
  a.onWake(() => t.drop(a));
  b.onWake(() => wakes++);
  t.rate = -1;
  expect(wakes).toBe(1);
});

it('runs backward into the pages prepared below the memory floor', async () => {
  const m = mix<Part, Pose>(KIT, { history: { ms: 100, tape, store: memoryStore() } });
  for (let t = 0; t <= 300; t += 50) m.sync(t);
  expect(m.horizon).toBe(200);
  await m.prepare(100);
  m.rate = -1;
  m.sync(500);
  expect(m.now).toBe(100);
});

it.each(['plain', 'unpaced', 'start', 'in'] as const)(
  'lands a %s start in host time once host time reaches it, held at rate 0',
  (edge) => {
    const m = mix<Part, Pose>(KIT, { history: { ms: 50, tape } });
    m.sync(0);
    if (edge !== 'unpaced') m.rate = 0.5;
    m.sync(20);
    const h = m.cue({
      patch: keys<Part, Pose>(300, [{ at: 0, delta: { x: 1 } }]),
      ...(edge === 'plain' || edge === 'unpaced' ? { start: 1000 } : { anchor: { [edge]: 1000 } }),
    });
    for (let u = 40; u <= 300; u += 20) {
      m.sync(u);
      // A call the drive runs back past keeps it held at the floor rather than ending it.
      if (u === 280) h.weight = 0.5;
    }
    m.rate = -1;
    for (let u = 320; u < 1000; u += 40) m.sync(u);
    const held = m.now;
    expect(h.state).toBe('pending');
    const before = m.seq;
    m.sync(1000);
    expect(m.now).toBe(held);
    expect(h.state).toBe('live');
    expect(m.seq).toBe(before + 1);
    m.seek({ frame: before });
    expect(h.state).toBe('pending');
  },
);

it('lands a start given in host time on time after the drive ends', () => {
  const m = taped();
  m.sync(0);
  m.rate = 0.5;
  m.sync(20);
  const h = m.cue({ patch: keys<Part, Pose>(300, [{ at: 0, delta: { x: 1 } }]), start: 1000 });
  for (let u = 40; u <= 300; u += 20) m.sync(u);
  m.rate = -1;
  m.sync(340);
  // Rate 0 with no call ahead ends the drive; host time goes on from where it stands.
  m.rate = 0;
  for (let u = 360; u < 1000; u += 20) m.sync(u);
  expect(h.state).toBe('pending');
  m.sync(1000);
  expect(h.state).toBe('live');
});

it('lands a start given in host time in the sync that first holds the drive at the floor', () => {
  const m = mix<Part, Pose>(KIT, { history: { ms: 50, tape } });
  m.sync(0);
  m.rate = 0.5;
  m.sync(20);
  const h = m.cue({ patch: keys<Part, Pose>(300, [{ at: 0, delta: { x: 1 } }]), start: 1000 });
  for (let u = 40; u <= 300; u += 20) {
    m.sync(u);
    if (u === 280) h.weight = 0.5;
  }
  m.rate = -1;
  m.sync(1000);
  expect(m.rate).toBe(0);
  expect(h.state).toBe('live');
});

it('counts host time once when a sync that threw while held is made again', () => {
  let broken = false;
  const reduce = () => {
    if (!broken) return false;
    broken = false;
    throw new Error('reduce');
  };
  const m = mix<Part, Pose>(KIT, { history: { ms: 50, tape }, reduce });
  m.sync(0);
  m.rate = 0.5;
  m.sync(20);
  const patch = keys<Part, Pose>(300, [{ at: 0, delta: { x: 1 } }]);
  const first = m.cue({ patch, start: 900 });
  const second = m.cue({ patch, start: 1000 });
  for (let u = 40; u <= 300; u += 20) {
    m.sync(u);
    if (u === 280) first.weight = 0.5;
  }
  m.rate = -1;
  m.sync(700);
  broken = true;
  expect(() => m.sync(900)).toThrow('reduce');
  m.sync(900);
  expect([first.state, second.state]).toEqual(['live', 'pending']);
  m.sync(999);
  expect(second.state).toBe('pending');
  m.sync(1000);
  expect(second.state).toBe('live');
});

it('plays forward under a drive without adding a jump in jump-seek mode', () => {
  const t = transport({ history: { ms: 1000, tape }, seek: 'jump' });
  const m = mix<Part, Pose>(KIT, { transport: t });
  t.sync(0);
  t.sync(100);
  t.rate = -1;
  t.sync(120);
  expect(m.now).toBe(80);
  const depth = (t as Transport).tape?.undoDepth();
  t.rate = 1;
  t.sync(150);
  expect(m.now).toBe(110);
  expect((t as Transport).tape?.undoDepth()).toBe(depth);
});

it.each(['pin', 'anchor'])('waits for a %s cued after the drive has held', (start) => {
  const m = taped();
  m.sync(0);
  m.sync(100);
  m.cue({ patch: climb(300) });
  m.sync(200);
  m.rate = -1;
  m.sync(500);
  m.sync(1000);
  expect(m.now).toBe(0);
  expect(m.rate).toBe(0);
  const h = m.cue({
    patch: climb(300),
    ...(start === 'pin' ? { start: 1100 } : { anchor: { start: 1100 } }),
  });
  expect(h.state).toBe('pending');
  m.sync(1099);
  expect(h.state).toBe('pending');
});

it('lands a numeric host anchor on a drive held at its floor', () => {
  const m = taped();
  m.sync(0);
  const h = m.cue({ patch: climb(300), anchor: { start: 1000 } });
  m.sync(100);
  m.cue({ patch: climb(300) });
  m.sync(200);
  m.rate = -1;
  m.sync(500);
  m.sync(999);
  expect(h.state).toBe('pending');
  m.sync(1000);
  expect(h.state).toBe('live');
});

it('places host-time cues when a moving drive returns to the live clock', () => {
  const m = taped();
  m.sync(0);
  m.rate = 0.5;
  const pin = m.cue({ patch: climb(300), start: 250 });
  const anchor = m.cue({ patch: climb(300), anchor: { start: 250 } });
  m.sync(200);
  m.rate = -1;
  m.sync(240);
  m.rate = 1;
  m.sync(260);
  expect(pin.state).toBe('live');
  expect(anchor.state).toBe('live');
});

it('places a due host-time cue at the newer seek made by a drive listener', () => {
  const m = taped();
  m.sync(0);
  m.rate = 0.5;
  const pin = m.cue({ patch: climb(300), start: 250 });
  m.sync(100);
  m.sync(200);
  pin.weight = 0.5;
  m.sync(300);
  m.rate = -1;
  const off = m.onSeek(() => {
    off();
    m.rate = 0;
    m.seek(50);
  });
  m.sync(340);
  expect(m.now).toBe(50);
  expect(pin.state).toBe('live');
});

it.each(['plain', 'start', 'in'] as const)(
  'keeps a future %s start pending when a reverse drive stops',
  (edge) => {
    const m = taped();
    m.sync(0);
    m.sync(200);
    m.rate = -1;
    m.sync(250);
    m.rate = 0;
    const h = m.cue({
      patch: climb(1000),
      ...(edge === 'plain' ? { start: 275 } : { anchor: { [edge]: 275 } }),
    });
    expect(h.state).toBe('pending');
    m.sync(260);
    expect(h.state).toBe('pending');
    m.sync(275);
    expect(h.state).toBe('live');
  },
);

it.each(['out', 'end'] as const)('wakes a held drive at a numeric %s edge', (edge) => {
  const m = mix<Part, Pose>(KIT, { history: { ms: 50, tape } });
  m.sync(0);
  const h = m.cue({ patch: climb(2000), anchor: { [edge]: 1000 } });
  for (let u = 20; u <= 300; u += 20) {
    m.sync(u);
    if (u === 280) h.weight = 0.5;
  }
  m.rate = -1;
  for (let u = 320; u < 1000; u += 40) m.sync(u);
  expect(h.state).toBe('live');
  const before = m.seq;
  m.sync(1000);
  expect(h.state).toBe('done');
  expect(m.seq).toBe(before + 1);
  m.sync(1010);
  expect(m.seq).toBe(before + 1);
});
