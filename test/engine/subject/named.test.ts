import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { Named, Recent } from '../../../src/engine/subject/named.js';
import { VoiceHandle } from '../../../src/engine/voice/handle.js';
import { patch } from '../../../src/values/motion/patch.js';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

describe('Named', () => {
  for (const [shape, of] of [
    ['an array', (xs: number[]) => xs],
    ['an iterable', (xs: number[]) => new Set(xs).values()],
  ] as const) {
    for (const n of [1, 8, 9, 40]) {
      it(`names ${n} distinct subjects from ${shape}, each with its stagger answer`, () => {
        const named = new Named(of(range(n)), (s) => s * 10);
        expect(named.list).toEqual(range(n));
        for (const s of range(n)) {
          expect(named.has(s)).toBe(true);
          expect(named.delayOf(s)).toBe(s * 10);
        }
        expect(named.has(n)).toBe(false);
        expect(named.delayOf(n)).toBeUndefined();
        expect(named.latest).toBe((n - 1) * 10);
      });
    }
  }

  for (const n of [5, 30]) {
    it(`keeps a subject named twice in ${n} once, at its first place`, () => {
      const subjects = [...range(n), 2, 0, ...range(n)];
      const asked: number[] = [];
      const named = new Named(subjects, (s) => {
        asked.push(s);
        return s + 1;
      });
      expect(named.list).toEqual(range(n));
      expect(asked).toEqual(range(n));
      expect(named.delayOf(2)).toBe(3);
    });
  }

  it('finds NaN as includes does, in a short list and a long one', () => {
    for (const n of [3, 20]) {
      const named = new Named([...range(n - 1), Number.NaN], () => 7);
      expect(named.has(Number.NaN)).toBe(true);
      expect(named.delayOf(Number.NaN)).toBe(7);
    }
  });

  it('has no delays without a stagger', () => {
    const named = new Named(range(20));
    expect(named.ordered).toBeNull();
    expect(named.delayOf(3)).toBeUndefined();
    expect(named.has(3)).toBe(true);
  });

  describe('sharing a long list with one recently named', () => {
    const subjects = range(2000).map((i) => ({ i }));

    it('shares the list of an equal one, each voice asking its own stagger', () => {
      const recent = new Recent<{ i: number }>();
      const a = new Named(subjects, (s) => s.i, recent);
      const b = new Named(subjects.slice(), (s) => s.i * 2, recent);
      expect(b.list).toBe(a.list);
      expect(b.has(subjects[7] as { i: number })).toBe(true);
      expect(b.has({ i: 7 })).toBe(false);
      expect(a.delayOf(subjects[7] as { i: number })).toBe(7);
      expect(b.delayOf(subjects[7] as { i: number })).toBe(14);
      expect(b.latest).toBe(3998);
    });

    it('builds its own where one subject differs, or one is named twice', () => {
      const recent = new Recent<{ i: number }>();
      const a = new Named(subjects, undefined, recent);
      const other = subjects.slice();
      const stranger = { i: -1 };
      other[1500] = stranger;
      const b = new Named(other, undefined, recent);
      expect(b.list).not.toBe(a.list);
      expect(b.has(stranger)).toBe(true);
      expect(b.has(subjects[1500] as { i: number })).toBe(false);
      const twice = subjects.slice();
      twice[1999] = subjects[0] as { i: number };
      const c = new Named(twice, undefined, recent);
      expect(c.list).not.toBe(a.list);
      expect(c.size).toBe(1999);
    });

    it('builds its own where the array was changed in place since', () => {
      const recent = new Recent<{ i: number }>();
      const given = subjects.slice();
      const a = new Named(given, undefined, recent);
      const moved = { i: 5000 };
      given[3] = moved;
      const b = new Named(given, undefined, recent);
      expect(b.list).not.toBe(a.list);
      expect(b.has(moved)).toBe(true);
      expect(a.has(moved)).toBe(false);
    });
  });

  it('reads two voices of a mix naming the same long list, each by its own stagger', () => {
    const cells = range(2000).map((i) => ({ i }));
    const m = mix<{ i: number }, { x: number }>(kit({ x: sum() }));
    m.sync(0);
    const ramp = patch(100, (ph) => ({ x: ph }), { writes: ['x'] });
    m.cue({ patch: ramp, subjects: cells, stagger: (c) => (c.i % 2) * 50 });
    m.cue({ patch: ramp, subjects: cells.slice(), stagger: (c) => (c.i % 3) * 25 });
    m.sync(50);
    const out = { x: 0 };
    for (const i of [0, 1, 2, 3, 1999]) {
      m.probe(cells[i] as { i: number }, out);
      const a = Math.max(0, 50 - (i % 2) * 50) / 100;
      const b = Math.max(0, 50 - (i % 3) * 25) / 100;
      expect(out.x).toBeCloseTo(a + b, 9);
    }
  });

  it("never changes one voice's shared list through another's fades, drops, end or its caller's array", () => {
    type Cell = { i: number };
    const cells = range(2000).map((i) => ({ i }));
    const m = mix<Cell, { x: number }>(kit({ x: sum() }), {
      history: { ms: 5000, every: 50, tape },
    });
    m.sync(0);
    const ramp = patch(100, (ph) => ({ x: ph }), { writes: ['x'] });
    const given = cells.slice();
    const a = m.cue({ patch: ramp, subjects: given, stagger: (c) => c.i % 7 });
    const b = m.cue({ patch: ramp, subjects: cells.slice(), loop: true });
    const listOf = (h: unknown) =>
      (VoiceHandle.voiceOf(h as VoiceHandle<Cell, { x: number }>)?.named as Named<Cell>)?.list;
    const shared = listOf(b);
    expect(listOf(a)).toBe(shared);
    const before = shared.slice();
    const out = { x: 0 };
    m.sync(16);
    for (const c of cells) m.probe(c, out);
    a.fade({ subject: cells[3] as Cell, over: 0 });
    a.fade({ subject: cells[1999] as Cell, over: 10 });
    m.drop(cells[5] as Cell);
    given[7] = { i: -7 };
    given.length = 10;
    m.sync(40);
    for (const c of cells) m.probe(c, out);
    a.fade({ over: 0 });
    m.sync(200);
    for (const c of cells) m.probe(c, out);
    m.seek(16);
    m.sync(250);
    expect(shared).toEqual(before);
    expect(listOf(b)).toBe(shared);
    const named = VoiceHandle.voiceOf(b as VoiceHandle<Cell, { x: number }>)?.named as Named<Cell>;
    for (const c of [cells[3], cells[5], cells[7], cells[1999]] as Cell[])
      expect(named.has(c)).toBe(true);
  });
});

it('reads an array through its own iterator and makes an ordinary list', () => {
  class Subjects extends Array<string> {
    override slice(): never {
      throw new Error('the cue should not call slice');
    }
    override [Symbol.iterator](): ArrayIterator<string> {
      return ['actually named'].values();
    }
  }
  const subjects = new Subjects();
  subjects.push('unused');
  const named = new Named(subjects, (s) => s.length);
  expect(named.list).toEqual(['actually named']);
  expect(named.delayOf('actually named')).toBe(14);
  expect(named.has('unused')).toBe(false);
});

it('reads each getter once when it makes a long list and its index', () => {
  const subjects = range(9).map((id) => ({ id }));
  let count = 0;
  Object.defineProperty(subjects, '0', { get: () => ({ id: ++count * 10 }) });
  const named = new Named(subjects, (s) => s.id);
  const first = named.list[0] as { id: number };
  expect(count).toBe(1);
  expect(named.has(first)).toBe(true);
  expect(named.delayOf(first)).toBe(10);
});

it('shares lists only if stagger sees the same sign of zero', () => {
  const recent = new Recent<number>();
  const first = new Named([-0, ...range(1025).slice(1)], undefined, recent);
  const second = new Named(range(1025), (s) => (Object.is(s, -0) ? 7 : 13), recent);
  expect(second.list).not.toBe(first.list);
  expect(second.delayOf(0)).toBe(13);
});
