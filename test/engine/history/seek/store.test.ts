import { describe, expect, it } from 'vitest';
import { Masked } from '../../../../src/engine/history/seek/masked.js';
import { Along, Filled, type Stand, Store } from '../../../../src/engine/history/seek/store.js';

describe('Store', () => {
  it('holds one id, then many, finding each through the move to a map', () => {
    const s = new Store<number, string>();
    s.set(7, 'a');
    expect(s.get(7)).toBe('a');
    s.set(7, 'b');
    expect(s.get(7)).toBe('b');
    s.set(8, 'c');
    s.set(9, 'd');
    expect([s.get(7), s.get(8), s.get(9), s.get(10)]).toEqual(['b', 'c', 'd', undefined]);
  });

  it('forgets object keys as well as the rest on clear', () => {
    const s = new Store<object | string, number>();
    const key = {};
    s.set(key, 1);
    s.set('x', 2);
    s.clear();
    expect([s.get(key), s.get('x')]).toEqual([undefined, undefined]);
    s.set(key, 3);
    expect(s.get(key)).toBe(3);
  });

  it('deletes the id it holds inline, and takes a new first one after', () => {
    const s = new Store<string, number>();
    s.set('x', 1);
    s.delete('x');
    expect(s.has('x')).toBe(false);
    s.set('y', 2);
    expect(s.get('y')).toBe(2);
    expect(s.get('x')).toBeUndefined();
  });

  it('deletes and clears across the inline id and the map alike', () => {
    const s = new Store<number, number>();
    s.set(1, 10);
    s.set(2, 20);
    s.delete(1);
    expect([s.get(1), s.get(2)]).toEqual([undefined, 20]);
    s.clear();
    expect(s.get(2)).toBeUndefined();
  });

  it('finds NaN as a Map would', () => {
    const s = new Store<number, string>();
    s.set(Number.NaN, 'nan');
    expect(s.get(Number.NaN)).toBe('nan');
    s.set(1, 'one');
    expect(s.get(Number.NaN)).toBe('nan');
  });

  it('keeps objects apart from ids, by identity', () => {
    const s = new Store<object | number, string>();
    const a = {};
    s.set(a, 'obj');
    s.set(0, 'zero');
    expect([s.get(a), s.get({}), s.get(0)]).toEqual(['obj', undefined, 'zero']);
  });
});

describe('Along', () => {
  /** A line of copies, each taking a key on from the one before as `${before}>`, `live` at the root. */
  function line(n: number) {
    const shared = new Store<string, Stand<string>>();
    const made: string[] = [];
    const copies: Along<string, string>[] = [];
    for (let at = 0; at < n; at++)
      copies.push(
        new Along(shared, at, (key, before, known) => {
          made.push(`${at}${known ? '+' : ''}`);
          const prev = at === 0 ? `live:${key}` : known ? before : copies[at - 1]?.get(key);
          return prev === undefined ? undefined : `${prev}>`;
        }),
      );
    return { shared, made, copies };
  }

  it('takes a key read forward on from the copy before, keeping one entry for the line', () => {
    const { shared, made, copies } = line(3);
    expect(copies.map((c) => c.get('a'))).toEqual(['live:a>', 'live:a>>', 'live:a>>>']);
    expect(made).toEqual(['0', '1+', '2+']);
    expect(shared.get('a')).toMatchObject({ value: 'live:a>>>', at: 2, gone: false });
  });

  it('walks back to the copy holding a key, past copies that never read it', () => {
    const { made, copies } = line(4);
    copies[0]?.get('a');
    expect(copies[3]?.get('a')).toBe('live:a>>>>');
    expect(made).toEqual(['0', '3', '2', '1+']);
    expect(copies[2]?.get('a')).toBe('live:a>>>');
  });

  it('answers a deleted key at its copy, and the value before it at the copies before', () => {
    const { copies } = line(3);
    copies[0]?.set('a', 'x');
    copies[1]?.set('a', 'x');
    copies[2]?.delete('a');
    expect(copies[2]?.get('a')).toBeUndefined();
    expect([copies[0]?.get('a'), copies[1]?.get('a')]).toEqual(['x', 'x']);
    copies[2]?.set('a', 'y');
    expect(copies[2]?.get('a')).toBe('y');
  });

  it('answers a deleted key at its copy after a later copy takes the key again', () => {
    const { copies } = line(4);
    copies[0]?.set('a', 'x');
    copies[1]?.delete('a');
    copies[3]?.set('a', 'y');
    expect([copies[1]?.get('a'), copies[2]?.get('a'), copies[3]?.get('a')]).toEqual([
      undefined,
      undefined,
      'y',
    ]);
  });

  it('preserves each stage’s explicit write after the next stage takes the key', () => {
    const { copies, made } = line(3);
    copies[0]?.set('a', 'x');
    copies[1]?.set('a', 'y');
    copies[2]?.set('a', 'z');
    expect(copies.map((c) => c.get('a'))).toEqual(['x', 'y', 'z']);
    expect(made).toEqual([]);
  });

  it('keeps what a copy behind the line writes to itself', () => {
    const { copies } = line(3);
    copies[2]?.set('a', 'z');
    copies[1]?.set('a', 'own');
    expect(copies.map((c) => c.get('a'))).toEqual(['live:a>', 'own', 'z']);
    copies[1]?.delete('a');
    expect(copies[1]?.get('a')).toBeUndefined();
    expect(copies[2]?.get('a')).toBe('z');
  });
});

it('keeps a key deleted at each copy that deleted it, through later deletes and a set', () => {
  const shared = new Store<string, Stand<string>>();
  const copies = Array.from({ length: 6 }, (_, at) => new Along(shared, at, () => 'made'));
  const read = () => copies.map((c) => c.get('a'));
  copies[0]?.get('a');
  copies[1]?.delete('a');
  copies[2]?.delete('a');
  copies[4]?.delete('a');
  expect(read().slice(0, 5)).toEqual(['made', undefined, undefined, undefined, undefined]);
  copies[5]?.set('a', 'later');
  expect(read()).toEqual(['made', undefined, undefined, undefined, undefined, 'later']);
  expect(shared.get('a')?.gaps).toEqual([1, 4]);
});

it('fills a deleted key again once the store is cleared', () => {
  const store = new Filled<string, string>((key) => `made ${key}`);
  expect(store.get('a')).toBe('made a');
  store.delete('a');
  expect(store.get('a')).toBeUndefined();
  store.clear();
  expect(store.get('a')).toBe('made a');
});

it('does not extend a held value into unvisited copies when a later copy deletes it', () => {
  const shared = new Store<string, Stand<string>>();
  const copies = Array.from(
    { length: 4 },
    (_, at) => new Along(shared, at, (_k, _before, known) => (known ? 'known' : `made at ${at}`)),
  );
  copies[0]?.set('a', 'first');
  copies[3]?.delete('a');

  expect(copies[0]?.get('a')).toBe('first');
  expect(copies[1]?.get('a')).toBe('made at 1');
  expect(copies[2]?.get('a')).toBe('made at 2');
  expect(copies[3]?.get('a')).toBeUndefined();
});

it('refuses to clear a masked view of a shared store', () => {
  const under = new Store<string, number>();
  under.set('under', 1);
  const view = new Masked(under);
  view.set('own', 2);
  expect(() => view.clear()).toThrow(/shared store/);
  expect(view.get('own')).toBe(2);
  expect(view.get('under')).toBe(1);
});

it('refuses to clear a single view of a shared line', () => {
  const line = new Store<string, Stand<number>>();
  const view = new Along(line, 0, () => undefined);
  view.set('a', 1);
  expect(() => view.clear()).toThrow(/shared store/);
  expect(view.get('a')).toBe(1);
});

it('reads through a long line of masked views without nesting', () => {
  const under = new Store<string, number>();
  under.set('kept', 1);
  under.set('gone', 2);
  let view = new Masked(under);
  for (let i = 0; i < 100_000; i++) {
    view = new Masked(view);
    if (i === 10) view.delete('gone');
  }
  expect(view.get('kept')).toBe(1);
  expect(view.get('gone')).toBeUndefined();
  expect(under.get('gone')).toBe(2);
});

it('keeps a masked view made off an older view apart from its later copies', () => {
  const under = new Store<string, number>();
  const first = new Masked(under);
  first.set('a', 1);
  const second = new Masked(first);
  second.set('a', 2);
  const branch = new Masked(first);
  expect(branch.get('a')).toBe(1);
  first.set('b', 3);
  expect(second.get('b')).toBe(3);
  expect(branch.get('b')).toBe(3);
  expect(first.get('a')).toBe(1);
});

it('carries a write behind the head until the next explicit deletion', () => {
  const shared = new Store<string, Stand<string>>();
  const copies: Along<string, string>[] = [];
  for (let at = 0; at < 6; at++) {
    const previous = copies.at(-1);
    copies.push(
      new Along(shared, at, (key) => {
        const prior = previous?.get(key);
        return prior === undefined ? undefined : `${prior}>`;
      }),
    );
  }
  copies[0]?.delete('a');
  copies[3]?.delete('a');
  copies[5]?.set('a', 'last');
  copies[1]?.set('a', 'new');
  expect(copies.map((copy) => copy.get('a'))).toEqual([
    undefined,
    'new',
    'new>',
    undefined,
    undefined,
    'last',
  ]);
});
