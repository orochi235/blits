import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { type Transport, transport } from '../../../../src/engine/time/transport/transport.js';
import type { Mix } from '../../../../src/types.js';
import { patch } from '../../../../src/values/motion/patch.js';

const make = (show: ReturnType<typeof transport>, x: number) => {
  const m = mix<string, { x: number }>(kit({ x: sum() }), { transport: show });
  m.cue({ patch: patch<string, { x: number }>(100, () => ({ x }), { writes: ['x'] }), loop: true });
  return m;
};

it('answers for the frame a seek stands at, not just membership', () => {
  const show = transport({ history: { ms: 1000, tape } });
  show.sync(0);
  const a = make(show, 1);
  show.sync(20);
  const before = show.seq;
  show.sync(40);
  show.drop(a);
  const b = make(show, 2);
  show.sync(60);
  expect([show.has(a), show.has(b)]).toEqual([false, true]);
  show.seek({ frame: before });
  expect([show.has(a), show.has(b)]).toEqual([true, false]);
  show.seek(60);
  expect([show.has(a), show.has(b)]).toEqual([false, true]);
});

it('answers false for a mix that joined on a branch a later call replaced', () => {
  const show = transport({ history: { ms: 1000, tape } });
  show.sync(0);
  const a = make(show, 1);
  show.sync(20);
  const before = show.seq;
  show.sync(40);
  show.drop(a);
  const b = make(show, 2);
  show.sync(60);
  show.seek({ frame: before });
  show.drop(a);
  const c = make(show, 3);
  show.sync(80);
  expect([show.has(a), show.has(b), show.has(c)]).toEqual([false, false, true]);
  // Its branch is gone, so it is off the transport, not just answered for.
  expect(() => b.mute()).toThrow('was dropped from its transport');
});

it('keeps answering true once the join is older than history keeps', () => {
  const show = transport({ history: { ms: 100, tape } });
  show.sync(0);
  const a = make(show, 1);
  show.drop(make(show, 0));
  for (let t = 20; t <= 600; t += 20) {
    show.sync(t);
    if (t % 100 === 0) show.rate = show.rate === 1 ? 0.5 : 1;
  }
  expect(show.has(a)).toBe(true);
});

it('is plain membership without history', () => {
  const show = transport();
  show.sync(0);
  const a = make(show, 1);
  expect(show.has(a)).toBe(true);
  show.drop(a);
  expect(show.has(a)).toBe(false);
});

describe.each([undefined, 'made'])('a mix made in a `Mix.call`, named %s', (name) => {
  function grouped(tail?: (made: () => Mix<string, { x: number }>) => void) {
    const show = transport({ history: { ms: 5000, tape } }) as Transport;
    const host = mix<string, { x: number }>(kit({ x: sum() }), { transport: show, name: 'host' });
    const made: Mix<string, { x: number }>[] = [];
    const fails = { past: Number.POSITIVE_INFINITY };
    const latest = () => made.at(-1) as Mix<string, { x: number }>;
    show.sync(0);
    show.sync(50);
    show.sync(100);
    host.call('make', () => {
      const m = mix<string, { x: number }>(kit({ x: sum() }), {
        transport: show,
        ...(name === undefined ? {} : { name }),
      });
      made.push(m);
      m.cue({
        patch: patch<string, { x: number }>(100, (p) => ({ x: 1 + p }), { writes: ['x'] }),
        loop: true,
      });
    });
    const after = mix<string, { x: number }>(kit({ x: sum() }), {
      transport: show,
      name: 'after',
      reduce: () => {
        if (made.length <= fails.past) return false;
        fails.past = Number.POSITIVE_INFINITY;
        throw new Error('reduce');
      },
    });
    show.sync(150);
    tail?.(latest);
    show.sync(200);
    return { show, host, after, made, latest, fails };
  }

  it('is taken off by a seek back to before the call, and made again by one forward', () => {
    const { show, host, after, made, latest } = grouped();
    const live = latest().probe('a').x;
    for (let i = 1; i <= 3; i++) {
      show.seek(50);
      expect(made.map((m) => show.has(m))).toEqual(made.map(() => false));
      expect(show.members).toEqual([host, after]);
      expect(() => latest().mute()).toThrow('was dropped from its transport');
      show.seek(200);
      expect(made).toHaveLength(i + 1);
      expect(show.members).toEqual([host, latest(), after]);
      expect(show.has(latest())).toBe(true);
      expect(latest().probe('a').x).toBe(live);
    }
  });

  it('is taken off by a later drop on each replay', () => {
    const { show, host, after, made, latest } = grouped((m) => show0(m()));
    for (let i = 1; i <= 2; i++) {
      show.seek(120);
      expect(show.has(latest())).toBe(true);
      show.seek(50);
      expect(show.dropped).toEqual([]);
      expect(show.members).toEqual([host, after]);
      show.seek(120);
      expect(made).toHaveLength(i + 1);
      expect(show.has(latest())).toBe(true);
      show.seek(200);
      expect(show.members).toEqual([host, after]);
    }
  });

  it('goes with a seek forward that throws after making it', () => {
    const { show, host, after, made, latest, fails } = grouped();
    show.seek(50);
    for (let i = 0; i < 2; i++) {
      fails.past = made.length;
      expect(() => show.seek(200)).toThrow('reduce');
    }
    expect(made).toHaveLength(3);
    expect(show.now).toBe(50);
    expect(show.members).toEqual([host, after]);
    show.seek(200);
    expect(show.members).toEqual([host, latest(), after]);
    expect(made.filter((m) => show.has(m))).toEqual([latest()]);
  });

  it('leaves the host’s own later calls on the first out of a replay', () => {
    const { show, latest } = grouped((m) => {
      m().cue({ patch: patch<string, { x: number }>(0, () => ({ x: 9 }), { writes: ['x'] }) });
      m().touch('a');
    });
    show.seek(50);
    show.seek(200);
    expect(latest().voices()).toHaveLength(1);
  });

  const show0 = (m: Mix<string, { x: number }>) =>
    (m as unknown as { transport: Transport }).transport.drop(m);
});

it.each(['seek', 'sync', 'branch'])(
  'orders a join between two frames at one host time, then %s',
  (onward) => {
    const show = transport({ history: { ms: 1000, tape } });
    const a = make(show, 1);
    show.sync(0);
    show.sync(20);
    a.probe('a');
    const before = show.seq;
    show.sync(20);
    const b = mix(kit({ x: sum() }), { transport: show });
    show.sync(60);
    show.seek({ frame: before });
    expect(show.has(b)).toBe(false);
    if (onward === 'branch') {
      a.touch('a');
      show.seek(60);
      expect(show.has(b)).toBe(false);
    } else {
      if (onward === 'seek') show.seek(60);
      else show.sync(100);
      expect(show.has(b)).toBe(true);
    }
  },
);
