import { expect, it } from 'vitest';
import { fadeInAt } from '../../../src/engine/time/clock.js';
import {
  climbedBy,
  pairsOf,
  type Stalls,
  stalled,
  stallsOf,
  stoodIn,
} from '../../../src/engine/time/stalls.js';

it('keeps the fade-in still across a backdated rise that overlaps earlier stalls', () => {
  const before = stallsOf([100, 200, 220, 250]);
  const stalls = stalled(before, 50, 300);
  expect(pairsOf(stalls)).toEqual([50, 300]);
  expect(fadeInAt(1000, null, undefined, 300, 0, stalls)).toBe(0.05);
  expect(pairsOf(before)).toEqual([100, 200, 220, 250]);
});

it('leaves each earlier copy the stretches it had, on whichever branch the next is added', () => {
  const first = stallsOf([0, 10]);
  const one = stalled(first, 20, 30);
  const other = stalled(first, 25, 45);
  expect(pairsOf(first)).toEqual([0, 10]);
  expect(pairsOf(one)).toEqual([0, 10, 20, 30]);
  expect(pairsOf(other)).toEqual([0, 10, 25, 45]);
  expect(stoodIn(other as Stalls, 0, 100)).toBe(30);
});

it('finds how long a fade in stood, and when it is done, as adding up every stretch does', () => {
  const pairs: number[] = [];
  for (let i = 0; i < 30; i++) pairs.push(i * 10 + (i % 4), i * 10 + 5 + (i % 3));
  const stalls = stallsOf(pairs) as Stalls;
  const stood = (from: number, to: number) => {
    let sum = 0;
    for (let t = from; t < to; t++)
      if (pairs.some((a, i) => i % 2 === 0 && t >= a && t < (pairs[i + 1] as number))) sum++;
    return sum;
  };
  for (let from = -3; from < 310; from += 7)
    for (let to = from; to < 320; to += 11) {
      expect(stoodIn(stalls, from, to)).toBe(stood(from, to));
      const done = climbedBy(stalls, from, 40);
      expect(done - from - stood(from, done)).toBe(40);
    }
});

it('reads a weight past thousands of stretches without walking them', () => {
  let stalls: Stalls | null = null;
  for (let i = 0; i < 4096; i++) stalls = stalled(stalls, i * 10, i * 10 + 5);
  const { list, n } = stalls as Stalls;
  let reads = 0;
  const counted = new Proxy(list, {
    get(of, key) {
      reads++;
      return Reflect.get(of, key);
    },
  });
  expect(stoodIn({ list: counted, n }, 0, 1e6)).toBe(4096 * 5);
  expect(stoodIn({ list: counted, n }, 12_000, 25_000)).toBe(1300 * 5);
  expect(reads).toBeLessThan(80);
});

it('coalesces adjacent stalls without changing earlier snapshots', () => {
  const first = stalled(null, 10, 20) as Stalls;
  const joined = stalled(first, 20, 30) as Stalls;
  expect(joined.list).toEqual([10, 30, 20]);
  expect(stoodIn(first, 15, 25)).toBe(5);
  expect(stoodIn(joined, 15, 25)).toBe(10);
});
