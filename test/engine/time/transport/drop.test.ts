import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { level } from '../../../../src/engine/mix/signals/signals.js';
import { type Transport, transport } from '../../../../src/engine/time/transport/transport.js';
import { keys } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Part {
  id: string;
}
const KIT = kit<Pose>({ x: sum() });

describe('a mix dropped from a transport', () => {
  it('is not left syncing by a sync that replayed its drop', () => {
    const t = transport({ history: { ms: 100_000, tape } });
    const a = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
    mix<Part, Pose>(KIT, { transport: t, name: 'b' });
    t.sync(0);
    t.sync(100);
    t.drop(a);
    t.sync(200);
    t.seek(50);
    t.sync(300);
    t.seek(50);
    expect((a as unknown as { syncing: boolean }).syncing).toBe(false);
  });
});

describe("a booker's take that drops its own mix", () => {
  it('leaves the next mix booked in the same sync', () => {
    const t = transport();
    const a = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
    const b = mix<Part, Pose>(KIT, { transport: t, name: 'b' });
    let took = 0;
    a.book({
      clock: () => 0,
      ahead: 100,
      late: 40,
      take: () => {
        t.drop(a);
        return undefined;
      },
    });
    b.book({
      clock: () => 0,
      ahead: 100,
      late: 40,
      take: () => {
        took++;
        return undefined;
      },
    });
    t.sync(0);
    a.announce('go', { at: 50 });
    b.announce('go', { at: 50 });
    t.sync(16);
    expect(took).toBe(1);
  });
});

describe('dropping a mix', () => {
  it('leaves its horizon NaN without history, whoever is on the transport', () => {
    const t = transport();
    const a = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
    t.sync(0);
    expect(a.horizon).toBeNaN();
    t.drop(a);
    expect(a.horizon).toBeNaN();
    expect(t.horizon).toBe(Number.NEGATIVE_INFINITY);
    mix<Part, Pose>(KIT, { transport: t, name: 'b' });
    expect(a.horizon).toBeNaN();
  });

  it('cancels what its bookers booked ahead', () => {
    const t = transport();
    const a = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
    let host = 0;
    let canceled = false;
    a.book({
      clock: () => host,
      ahead: 100,
      late: 40,
      take: () => ({
        cancel: () => {
          canceled = true;
        },
      }),
    });
    t.sync(0);
    a.announce('go', { at: 80 });
    host = 16;
    t.sync(16);
    t.drop(a);
    expect(canceled).toBe(true);
  });

  it('leaves it asleep when the input it waited on changes', () => {
    const t = transport();
    const a = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
    const k = level<Part>(0.5);
    const held = keys<Part, Pose>(100, [
      { at: 0, delta: { x: 10 } },
      { at: 1, delta: { x: 10 } },
    ]);
    a.cue({ patch: held, weight: k, freeze: 'after' });
    t.sync(0);
    t.sync(200);
    expect(t.inert).toBe(true);
    let woke = 0;
    a.onWake(() => woke++);
    t.drop(a);
    expect(a.inert).toBe(true);
    k.set(1);
    expect(woke).toBe(0);
  });
});

describe("a dropped mix's announced marks", () => {
  it('leave the list, and a seek back to before the drop finds them again', () => {
    const t = transport({ history: { ms: 100_000, tape } });
    const a = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
    t.sync(100);
    a.announce('m');
    t.sync(116);
    t.drop(a);
    expect(t.marks(100, 100)).toEqual([]);
    t.seek(108);
    expect(t.marks(-1e9, 1e9).map((m) => m.name)).toEqual(['m']);
  });
});

it('uses the exact transport reading at the last host timestamp after rebasing', () => {
  const t = transport();
  const a = mix<Part, Pose>(KIT, { transport: t });
  t.sync(0.1);
  t.rebase();
  t.sync(1000);
  expect(t.time(1000)).toBe(0.1);
  expect(a.time(1000)).toBe(t.time(1000));
});

it('stops forecasting a dropped mix clock and restores it on seek', () => {
  const t = transport({ history: { ms: 100_000, tape } });
  const a = mix<Part, Pose>(KIT, { transport: t });
  mix<Part, Pose>(KIT, { transport: t });
  t.sync(0);
  t.sync(50);
  const seq = a.seq;
  t.drop(a);
  t.sync(100);
  expect(a.now).toBe(50);
  expect(a.timestamp).toBe(50);
  expect(a.seq).toBe(seq);
  expect(a.time(25)).toBe(25);
  expect(a.time(100)).toBe(a.now);
  expect(a.when(50)).toBe(50);
  expect(a.when(100)).toBe(Infinity);
  t.seek(25);
  expect(a.timestamp).toBe(t.timestamp);
  expect(a.seq).toBe(t.seq);
  expect(a.time(200)).toBe(t.time(200));
  expect(a.when(100)).toBe(t.when(100));
});

it('refuses to book on a dropped mix', () => {
  const t = transport();
  const a = mix<Part, Pose>(KIT, { transport: t });
  t.drop(a);
  expect(() =>
    a.book({
      clock: () => 0,
      ahead: 100,
      late: 0,
      take: () => undefined,
    }),
  ).toThrow(/dropped/);
});

it('keeps the last timestamp absent when a mix drops before its first sync', () => {
  const t = transport();
  const a = mix<Part, Pose>(KIT, { transport: t });
  mix<Part, Pose>(KIT, { transport: t });
  t.drop(a);
  t.sync(200);
  expect(a.timestamp).toBeNaN();
});

it('projects a dropped mix at its stop time while that frame is kept', () => {
  const t = transport({ history: { ms: 1000, tape } });
  const a = mix<Part, Pose>(KIT, { transport: t });
  const p = { id: 'a' };
  t.sync(0);
  a.cue({ patch: keys(300, [{ at: 0, delta: { x: 10 } }]) });
  t.sync(100);
  t.drop(a);
  expect(a.project(a.now).probe(p).x).toBe(10);
});

it('converts a time the mix reached before it reversed and dropped', () => {
  const t = transport({ history: { ms: 1000, tape } }) as Transport;
  const a = mix<Part, Pose>(KIT, { transport: t });
  t.sync(0);
  t.sync(100);
  t.rampPaced(-1, 0);
  t.sync(140);
  expect(a.now).toBe(60);
  t.drop(a);
  expect(a.time(80)).toBe(80);
  expect(a.when(80)).toBe(80);
  expect(a.when(150)).toBe(Infinity);
});

it('projects the current drop frame by timestamp and sequence', () => {
  const t = transport({ history: { ms: 1000, tape } });
  const a = mix<Part, Pose>(KIT, { transport: t });
  mix<Part, Pose>(KIT, { transport: t });
  t.sync(0);
  a.cue({ patch: keys(300, [{ at: 0, delta: { x: 10 } }]) });
  t.sync(100);
  const now = t.now;
  const seq = t.seq;
  t.drop(a);
  const subject = { id: 'a' };
  expect(t.project({ frame: seq }).of(a).probe(subject).x).toBe(10);
  expect(t.project(now).of(a).probe(subject).x).toBe(10);
  expect(() => t.project(now + 1).of(a)).toThrow(/not on this transport/);
});

describe("a mix's projection at its own time agrees with its probe after an after-read mute", () => {
  const p = { id: 'p' };
  const lift = keys<Part, Pose>(1000, [{ at: 0, delta: { x: 10 } }]);
  const agrees = (m: ReturnType<typeof mix<Part, Pose>>) => {
    expect(m.probe(p).x).toBe(0);
    expect(m.project(m.now).probe(p).x).toBe(0);
  };

  for (const gone of ['itself', 'its sibling'])
    it(`with ${gone} dropped in the frame`, () => {
      const t = transport({ history: { ms: 1000, tape } });
      const a = mix<Part, Pose>(KIT, { transport: t });
      const b = mix<Part, Pose>(KIT, { transport: t });
      t.sync(0);
      a.cue({ patch: lift });
      t.sync(100);
      expect(a.probe(p).x).toBe(10);
      a.mute({ over: 0 });
      t.drop(gone === 'itself' ? a : b);
      agrees(a);
    });

  it('once a call made after a seek back replaced the branch it joined on', () => {
    const t = transport({ history: { ms: 1000, tape } });
    const a = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
    t.sync(0);
    a.cue({ patch: lift });
    t.sync(100);
    a.announce('mark');
    t.sync(200);
    const b = mix<Part, Pose>(KIT, { transport: t, name: 'b' });
    b.cue({ patch: lift });
    t.sync(300);
    expect(b.probe(p).x).toBe(10);
    b.mute({ over: 0 });
    t.seek(50);
    a.announce('other');
    expect(t.has(b)).toBe(false);
    expect(b.project(b.now).probe(p)).toEqual(b.probe(p));
  });

  it('and still answers for a subject its mix drops later', () => {
    const t = transport({ history: { ms: 1000, tape } });
    const a = mix<Part, Pose>(KIT, { transport: t });
    const b = mix<Part, Pose>(KIT, { transport: t });
    t.sync(0);
    a.cue({ patch: lift, subjects: [p] });
    t.sync(100);
    a.probe(p);
    t.drop(b);
    const read = a.project(a.now);
    a.drop(p);
    expect(read.probe(p).x).toBe(10);
  });
});

it('stops a mix wake when the first listener drops that mix', () => {
  const t = transport();
  const a = mix<Part, Pose>(KIT, { transport: t });
  t.sync(0);
  const heard: string[] = [];
  a.onWake(() => t.drop(a));
  a.onWake(() => heard.push('mix'));
  t.onWake(() => heard.push('transport'));
  a.touch();
  expect(heard).toEqual(['transport']);
});

it('uses the original transport listeners when a mix wake drops the last mix', () => {
  const t = transport();
  const a = mix<Part, Pose>(KIT, { transport: t });
  t.sync(0);
  const heard: string[] = [];
  t.onWake(() => heard.push('original'));
  a.onWake(() => {
    t.onWake(() => heard.push('added'));
    t.drop(a);
  });
  a.touch();
  expect(heard).toEqual(['original']);
});

it('keeps the arrival timestamp for a paused position after dropping a mix', () => {
  const t = transport();
  const a = mix<Part, Pose>(KIT, { transport: t });
  t.sync(0);
  t.sync(100);
  t.rate = 0;
  t.sync(200);
  expect(a.when(100)).toBe(100);
  t.drop(a);
  expect(a.when(100)).toBe(100);
});

it('restores the sibling and transport state from before a same-frame mix drop', () => {
  const t = transport({ history: { ms: 1000, tape } });
  const a = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
  const b = mix<Part, Pose>(KIT, { transport: t, name: 'b' });
  const placed = { id: 'placed' };
  const removed = { id: 'removed' };
  const ball = { x: 0, y: 0, r: 2 };
  const held = keys<Part, Pose>(1000, [
    { at: 0, delta: { x: 10 } },
    { at: 1, delta: { x: 10 } },
  ]);
  b.place(removed);
  b.put(removed, 0, 0);
  const voice = b.cue({ patch: held, weight: b.around(ball) });
  t.sync(0);
  t.sync(100);
  const frame = t.seq;
  voice.weight = 0.75;
  t.rate = 0.75;
  t.drop(a);
  b.call('place another subject', () => {
    b.place(placed);
    b.put(placed, 0, 0);
  });
  b.drop(removed);
  voice.weight = 0.5;
  b.cue({ patch: held, subjects: [placed], tags: ['later'] });
  b.grid = 20;
  t.grid = 20;
  t.rate = 0.5;
  t.sync(200);
  expect(b.probe(placed).x).toBe(15);
  expect(b.probe(removed).x).toBe(0);

  t.seek({ frame });
  expect(b.probe(placed).x).toBe(0);
  expect(b.probe(removed).x).toBe(7.5);
  expect(b.voices('later')).toHaveLength(0);
  expect([b.grid, t.grid, t.rate]).toEqual([0, 0, 0.75]);

  t.sync(300);
  expect(b.probe(placed).x).toBe(15);
  expect(b.probe(removed).x).toBe(0);
  expect(b.voices('later')).toHaveLength(1);
  expect([b.grid, t.grid, t.rate]).toEqual([20, 20, 0.5]);
});
