import { kit, mix } from '@msb235/blits';
import { describe, expect, it } from 'vitest';
import { Carry } from '../src/carry.js';
import { channels, drive, type Emission } from '../src/index.js';
import { hold, type Spot, system } from './fixtures.js';

const K = kit<Emission>(channels);
const a: Spot = { id: 'a' };

/** A double as an exact fraction over 2^80, which holds every number these tests use. */
const exact = (x: number): bigint => BigInt(x * 2 ** 80);

/**
 * Runs `frames` frames `dt` ms apart at a constant `rate`, and counts the frames whose running total
 * differs from the whole particles owed for the mix time since the first write, worked exactly.
 */
function drift(rate: number, dt: number, frames: number, offset = 0) {
  const m = mix<Spot, Emission>(K);
  const s = system();
  m.cue({ patch: hold({ rate }), subjects: [a] });
  const q = drive(m, { kit: K });
  q.attach(a, s, { at: [0, 0, 0] });
  m.sync(offset);
  q.write();
  const start = exact(m.now);
  const r = exact(rate);
  let early = 0;
  let late = 0;
  for (let f = 1; f <= frames; f++) {
    m.sync(offset + f * dt);
    q.write();
    const owed = Number((r * (exact(m.now) - start)) / (1000n * 2n ** 160n));
    if (s.particleNum > owed) early++;
    if (s.particleNum < owed) late++;
  }
  return { early, late, total: s.particleNum };
}

describe('the carry', () => {
  it('emits on the frame an exact accumulator does, at 60 fps and 4 a second', () => {
    expect(drift(4, 1000 / 60, 1200)).toEqual({ early: 0, late: 0, total: 80 });
  });

  it('emits on the frame an exact accumulator does, at 144 fps and 7 a second', () => {
    expect(drift(7, 1000 / 144, 1440)).toEqual({ early: 0, late: 0, total: 70 });
  });

  it('stays exact at fractional rates, odd frame times, and a clock far from 0', () => {
    expect(drift(2.5, 16, 1000)).toEqual({ early: 0, late: 0, total: 40 });
    expect(drift(0.1, 1000 / 59.94, 6000, 3_600_000)).toMatchObject({ early: 0, late: 0 });
    expect(drift(13.75, 1000 / 75, 3000, 12_345.678)).toMatchObject({ early: 0, late: 0 });
  });

  it('owes from when it was made, on a mix that was already playing', () => {
    const m = mix<Spot, Emission>(K);
    m.cue({ patch: hold({ rate: 3 }), subjects: [a] });
    m.sync(0);
    m.sync(500);
    const q = drive(m, { kit: K });
    q.attach(a, system(), { at: [0, 0, 0] });
    m.sync(1500);
    expect(q.write().get(a)).toBe(3);
  });

  it('owes nothing for a hair under a whole particle', () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    m.cue({ patch: hold({ rate: 1 }), subjects: [a] });
    const q = drive(m, { kit: K });
    q.attach(a, s, { at: [0, 0, 0] });
    m.sync(0);
    q.write();
    m.sync(1000 - 5e-7);
    q.write();
    expect(s.particleNum).toBe(0);
    m.sync(1000);
    q.write();
    expect(s.particleNum).toBe(1);
  });
});

it.each([1e305, 2 ** 53])('recovers after an unsafe finite rate of %s', (unsafe) => {
  const m = mix<Spot, Emission>(K);
  const q = drive(m, { kit: K });
  const s = system();
  let rate = unsafe;
  q.attach(a, s, { at: [0, 0, 0], rate: () => rate });
  m.sync(0);
  m.sync(1000);
  expect(() => q.write()).toThrow(/safe integer/);
  rate = 1000;
  m.sync(1001);
  expect(q.write().get(a)).toBe(1);
});

it('can add a representable product even when splitting an operand would overflow', () => {
  const carry = new Carry();
  carry.add(2 ** 1000, 0, 2 ** -1000);
  expect(carry.take()).toBe(0);
  carry.add(999, 0, 1);
  expect(carry.take()).toBe(1);
});

it('emits one particle when a split interval ends at a full second', () => {
  for (const times of [
    [0, 0.1, 1000],
    [0, 1000],
  ]) {
    const m = mix<Spot, Emission>(K);
    const s = system();
    const q = drive(m, { kit: K });
    q.attach(a, s, { at: [0, 0, 0], rate: 1 });
    for (const time of times) {
      m.sync(time);
      q.write();
    }
    expect(s.particleNum).toBe(1);
  }
});
