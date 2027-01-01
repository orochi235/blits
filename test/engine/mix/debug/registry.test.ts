import { createHistory as tape } from '@weasel-js/history';

import { describe, expect, it, vi } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { watched } from '../../../../src/engine/mix/debug/watch.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import type { Mix, Watched } from '../../../../src/types.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const a = { id: 'a' };
/** x reads the voice's elapsed ms, for 100 s. */
const clock = patch<object, Pose>(100_000, (p) => ({ x: p * 100_000 }), { writes: ['x'] });

const entryOf = <I, O>(m: Mix<I, O>) =>
  watched()
    .entries()
    .find((e) => e.mix === (m as unknown)) as Watched<I, O>;

/** A mix on a shared transport with no history, synced to 100 and dropped. */
function dropped() {
  const t = transport();
  const m = mix<object, Pose>(K, { transport: t, name: 'dropped' });
  m.cue({ patch: clock, start: 0 });
  t.sync(0);
  t.sync(100);
  t.drop(m);
  return { t, m, e: entryOf(m) };
}

describe('the registry', () => {
  it('leaves a later subscription of a callback to its own stop', () => {
    const heard: string[] = [];
    const fn = (c: { kind: string }) => heard.push(c.kind);
    const first = watched().on(fn);
    first();
    const second = watched().on(fn);
    first();
    mix<object, Pose>(K, { name: 'heard' }).close();
    second();
    expect(heard).toEqual(['add', 'gone']);
  });

  it('tells every listener of an add before a gone another listener raised hearing it', () => {
    const closer = watched().on((c) => {
      if (c.kind === 'add' && c.entry.name === 'closed at once') c.entry.mix.close();
    });
    const mirror = new Set<number>();
    const heard: string[] = [];
    const mirroring = watched().on((c) => {
      heard.push(c.kind);
      if (c.kind === 'add') mirror.add(c.entry.id);
      else mirror.delete(c.id);
    });
    mix<object, Pose>(K, { name: 'closed at once' });
    closer();
    mirroring();
    expect(heard).toEqual(['add', 'gone']);
    expect(mirror.size).toBe(0);
  });

  it('reads a mix dropped from its transport where it stopped', () => {
    const { m, e } = dropped();
    expect(e.read(a).x).toBe(100);
    m.close();
  });

  it('refuses a hold through the entry of a mix dropped from its transport', () => {
    const { t, m, e } = dropped();
    expect(() => e.hold()).toThrow(/dropped from its transport/);
    t.sync(200);
    m.close();
  });
});

it('reports a dropped mix’s own time as its reach when it has no history', () => {
  const { m, t, e } = dropped();
  t.sync(200);
  expect(e.reach).toBe(100);
  m.close();
});

it('keeps registry notifications ordered when another copy adds a mix in a callback', async () => {
  vi.resetModules();
  const { mix: other } = await import('../../../../src/engine/mix/mixer.js');
  const heard: string[] = [];
  let nested: Mix<object, Pose> | undefined;
  const add = watched().on((change) => {
    if (change.kind === 'add' && change.entry.name === 'outer')
      nested = other<object, Pose>(K, { name: 'inner' });
  });
  const hear = watched().on((change) => {
    if (change.kind === 'add') heard.push(change.entry.name ?? '');
  });
  const outer = mix<object, Pose>(K, { name: 'outer' });
  try {
    expect(heard).toEqual(['outer', 'inner']);
  } finally {
    hear();
    add();
    outer.close();
    nested?.close();
  }
});

it('wakes siblings when one of the held mixes drops itself in a wake callback', () => {
  const t = transport();
  const one = mix<object, Pose>(K, { transport: t });
  const two = mix<object, Pose>(K, { transport: t });
  t.sync(100);
  const hold = entryOf(one).hold();
  let woke = 0;
  one.onWake(() => t.drop(one));
  two.onWake(() => woke++);
  hold.rate = 1;
  expect(woke).toBe(1);
  hold.free();
  one.close();
  two.close();
});

it.each([0, 25])('checks the host grid of %s beneath the debugger edit', (grid) => {
  const t = transport({ grid });
  const m = mix<object, Pose>(K, { transport: t });
  t.sync(0);
  const entry = entryOf(m);
  const hold = entry.hold();
  hold.grid = grid === 0 ? 25 : 0;
  hold.free();
  expect(entry.canSetGrid).toBe(grid === 0);
  const write = () => {
    m.grid = 16;
  };
  if (grid === 0) expect(write).not.toThrow();
  else expect(write).toThrow(/grid/);
  m.close();
});

it('checks a held grid ahead of the current transport time', () => {
  const t = transport({ history: { ms: 1000, tape } });
  const m = mix<object, Pose>(K, { transport: t });
  t.sync(0);
  t.sync(500);
  t.rate = -1;
  t.grid = 40;
  t.sync(550);
  expect(t.grid).toBe(0);
  expect(entryOf(m).canSetGrid).toBe(false);
  expect(() => {
    m.grid = 25;
  }).toThrow(/grid/);
  m.close();
});

it('subscribes from a snapshot without receiving a queued add already in it', () => {
  const r = watched();
  const heard: string[] = [];
  let inner: Mix<object, Pose> | undefined;
  let stop = () => {};
  const first = r.on((c) => {
    if (c.kind !== 'add' || c.entry.name !== 'outer snapshot') return;
    inner = mix<object, Pose>(K, { name: 'inner snapshot' });
    expect(r.entries().some((e) => e.name === 'inner snapshot')).toBe(true);
    stop = r.on((event) => {
      if (event.kind === 'add') heard.push(event.entry.name ?? '');
    });
  });
  const outer = mix<object, Pose>(K, { name: 'outer snapshot' });
  try {
    expect(heard).toEqual([]);
  } finally {
    first();
    stop();
    inner?.close();
    outer.close();
  }
});

it.each([false, true])(
  'orders direct legacy dispatch with a legacy outer event: %s',
  (legacyOuter) => {
    const r = watched();
    type Listener = Parameters<typeof r.on>[0];
    const { fns } = r as typeof r & { fns: Set<Listener> };
    const legacy = (change: Parameters<Listener>[0]) => {
      for (const fn of [...fns]) fn(change);
    };
    const heard: string[] = [];
    const first = r.on((c) => {
      if (c.kind !== 'add') return;
      if (legacyOuter) {
        if (c.entry.name === 'legacy outer') c.entry.mix.close();
      } else legacy({ kind: 'gone', id: c.entry.id });
    });
    const second = r.on((c) => heard.push(c.kind === 'add' ? (c.entry.name ?? '') : 'gone'));
    let outer: Mix<object, Pose> | undefined;
    try {
      if (legacyOuter) {
        outer = mix<object, Pose>(K, { name: 'legacy outer source' });
        const entry = r.entries().find((entry) => entry.name === 'legacy outer source');
        if (entry === undefined) throw new Error('missing legacy outer entry');
        heard.length = 0;
        legacy({ kind: 'add', entry: { ...entry, name: 'legacy outer' } });
        expect(heard).toEqual(['legacy outer', 'gone']);
      } else {
        outer = mix<object, Pose>(K, { name: 'current outer' });
        expect(heard).toEqual(['current outer', 'gone']);
      }
    } finally {
      first();
      second();
      outer?.close();
    }
  },
);

it('adopts a legacy registry without losing the stops it already returned', () => {
  const key = Symbol.for('@msb235/blits/watch/1');
  const page = globalThis as unknown as Record<symbol, ReturnType<typeof watched>>;
  const saved = watched();
  type Listener = Parameters<typeof saved.on>[0];
  const fns = new Set<Listener>();
  const legacy = {
    ...saved,
    notify: undefined,
    dispatch: undefined,
    fns,
    on(fn: Listener) {
      fns.add(fn);
      return () => {
        fns.delete(fn);
      };
    },
  };
  const heard: number[] = [];
  const stop = legacy.on((change) => {
    if (change.kind === 'gone') heard.push(change.id);
  });
  page[key] = legacy;
  try {
    expect(watched()).toBe(legacy);
    const tell = (id: number) => {
      const change = { kind: 'gone', id } as const;
      for (const fn of [...fns]) fn(change);
    };
    tell(1);
    stop();
    tell(2);
    expect(heard).toEqual([1]);
  } finally {
    page[key] = saved;
  }
});
