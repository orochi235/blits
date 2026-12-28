import { describe, expect, it } from 'vitest';
import { Frames } from '../../../../src/engine/history/frames.js';
import { Leavings } from '../../../../src/engine/history/seek/leavings.js';
import type { Left } from '../../../../src/engine/subject/subject.js';
import { wholeRecord } from '../../../../src/engine/voice/records/record.js';

const a = { id: 'a' };
const b = { id: 'b' };
const left = (subject: unknown, at: number, seq: number, sync = false): Left<unknown> => ({
  subject,
  at,
  seq,
  sync,
  held: wholeRecord(null, true, undefined),
  ramp: null,
  parted: null,
});

describe('the records subjects left a voice with', () => {
  it('finds a subject’s first leaving after a cut, among its own', () => {
    const entries = [left(a, 10, 1), left(b, 20, 2), left(a, 30, 3), left('k', 30, 3)];
    const l = Leavings.from(entries) as Leavings<unknown>;
    expect(l.at(a, { seq: 0, strict: false })).toBe(entries[0]?.held);
    expect(l.at(a, { seq: 1, strict: false })).toBe(entries[2]?.held);
    expect(l.at(a, { seq: 3, strict: false })).toBeUndefined();
    expect(l.at(b, { seq: 1, strict: false })).toBe(entries[1]?.held);
    expect(l.at('k', { seq: 2, strict: false })).toBe(entries[3]?.held);
    expect(l.at({}, { seq: 0, strict: false })).toBeUndefined();
    expect(l.of(a)).toEqual([entries[0], entries[2]]);
  });

  it('does not restore an unread subject’s negative record from a fade after the frame read', () => {
    const record = wholeRecord(null, false, undefined);
    const entry = { ...left(a, 10, 1), held: record, parted: { at: 10, seq: 1, ramp: undefined } };
    const leaving = Leavings.from([entry]);
    expect(leaving?.at(a, { seq: 1, strict: true })).toBeNull();
  });

  it('lets go of what left before a reach, from the front, and hands each on', () => {
    const entries = Array.from({ length: 100 }, (_, i) => left(i % 2 === 0 ? a : b, i, i));
    const l = Leavings.from(entries) as Leavings<unknown>;
    const out: Left<unknown>[] = [];
    l.expire(70, (e) => out.push(e));
    expect(out).toEqual(entries.slice(0, 70));
    expect(l.all()).toEqual(entries.slice(70));
    expect(l.of(a)).toEqual(entries.slice(70).filter((e) => e.subject === a));
    expect(l.at(b, { seq: 0, strict: false })).toBe(entries[71]?.held);
    l.push(left(a, 100, 100));
    expect(l.all().length).toBe(31);
    // Before the first sync a mix's time is NaN, and nothing is kept past it.
    l.expire(Number.NaN, null);
    expect(l.all()).toEqual([]);
    expect(l.of(a)).toEqual([]);
  });

  it('is null for no entries', () => {
    expect(Leavings.from([])).toBeNull();
  });
});

it('retries a partial eviction at the leaving that failed to page', () => {
  const first = left(a, 10, 1);
  const second = left(b, 20, 2);
  const l = Leavings.from([first, second]) as Leavings<unknown>;
  const out: Left<unknown>[] = [];
  expect(() =>
    l.expire(3, (entry) => {
      if (entry === second) throw new Error('paging failed');
      out.push(entry);
    }),
  ).toThrow('paging failed');
  expect(l.of(a)).toEqual([]);
  expect(l.all()).toEqual([second]);
  l.expire(3, (entry) => out.push(entry));
  expect(out).toEqual([first, second]);
  expect(l.empty).toBe(true);
});

it('retires leavings in frame gaps without losing the state of earlier frames', () => {
  const entries = [
    left(a, 10, 1),
    left(a, 100, 4),
    left(b, 0, 4),
    left(a, 100, 5),
    left(b, 100, 6),
  ];
  for (const [i, met] of [0, 2, 4, 5, 6].entries()) {
    const held = entries[i]?.held;
    if (held !== null && held !== undefined) held.metSeq = met;
  }
  const l = Leavings.from(entries) as Leavings<unknown>;
  const frames = new Frames();
  frames.set([2, 6].map((seq) => ({ seq, at: 100, u: seq, k: 0, end: 0 })));
  const listed: Left<unknown>[] = [];
  l.outgoing(2, frames, (e) => listed.push(e));
  expect(listed).toEqual([entries[0], entries[2], entries[3]]);
  const out: Left<unknown>[] = [];
  const collect = (e: Left<unknown>) => out.push(e);
  expect(() =>
    l.expire(
      2,
      (entry) => {
        if (entry === entries[3]) throw new Error('paging failed');
        collect(entry);
      },
      frames,
    ),
  ).toThrow('paging failed');
  expect(l.all()).toEqual([entries[1], entries[3], entries[4]]);
  expect(l.of(a)).toEqual([entries[1], entries[3]]);
  expect(l.of(b)).toEqual([entries[4]]);
  l.expire(2, collect, frames);
  expect(out).toEqual(listed);
  expect(l.all()).toEqual([entries[1], entries[4]]);
});
