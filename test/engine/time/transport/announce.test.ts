import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import { kit, mix, patch, sum } from '../../../../src/index.js';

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
