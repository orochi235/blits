import { describe, expect, it } from 'vitest';
import { Filed, type Filer, Group } from '../../../../src/engine/voice/gone/filed.js';
import { mixerOf } from '../../../../src/gpu/engine.js';
import { keys, kit, mix, sum } from '../../../../src/index.js';

interface V extends Filer<number> {
  readonly named: { readonly list: readonly number[]; has(subject: number): boolean };
}

/** How many times any voice's `has` has been asked. */
let asked = 0;

const voice = (id: number, list: readonly number[]): V => {
  const set = new Set(list);
  return {
    id,
    named: {
      list,
      has: (s: number) => {
        asked++;
        return set.has(s);
      },
    },
  };
};

const range = (n: number, from = 0) => Array.from({ length: n }, (_, i) => from + i);

/** Dead groups still listed. */
const dead = (f: Filed<number, V>) => (f as unknown as { dead: unknown[] }).dead.length;

/** Sweeps until no dead group is left to take off. */
const settle = (f: Filed<number, V>) => {
  for (let i = 0; dead(f) > 0; i++) {
    f.sweep();
    expect(i).toBeLessThan(100);
  }
};

/** What the index holds under a subject, groups as they are. */
const raw = (f: Filed<number, V>, s: number) =>
  (f as unknown as { lists: { get(s: number): unknown[] | undefined } }).lists.get(s);

/** The group one voice belongs to in this index. */
const groupOf = (f: Filed<number, V>, v: V) =>
  (f as unknown as { membership: WeakMap<V, Group<V>> }).membership.get(v);

describe('Filed', () => {
  it('lists each subject’s voices in voice order, few or many named alike', () => {
    const f = new Filed<number, V>();
    const many = range(2000);
    const a = voice(1, [1, 2]);
    const b = voice(2, many);
    const c = voice(3, [2, 3]);
    const d = voice(4, many.slice());
    for (const v of [d, a, c, b]) f.file(v);
    expect(f.get(2)).toEqual([a, b, c, d]);
    expect(f.get(1999)).toEqual([b, d]);
    expect(groupOf(f, b)).toBe(groupOf(f, d));
    expect(groupOf(f, b)).toBeInstanceOf(Group);
    f.unfile(b);
    f.unfile(a);
    expect(f.get(2)).toEqual([c, d]);
    expect(f.get(1)).toEqual([d]);
    f.unfile(d);
    expect(f.get(1)).toBeUndefined();
    expect(f.get(3)).toEqual([c]);
  });

  it('files voices naming different lists of many apart', () => {
    const f = new Filed<number, V>();
    const a = voice(1, range(2000));
    const b = voice(2, range(2000, 1000));
    f.file(a);
    f.file(b);
    expect(groupOf(f, a)).not.toBe(groupOf(f, b));
    expect(f.get(1500)).toEqual([a, b]);
    expect(f.get(500)).toEqual([a]);
    expect(f.get(2500)).toEqual([b]);
  });

  it('takes a dead group off its subjects a share at a time, sync by sync', () => {
    const f = new Filed<number, V>();
    const a = voice(1, range(100_000));
    const b = voice(2, [7]);
    f.file(a);
    f.file(b);
    for (let s = 0; s < 100_000; s++) f.get(s);
    f.unfile(a);
    expect(f.get(7)).toEqual([b]);
    expect(f.get(8)).toBeUndefined();
    let sweeps = 0;
    while (dead(f) > 0) {
      f.sweep();
      sweeps++;
      expect(sweeps).toBeLessThan(30);
    }
    expect(sweeps).toBeGreaterThan(1);
    expect(raw(f, 8)).toBeUndefined();
    expect(raw(f, 7)).toEqual([b]);
  });

  it('lets a voice naming a dead group’s list join it before the sweep begins, and not after', () => {
    const f = new Filed<number, V>();
    const list = range(3000);
    const a = voice(1, list);
    f.file(a);
    f.unfile(a);
    const b = voice(2, list.slice());
    f.file(b);
    const g = groupOf(f, b);
    expect(g).not.toBeNull();
    expect(dead(f)).toBe(0);
    f.unfile(b);
    f.sweep();
    const c = voice(3, list);
    f.file(c);
    expect(groupOf(f, c)).not.toBe(g);
    settle(f);
    expect(f.get(0)).toEqual([c]);
    expect(f.get(2999)).toEqual([c]);
    expect(raw(f, 2999)).toEqual([groupOf(f, c)]);
  });
});

describe('Filed listing a long list where get asks', () => {
  it('lists a long group under a subject only once get asks for it, in voice order', () => {
    const f = new Filed<number, V>();
    const a = voice(2, range(20_000));
    const b = voice(1, [5]);
    const c = voice(3, [5]);
    for (const v of [a, b, c]) f.file(v);
    f.sweep();
    expect(raw(f, 19_999)).toBeUndefined();
    expect(f.get(5)).toEqual([b, a, c]);
    expect(raw(f, 5)).toEqual([b, c, groupOf(f, a)]);
    expect(f.get(19_999)).toEqual([a]);
    expect(raw(f, 19_999)).toEqual([groupOf(f, a)]);
    expect(raw(f, 0)).toBeUndefined();
    expect(f.get(20_000)).toBeUndefined();
    expect(raw(f, 20_000)).toBeUndefined();
    const d = voice(4, range(20_000));
    f.file(d);
    expect(groupOf(f, d)).toBe(groupOf(f, a));
    expect(f.get(19_999)).toEqual([a, d]);
    expect(f.get(5)).toEqual([b, a, c, d]);
    expect(raw(f, 19_999)).toEqual([groupOf(f, a)]);
  });

  it('asks a subject’s long groups once, and later only those made since', () => {
    const f = new Filed<number, V>();
    const many = range(12, 1).map((id) => voice(id, range(10_000, (id - 1) * 5000)));
    for (const v of many) f.file(v);
    asked = 0;
    expect(f.get(12_000)).toEqual([many[1], many[2]]);
    expect(asked).toBe(12);
    asked = 0;
    expect(f.get(12_000)).toEqual([many[1], many[2]]);
    expect(f.get(12_000)).toEqual([many[1], many[2]]);
    expect(asked).toBe(0);
    const late = voice(20, range(9000, 10_000));
    f.file(late);
    expect(f.get(12_000)).toEqual([many[1], many[2], late]);
    expect(asked).toBe(1);
    expect(raw(f, 12_000)).toEqual([
      groupOf(f, many[1] as V),
      groupOf(f, many[2] as V),
      groupOf(f, late),
    ]);
    f.unfile(many[1] as V);
    asked = 0;
    expect(f.get(12_000)).toEqual([many[2], late]);
    expect(asked).toBe(0);
  });

  it('lists each live long group once after the newest one naming a subject is swept off it', () => {
    const f = new Filed<number, V>();
    const a = voice(1, range(20_000));
    const b = voice(2, range(20_000, 10));
    const c = voice(3, range(20_000, 20));
    for (const v of [a, b, c]) f.file(v);
    expect(f.get(100)).toEqual([a, b, c]);
    f.unfile(c);
    settle(f);
    expect(raw(f, 100)).toEqual([groupOf(f, a), groupOf(f, b)]);
    asked = 0;
    expect(f.get(100)).toEqual([a, b]);
    expect(f.get(100)).toEqual([a, b]);
    expect(raw(f, 100)).toEqual([groupOf(f, a), groupOf(f, b)]);
    expect(asked).toBe(0);
    const d = voice(4, range(20_000, 30));
    f.file(d);
    expect(f.get(100)).toEqual([a, b, d]);
    expect(raw(f, 100)).toEqual([groupOf(f, a), groupOf(f, b), groupOf(f, d)]);
  });

  it('forgets a long group get never listed the moment its last voice leaves', () => {
    const f = new Filed<number, V>();
    const list = range(10_000);
    const a = voice(1, list);
    const b = voice(2, list.slice());
    f.file(a);
    f.file(b);
    expect(groupOf(f, b)).toBe(groupOf(f, a));
    f.unfile(a);
    f.unfile(b);
    expect(dead(f)).toBe(0);
    expect(f.get(9999)).toBeUndefined();
  });

  it('takes a dead long group off where get listed it, and never lets a voice join it again', () => {
    const f = new Filed<number, V>();
    const list = range(20_000);
    const a = voice(1, list);
    f.file(a);
    expect(f.get(0)).toEqual([a]);
    const g = groupOf(f, a);
    f.unfile(a);
    expect(f.get(0)).toBeUndefined();
    expect(dead(f)).toBe(1);
    const b = voice(2, list);
    f.file(b);
    expect(groupOf(f, b)).not.toBe(g);
    expect(f.get(0)).toEqual([b]);
    expect(f.get(19_999)).toEqual([b]);
    settle(f);
    expect(raw(f, 0)).toEqual([groupOf(f, b)]);
    expect(raw(f, 1)).toBeUndefined();
  });
});

describe('voices naming many subjects leaving the mix', () => {
  it('read as they did when taken off every subject at once', () => {
    const n = 5000;
    const cells = Array.from({ length: n }, (_, i) => ({ i }));
    const m = mix(kit({ x: sum() }), { name: 'filed' });
    m.sync(0);
    const ramp = (ms: number, to: number) =>
      keys(ms, [
        { at: 0, delta: { x: 0 } },
        { at: 1, delta: { x: to } },
      ]);
    m.cue({ patch: ramp(100, 4), subjects: cells });
    m.cue({ patch: ramp(1000, 10), subjects: cells });
    m.cue({ patch: ramp(100, 2), subjects: cells.slice(0, 3000) });
    m.sync(50);
    expect(m.probe(cells[3] as { i: number }).x).toBeCloseTo(2 + 0.5 + 1);
    expect(m.probe(cells[4000] as { i: number }).x).toBeCloseTo(2 + 0.5);
    m.sync(200);
    expect(m.probe(cells[3] as { i: number }).x).toBeCloseTo(2);
    const named = mixerOf(m).named;
    expect(named.get(cells[3] as { i: number })?.length).toBe(1);
    expect(named.get(cells[4000] as { i: number })?.length).toBe(1);
    m.sync(1200);
    let syncs = 0;
    while ((named as unknown as { dead: unknown[] }).dead.length > 0) {
      m.sync(1200 + ++syncs);
      expect(syncs).toBeLessThan(20);
    }
    expect(named.get(cells[0] as { i: number })).toBeUndefined();
    expect(m.probe(cells[0] as { i: number }).x).toBe(0);
  });
});

describe('Filed in two indices', () => {
  it('removes a wide voice from the index that unfiles it', () => {
    const named = new Filed<number, V>();
    const gone = new Filed<number, V>();
    const a = voice(1, range(2000));
    named.file(a);
    gone.file(a);
    gone.unfile(a);
    settle(gone);
    expect(named.get(5)).toEqual([a]);
    expect(gone.get(5)).toBeUndefined();
  });
});

describe('Filed, between syncs', () => {
  it('lists a few-subject voice in id order, whatever order it is filed in', () => {
    const f = new Filed<number, V>();
    const b = voice(2, [1, 2]);
    const a = voice(1, [1]);
    const c = voice(3, [1]);
    for (const v of [b, c, a]) f.file(v);
    expect(f.get(1)).toEqual([a, b, c]);
  });

  it('lets go of what it noted of a value no voice names once it is forgotten', () => {
    const f = new Filed<number, V>();
    f.file(voice(1, range(5000)));
    const seen = (f as unknown as { seen: { get(s: number): number | undefined } }).seen;
    expect(f.get(99_999)).toBeUndefined();
    expect(seen.get(99_999)).toBeDefined();
    f.forget(99_999);
    expect(seen.get(99_999)).toBeUndefined();
    f.forget(3);
    expect(f.get(3)).toHaveLength(1);
  });
});

it('drops the full named list and sweeps only registered subjects of a long group', () => {
  const f = new Filed<number, V>();
  const v = voice(1, range(20_000));
  f.file(v);
  expect(f.get(19_999)).toEqual([v]);
  const group = groupOf(f, v);
  f.unfile(v);
  expect(group?.list).toHaveLength(0);
  f.sweep();
  expect(dead(f)).toBe(0);
  expect(raw(f, 19_999)).toBeUndefined();
});

it('reuses an exact wide list beyond the newest comparison candidates', () => {
  const f = new Filed<number, V>();
  const voices = range(9).map((id) => voice(id, range(5000, id * 5000)));
  for (const v of voices) f.file(v);
  const fifth = voices[4] as V;
  const copy = voice(10, fifth.named.list);
  f.file(copy);
  expect(groupOf(f, copy)).toBe(groupOf(f, fifth));
});

it('coalesces equal wide lists containing NaN', () => {
  const f = new Filed<number, V>();
  const list = [NaN, ...range(4096)];
  const a = voice(1, list);
  const b = voice(2, [...list]);
  f.file(a);
  f.file(b);
  expect(groupOf(f, a)).toBe(groupOf(f, b));
  expect(f.get(NaN)).toEqual([a, b]);
});

it('preserves narrow voice order when the group between them is swept', () => {
  const f = new Filed<number, V>();
  const a = voice(3, [0]);
  const group = voice(2, range(1024));
  const b = voice(1, [0]);
  for (const v of [a, group, b]) f.file(v);
  f.unfile(group);
  f.sweep();
  expect(f.get(0)).toEqual([b, a]);
});

it('compacts all dead overlaps when visiting their shared subject', () => {
  const f = new Filed<number, V>();
  const shared = range(1023);
  const group = Array.from({ length: 64 }, (_, i) => voice(i + 1, [...shared, 2000 + i]));
  for (const v of group) f.file(v);
  expect(raw(f, 0)).toHaveLength(group.length);
  for (const v of group) f.unfile(v);
  f.sweep();
  expect(f.get(0)).toBeUndefined();
  expect(raw(f, 0)?.length ?? 0).toBe(0);
  expect(dead(f)).toBeGreaterThan(0);
  settle(f);
  expect(dead(f)).toBe(0);
  expect(f.get(2000)).toBeUndefined();
});
