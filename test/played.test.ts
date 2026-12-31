import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, mix, sum, transport } from '../src/index.js';

const K = kit({ x: sum() });

describe('mix.played', () => {
  it('counts what each sync moved the clock on, at the rate', () => {
    const m = mix<object, { x: number }>(K);
    m.sync(1000);
    expect(m.played).toBe(0);
    m.sync(1100);
    m.rate = 0.5;
    m.sync(1300);
    m.rate = 0;
    m.sync(1500);
    expect(m.played).toBe(200);
  });

  it('caps each sync at maxDt', () => {
    const m = mix<object, { x: number }>(K, { maxDt: 50 });
    m.sync(1000);
    m.sync(1020);
    m.sync(3020);
    expect(m.played).toBe(70);
  });

  it('adds nothing for a rebase or a seek, and counts from the time sought', () => {
    const m = mix<object, { x: number }>(K, { history: { ms: 10_000, tape } });
    m.sync(1000);
    m.sync(1100);
    m.rebase();
    m.sync(5000);
    expect(m.played).toBe(100);
    m.seek(m.now - 80);
    expect(m.played).toBe(100);
    m.sync(5030);
    expect(m.played).toBe(130);
    m.seek(m.now + 500);
    m.sync(5040);
    expect(m.played).toBe(140);
  });

  it('counts for every mix on a transport, each by its own maxDt', () => {
    const t = transport();
    const a = mix<object, { x: number }>(K, { transport: t, name: 'a' });
    const b = mix<object, { x: number }>(K, { transport: t, name: 'b', maxDt: 30 });
    t.sync(1000);
    t.sync(1100);
    expect([a.played, b.played]).toEqual([100, 30]);
  });
});

it.each([undefined, 50])('does not credit a replayed seek jump with maxDt %s', (maxDt) => {
  const t = transport({ history: { ms: 1000, tape }, seek: 'jump' });
  const m = mix<object, { x: number }>(K, { transport: t, maxDt });
  t.sync(0);
  t.sync(100);
  t.rate = 0;
  t.sync(120);
  const frame = t.seq;
  t.seek(300);
  t.seek({ frame });
  const before = m.played;
  t.sync(140);
  expect(t.now).toBe(300);
  expect(m.played - before).toBe(0);
});

it('credits a host-joined mix from the recorded join on replay', () => {
  const t = transport({ history: { ms: 1000, tape } });
  t.sync(0);
  t.sync(100);
  const m = mix<object, { x: number }>(K, { transport: t });
  t.sync(200);
  t.seek(0);
  const before = m.played;
  t.sync(250);
  expect(t.has(m)).toBe(false);
  expect(m.played).toBe(before);
  t.sync(325);
  expect(t.has(m)).toBe(true);
  expect(m.played - before).toBe(25);
});

describe('mix.playedSince', () => {
  const capped = 1000 / 60;

  it('gives each step as it was, where a difference of two totals misses it', () => {
    const m = mix<object, { x: number }>(K, { maxDt: capped });
    m.sync(0);
    let missed = 0;
    for (let f = 1; f <= 1000; f++) {
      const was = m.played;
      m.sync(f * 20);
      expect(m.playedSince(was)).toEqual([capped]);
      if (m.played - was !== capped) missed++;
    }
    expect(missed).toBeGreaterThan(0);
  });

  it('gives every sync since, oldest first, and none that played nothing', () => {
    const m = mix<object, { x: number }>(K, { maxDt: 50 });
    expect(m.playedSince(0)).toEqual([]);
    m.sync(0);
    m.sync(10);
    const was = m.played;
    m.sync(30);
    m.sync(30);
    m.rate = 0;
    m.sync(60);
    m.rate = 0.5;
    m.sync(100);
    m.sync(1100);
    expect(m.playedSince(was)).toEqual([20, 20, 50]);
    expect(m.playedSince(0)).toEqual([10, 20, 20, 50]);
    expect(m.playedSince(m.played)).toEqual([]);
  });

  it('gives the rest of a step for a total partway through it', () => {
    const m = mix<object, { x: number }>(K);
    m.sync(0);
    m.sync(10);
    m.sync(30);
    expect(m.playedSince(4)).toEqual([6, 20]);
    expect(m.playedSince(15)).toEqual([15]);
  });

  it('adds nothing for a seek either way or a rebase, and keeps what played before one', () => {
    const m = mix<object, { x: number }>(K, { history: { ms: 10_000, tape } });
    m.sync(0);
    m.sync(100);
    m.seek(40);
    expect(m.playedSince(0)).toEqual([100]);
    m.sync(110);
    m.seek(m.now + 500);
    m.sync(130);
    m.rebase();
    m.sync(5000);
    m.sync(5005);
    expect(m.playedSince(0)).toEqual([100, 10, 20, 5]);
  });

  it('is not changed by a read ahead or back', () => {
    const m = mix<object, { x: number }>(K, { history: { ms: 10_000, tape } });
    m.sync(0);
    m.sync(100);
    m.project(500).probe({});
    m.project(50).probe({});
    expect(m.playedSince(0)).toEqual([100]);
  });

  it('gives each mix on a transport its own cap, and one dropped what it had', () => {
    const t = transport();
    const a = mix<object, { x: number }>(K, { transport: t, name: 'a' });
    const b = mix<object, { x: number }>(K, { transport: t, name: 'b', maxDt: 30 });
    t.sync(0);
    t.sync(100);
    t.drop(b);
    t.sync(120);
    expect([a.playedSince(0), b.playedSince(0)]).toEqual([[100, 20], [30]]);
  });

  it('gives what played before the last 256 steps as one', () => {
    const m = mix<object, { x: number }>(K);
    m.sync(0);
    for (let f = 1; f <= 600; f++) m.sync(f);
    const all = m.playedSince(0);
    expect(all).toEqual([344, ...Array(256).fill(1)]);
    expect(m.playedSince(343)).toEqual(Array(257).fill(1));
    expect(m.playedSince(344)).toHaveLength(256);
    expect(m.playedSince(598)).toEqual([1, 1]);
  });

  it('refuses a total played never read', () => {
    const m = mix<object, { x: number }>(K);
    m.sync(0);
    m.sync(10);
    for (const total of [-1, 11, Number.NaN])
      expect(() => m.playedSince(total)).toThrow(/^blits: playedSince total must be/);
  });
});
