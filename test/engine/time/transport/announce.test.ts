import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import { kit, mix, patch, sum } from '../../../../src/index.js';
import { memoryStore } from '../../../store.js';

describe('a mark announced on a transport with no mix', () => {
  it('lands at the first sync when announced before it', () => {
    const t = transport();
    t.announce('m', { score: 's' });
    t.sync(100);
    expect(t.marks(100, 100).map((m) => m.name)).toEqual(['m']);
  });

  it('is let go once history no longer reaches it', () => {
    const t = transport({ history: { ms: 100 } });
    t.sync(0);
    t.announce('old', { score: 's' });
    t.sync(50);
    t.announce('kept', { score: 's' });
    t.sync(140);
    const held = (t as unknown as { announced: { name: string }[] }).announced;
    expect(held.map((a) => a.name)).toEqual(['kept']);
  });
});

describe('a transport with no mix, playing its tape again', () => {
  it('stands at the frame a replay began at the sync', () => {
    const t = transport({ history: { ms: 100_000, tape } });
    t.sync(0);
    t.sync(100);
    t.announce('m', { score: 's' });
    t.sync(200);
    t.seek(0);
    t.sync(300);
    expect(t.now).toBe(100);
  });
});

it('places an anchor on a pre-sync announcement in the first frame', () => {
  const m = mix<string, { x: number }>(kit({ x: sum() }));
  m.announce('go');
  m.cue({
    anchor: { start: { with: 'go' } },
    patch: patch(25, () => ({ x: 3 }), { writes: ['x'] }),
  });
  m.sync(100);
  expect(m.probe('subject').x).toBe(3);
});

it.each(['mix', 'transport'] as const)('wakes a sleeping mix for its booker, from its %s', (by) => {
  const t = transport();
  const m = mix<string, { x: number }>(kit({ x: sum() }), { transport: t });
  let host = 0;
  const taken: string[] = [];
  m.book({
    clock: () => host,
    ahead: 10,
    late: 0,
    take: (item) => {
      taken.push(item.name ?? '');
      return undefined;
    },
  });
  t.sync(0);
  expect(m.inert).toBe(true);
  let woken = 0;
  t.onWake(() => woken++);
  (by === 'mix' ? m : t).announce('beat', { at: 100, score: 's' });
  expect(woken).toBe(1);
  expect(m.inert).toBe(false);
  for (host = 0; host <= 100; host += 20) t.sync(host);
  expect(taken).toEqual(['beat']);
  expect(m.inert).toBe(true);
});

it('lets go of the marks of a dropped mix on a paused transport without history', () => {
  const t = transport();
  t.sync(0);
  t.rate = 0;
  const m = mix<string, { x: number }>(kit({ x: sum() }), { transport: t });
  m.announce('own', { at: 500 });
  t.announce('shared', { at: 500, score: 's' });
  t.drop(m);
  t.sync(16);
  const held = (t as unknown as { announced: { name: string }[] }).announced;
  expect(held.map((a) => a.name)).toEqual(['shared']);
});

it('releases paused announcements after the largest finite booking window', () => {
  const m = mix<string, { x: number }>(kit({ x: sum() }));
  m.sync(0);
  m.rate = 0;
  let host = 0;
  m.book({ clock: () => host, ahead: 0, late: 100, take: () => undefined });
  m.announce('future', { at: 500 });
  for (host = 0; host <= 300; host += 50) {
    m.sync(host);
    m.announce(String(host));
  }
  expect(m.marks(0, 500).map((mark) => mark.name)).toEqual(['200', '250', '300', 'future']);
});

it.each([
  ['no history', undefined],
  ['history', { ms: 5, tape }],
])('takes a mark once however late, under an unlimited window, with %s', (_, history) => {
  const m = mix<string, { x: number }>(kit({ x: sum() }), { history });
  let host = 80;
  const taken: [string | undefined, number][] = [];
  m.sync(host);
  m.book({
    clock: () => host,
    ahead: 5,
    late: Infinity,
    take: (item, _at, lateBy) => {
      taken.push([item.name, lateBy]);
      return undefined;
    },
  });
  m.announce('passed', { at: 100 });
  host = 110;
  m.sync(host);
  expect(taken).toEqual([['passed', 10]]);
  m.announce('already past', { at: 60 });
  host = 130;
  m.sync(host);
  expect(taken.slice(1)).toEqual([['already past', 70]]);
  for (let i = 0; i < 50; i++) {
    host += 20;
    m.sync(host);
    m.announce(String(i));
  }
  host += 20;
  m.sync(host);
  expect(taken).toHaveLength(52);
  expect((m as unknown as { announced: unknown[] }).announced.length).toBeLessThan(3);
});

it('releases repeated scanned announcements from a store-backed transport', () => {
  const store = memoryStore();
  const m = mix<string, { x: number }>(kit({ x: sum() }), { history: { ms: 5, tape, store } });
  let host = 0;
  let taken = 0;
  m.sync(host);
  m.book({
    clock: () => host,
    ahead: 5,
    late: Infinity,
    take: () => {
      taken++;
    },
  });
  for (let i = 0; i < 50; i++) {
    m.announce('beat');
    host += 20;
    m.sync(host);
  }
  expect(taken).toBe(50);
  expect((m as unknown as { announced: unknown[] }).announced.length).toBeLessThan(5);
});

describe('a clock alone, with no history', () => {
  const held = (t: unknown) =>
    (t as { announced: { name: string }[] }).announced.map((a) => a.name);
  const clocks = (t: unknown) => (t as { pace: { log: unknown[] } }).pace.log.length;

  it('keeps a mark ahead in host time through a ramp that turns', () => {
    const t = transport();
    t.sync(100);
    t.rate = -1;
    t.ramp(1, 100);
    t.announce('ahead', { at: 140, score: 's' });
    t.sync(110);
    t.rate = 1;
    for (const at of [120, 139]) t.sync(at);
    expect(t.marks(140, 140).map((m) => m.name)).toEqual(['ahead']);
    t.sync(141);
    expect(held(t)).toEqual([]);
  });

  it.each([1, -1, 0])('lets go of its marks and clocks once passed, at rate %s', (rate) => {
    const t = transport();
    t.sync(100);
    for (let at = 101; at < 200; at++) {
      t.rate = rate * (1 + (at % 2));
      t.sync(at);
      t.announce(String(at), { score: 's' });
    }
    expect(held(t).length).toBeLessThan(3);
    expect(clocks(t)).toBeLessThan(4);
  });
});

for (const reverse of [false, true]) {
  it(`expires a backdated announcement while a member's grid holds, reversed ${reverse}`, () => {
    const t = transport({ history: { ms: 20, tape } });
    const k = kit<{ x: number }>({ x: sum() });
    mix(k, { transport: t, grid: reverse ? 100 : undefined });
    mix(k, { transport: t, grid: reverse ? undefined : 100 });
    t.sync(0);
    t.sync(100);
    t.announce('expired', { at: 60, score: 's' });
    t.announce('future', { at: 120, score: 's' });
    t.sync(110);
    const held = (t as unknown as { announced: { name: string }[] }).announced;
    expect(held.map((mark) => mark.name)).toEqual(['future']);
  });
}

it('ages announcements by host time when the exact clock pauses above the grid', () => {
  const t = transport();
  const k = kit<{ x: number }>({ x: sum() });
  mix(k, { transport: t, grid: 100 });
  t.sync(0);
  t.sync(150);
  t.rate = 0;
  for (let u = 160; u <= 500; u += 10) {
    t.announce('held', { at: u, score: 's' });
    t.sync(u);
  }
  expect((t as unknown as { announced: unknown[] }).announced.length).toBeLessThan(3);
});
