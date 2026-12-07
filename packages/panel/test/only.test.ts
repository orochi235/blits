// @vitest-environment happy-dom

import { kit, mix, patch, sum, watched } from '@msb235/blits';
import { expect, it, vi } from 'vitest';
import { agent } from '../src/agent.js';
import type { Event } from '../src/protocol.js';

const K = kit<{ x: number }>({ x: sum() });

function setup() {
  const a = agent();
  const events: Event[] = [];
  a.subscribe((e) => events.push(e));
  const last = <K extends Event['kind']>(kind: K) =>
    [...events].reverse().find((e) => e.kind === kind) as Extract<Event, { kind: K }> | undefined;
  return { a, last };
}

it('takes back its hooks when picking the only mix throws', () => {
  const m = mix<unknown, { x: number }>(K, {
    name: 'only-throws',
    labelOf: () => {
      throw new Error('no name');
    },
  });
  m.cue({
    patch: patch<unknown, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
    subjects: [{}],
  });
  // Counts the hooks the agent holds on the registry and the mix, by what it has not undone.
  let held = 0;
  const count = <T extends object>(on: T, key: keyof T) => {
    const fn = on[key] as (...a: unknown[]) => () => void;
    vi.spyOn(on, key as never).mockImplementation(((...a: unknown[]) => {
      held++;
      const off = fn.apply(on, a);
      return () => {
        held--;
        off();
      };
    }) as never);
  };
  const registry = watched();
  count(registry, 'on');
  const entry = registry.entries().find((e) => e.mix === m);
  if (entry !== undefined) count(entry, 'watch');
  try {
    expect(() => agent()).toThrow('no name');
    expect(held).toBe(0);
  } finally {
    vi.restoreAllMocks();
    m.close();
  }
});

it('leaves a failed automatic selection unpicked and unwatched', () => {
  const other = mix<unknown, { x: number }>(K, { name: 'automatic-other' });
  let fail = true;
  const m = mix<unknown, { x: number }>(K, {
    name: 'automatic-bad-label',
    labelOf: () => {
      if (fail) throw new Error('no label');
      return 'subject';
    },
  });
  m.cue({
    patch: patch<unknown, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
    subjects: [{}],
  });
  const { a, last } = setup();
  try {
    other.close();
    const seen: Event[] = [];
    fail = false;
    a.subscribe((e) => seen.push(e))();
    expect(seen.find((e) => e.kind === 'picked')).toMatchObject({ mix: null });
    expect(m.probe).toBe(Object.getPrototypeOf(m).probe);
    a.send({ kind: 'mix', id: last('mixes')?.mixes[0]?.id as number });
    expect(last('subjects')?.subjects[0]?.label).toBe('subject');
  } finally {
    a.dispose();
    other.close();
    m.close();
  }
});

it('picks the only mix on the page, and nothing once there are two', () => {
  const first = setup();
  expect(first.last('picked')?.mix).toBeNull();
  const kept = [mix<unknown, { x: number }>(K, { name: 'only-a' })];
  const id = first.last('mixes')?.mixes[0]?.id;
  expect(first.last('picked')?.mix).toBe(id);

  const later = setup();
  expect(later.last('picked')?.mix).toBe(id);

  kept.push(mix<unknown, { x: number }>(K, { name: 'only-b' }));
  expect(first.last('picked')?.mix).toBe(id);
  first.a.send({ kind: 'mix', id: null });
  expect(first.last('picked')?.mix).toBeNull();
  expect(setup().last('picked')?.mix).toBeNull();

  for (const x of [first, later]) x.a.dispose();
  expect(kept).toHaveLength(2);
});
