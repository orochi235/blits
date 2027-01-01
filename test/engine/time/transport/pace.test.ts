import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { markAt, Pace, pacedAt } from '../../../../src/engine/time/transport/pace.js';
import { type Transport, transport } from '../../../../src/engine/time/transport/transport.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
interface Part {
  id: string;
}
const still = patch<Part, Pose>(400, () => ({ x: 1 }), { writes: ['x'] });

describe('Pace', () => {
  it('does not log more holds while the clock is already at rest', () => {
    const p = new Pace(true);
    p.sync(0);
    p.change(100, 0, 0, 0, 1);
    for (let seq = 2; seq < 200; seq++) p.hold(100 + seq, 101 + seq, seq);
    expect(p.reading(225)).toBe(100);
    expect(p.outgoing(Infinity)).toHaveLength(1);
  });

  it('answers when a future mix time can be reached by the bare clock', () => {
    const t = transport();
    t.sync(0);
    t.sync(100);
    t.rate = -1;
    t.sync(125);
    expect(t.now).toBe(75);
    expect(t.when(90)).toBe(Infinity);
    expect(t.when(60)).toBe(140);
    t.ramp(1, 20);
    expect(t.when(90)).toBe(160);
  });
  it('answers when a clock running back read the time it stands at', () => {
    const t = transport();
    t.sync(100);
    t.rate = -1;
    t.sync(110);
    expect(t.now).toBe(90);
    expect(t.when(90)).toBe(110);
    expect(t.time(100)).toBe(100);
  });

  it('inverts a log that runs back, turns and runs forward, at the first time it reads each', () => {
    const p = new Pace(true);
    p.sync(0);
    p.change(100, -1, 0, -1000, 1);
    p.change(120, 1, 40, -1000, 2);
    p.change(200, 2, 0, -1000, 3);
    // It runs 0 to 100, back to 80, on a ramp down to 70 at 140, and up from there.
    expect(p.timeOf(75)).toBe(75);
    const back = new Pace(true, (p as unknown as { log: [] }).log.slice(1));
    let first = Number.POSITIVE_INFINITY;
    for (let u = 100; u <= 260; u++) {
      const t = back.reading(u);
      const at = back.timeOf(t);
      expect(back.reading(at)).toBeCloseTo(t, 9);
      expect(at).toBeLessThanOrEqual(u + 1e-9);
      if (u <= 140) expect(at).toBeCloseTo(u, 5);
      first = Math.min(first, t);
    }
    expect(first).toBe(70);
    expect(back.timeOf(60)).toBe(Infinity);
  });

  it('takes the rate of a ramp that turned as the mix ran forward on it', () => {
    const ramp = { from: -1, to: 1, over: 40 };
    const clock = { anchorNow: 100, anchorElapsed: 100, rate: 1, ramp };
    expect(pacedAt(clock, 95).rate).toBeCloseTo(Math.SQRT1_2, 9);
  });

  it('reads a kept hold as standing still through it', () => {
    const p = new Pace(true);
    p.sync(0);
    p.hold(100, 150, 1);
    expect(p.reading(125)).toBe(100);
    expect(p.reading(150)).toBe(100);
    expect(p.reading(160)).toBe(110);
    expect(p.timeOf(100)).toBe(100);
    expect(p.timeOf(110)).toBe(160);
  });
});

it('dates a time at the edge of history from when the clock got there, not when it moved on', () => {
  const t = transport({ history: { ms: 100 } });
  for (const at of [0, 100]) t.sync(at);
  t.rate = 0;
  t.sync(200);
  t.rate = 1;
  expect(t.when(100)).toBe(100);
  t.sync(300);
  expect(t.now).toBe(200);
  expect(t.when(100)).toBe(100);
  t.sync(301);
  expect(t.when(101)).toBe(201);
  expect((t as unknown as { pace: { log: unknown[] } }).pace.log).toHaveLength(1);
});

describe('a rate change without history', () => {
  it('keeps the mix time of an announcement made inside a pause', () => {
    const t = transport() as Transport;
    t.sync(100);
    t.rate = 0;
    t.sync(200);
    t.announce('paused', { at: 150, score: 's' });
    t.rate = 1;
    const [mark] = t.announced;
    expect(mark).toBeDefined();
    if (mark !== undefined) expect(markAt(t.pace, mark, t.u)).toBe(100);
  });

  it('leaves a live voice’s start where it was', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: still, loop: false });
    m.sync(100);
    m.rate = 2;
    m.sync(116);
    expect(m.marks(-1, 1).map((k) => k.mark)).toContain('start');
    expect(m.marks(40, 60).map((k) => k.mark)).not.toContain('start');
  });
});

describe('a rate change every frame without history', () => {
  it('keeps a bounded log under a voice that loops forever, and its start where it was', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: still, loop: true });
    for (let f = 1; f <= 500; f++) {
      m.sync(f * 16);
      m.rate = f % 2 === 0 ? 1 : 2;
    }
    const log = (m as unknown as { pace: { log: unknown[] } }).pace.log;
    expect(log.length).toBeLessThan(10);
    const start = m.marks(-1, 1);
    expect(start.map((k) => k.mark)).toContain('start');
  });
});

it('keeps one pause clock across repeated rate writes', () => {
  const t = transport({ history: { ms: 1000 } }) as Transport;
  t.sync(0);
  t.sync(50);
  t.rate = 0;
  for (let host = 66; host < 4000; host += 16) {
    t.sync(host);
    t.rate = 0;
  }
  expect(t.pace?.outgoing(Infinity)).toHaveLength(1);
  expect(t.time(25)).toBe(25);
  expect(t.time(100)).toBe(50);
  const last = t.timestamp;
  t.rate = 1;
  t.sync(last + 25);
  expect(t.now).toBe(75);
});

it('does not date a reading behind the first clock ramping forward from rest', () => {
  const t = transport();
  t.rate = 0;
  t.ramp(1, 100);
  t.sync(100);
  t.sync(150);
  expect(t.when(100)).toBe(100);
  expect(t.when(90)).toBe(Infinity);
});

it('keeps the first crossing before a backward pace jump', () => {
  const pace = new Pace(true);
  pace.sync(0);
  pace.hold(100, 100, 1, 40);
  expect(pace.timeOf(80)).toBe(80);
  expect(pace.timeOf(120)).toBe(180);
});
