import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, mul, sum } from '../../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import { departedMark } from '../../../../src/engine/voice/gone/departed.js';
import type { Handle, Placement } from '../../../../src/types.js';
import { patch } from '../../../../src/values/motion/patch.js';
import { memoryStore } from '../../../store.js';

interface Pose {
  x: number;
  gain: number;
}
const K = kit<Pose>({ x: sum(), gain: mul() });
interface Row {
  id: string;
}
type M = ReturnType<typeof mix<Row, Pose>>;

const hold = (ms: number) => patch<Row, Pose>(ms, () => ({ x: 1 }), { writes: ['x'] });

/** Syncs every 10 ms from `from` until `h` has started, or 5000; the time it started. */
const startOf = (m: M, h: Handle<Row>, from: number): number => {
  let t = from;
  while (h.state === 'pending' && t < 5000) {
    t += 10;
    m.sync(t);
  }
  return t;
};

/**
 * When a follower anchored by `anchor` starts after `scene` sets up and runs a mix, without history
 * and then with enough to remember every voice: a departed voice must answer as a gone one does.
 */
const follows = (scene: (m: M) => number, anchor: Placement['start']) =>
  [false, true].map((history) => {
    const m = mix<Row, Pose>(K, history ? { history: { ms: 100_000 } } : {});
    m.sync(0);
    const from = scene(m);
    const b = m.cue({ patch: hold(10), loop: false, anchor: { start: anchor } });
    return startOf(m, b, from);
  });

const run = (m: M, from: number, to: number) => {
  for (let t = from; t <= to; t += 10) m.sync(t);
};

describe('an anchor to a voice by a channel its patch names by a number', () => {
  interface Numbered {
    0: number;
  }
  const numbered = () => patch<Row, Numbered>(100, () => ({ 0: 1 }), { writes: [0] });

  it.each(['live', 'gone', 'departed'])('finds it %s', (when) => {
    const m = mix<Row, Numbered>(
      kit<Numbered>({ 0: sum() }),
      when === 'gone' ? { history: { ms: 100_000 } } : {},
    );
    m.sync(0);
    m.cue({ patch: numbered(), loop: false });
    if (when !== 'live') for (let t = 10; t <= 200; t += 10) m.sync(t);
    const b = m.cue({
      patch: numbered(),
      anchor: { start: { after: { writes: '0' }, by: 300 } },
    });
    m.sync(390);
    expect(b.state).toBe('pending');
    m.sync(400);
    expect(b.state).toBe('live');
  });

  it('refuses at cue a placement on itself', () => {
    const m = mix<Row, Numbered>(kit<Numbered>({ 0: sum() }));
    m.sync(0);
    const start = { after: { name: 'a', writes: '0' } };
    expect(() => m.cue({ name: 'a', patch: numbered(), anchor: { start } })).toThrow(
      'waits on itself',
    );
  });
});

describe('an anchor to voices that have left without history', () => {
  it('reads the first cued, not the first to leave', () => {
    const scene = (m: M) => {
      for (const ms of [200, 100, 300]) m.cue({ patch: hold(ms), loop: false, name: 'a' });
      run(m, 10, 400);
      return 400;
    };
    // The first cued ends at 200 though the second left before it.
    expect(follows(scene, { of: { name: 'a', resolver: 'first' }, mark: 'end', by: 1000 })).toEqual(
      [1200, 1200],
    );
  });

  it('reads the earliest mark of a voice that was neither first nor last to leave', () => {
    const scene = (m: M) => {
      m.cue({ patch: hold(200), loop: false, name: 'a', start: 100 });
      m.cue({ patch: hold(400), loop: false, name: 'a', start: 0 });
      m.cue({ patch: hold(300), loop: false, name: 'a', start: 200 });
      run(m, 10, 600);
      return 600;
    };
    expect(
      follows(scene, { of: { name: 'a', resolver: 'earliest' }, mark: 'start', by: 1000 }),
    ).toEqual([1000, 1000]);
  });

  it('finds the one voice matching both a name and a tag', () => {
    const scene = (m: M) => {
      const pairs = [
        ['a', 'blue'],
        ['b', 'red'],
        ['a', 'red'],
        ['a', 'blue'],
        ['b', 'red'],
      ] as const;
      pairs.forEach(([name, tag], i) => {
        m.cue({ patch: hold(10), loop: false, name, tags: [tag], start: i * 20 });
      });
      run(m, 10, 200);
      return 200;
    };
    // The third ends at 50.
    expect(follows(scene, { after: { name: 'a', tag: 'red' }, by: 1000 })).toEqual([1050, 1050]);
  });

  it('waits rather than follow the start of a voice let go of before it started', () => {
    const scene = (m: M) => {
      const hs = [400, 200, 600].map((start) =>
        m.cue({ patch: hold(100), loop: false, name: 'a', start }),
      );
      for (const h of hs) {
        h.fade({ over: 0 });
        m.sync(m.now + 10);
      }
      run(m, m.now + 10, 100);
      return 100;
    };
    expect(follows(scene, { of: { name: 'a', resolver: 'next' }, mark: 'start' })).toEqual([
      5000, 5000,
    ]);
  });

  it('finds a child on a named score after its owner has left', () => {
    const scene = (m: M) => {
      const owner = m.owns({});
      m.cue({ patch: hold(50), loop: false, name: 'beat', score: 'music', owner });
      m.cue({ patch: hold(1000), loop: true, owner });
      run(m, 10, 200);
      owner.fade({ over: 0 });
      run(m, 210, 300);
      return 300;
    };
    // The child ended at 50, under history too, though it stayed quiet until its owner left.
    expect(follows(scene, { after: { score: 'music', name: 'beat' }, by: 1000 })).toEqual([
      1050, 1050,
    ]);
  });

  it("reads a child's mark on its owner's clock after the owner's rate changes", () => {
    const starts = [false, true].map((history) => {
      const m = mix<Row, Pose>(K, history ? { history: { ms: 100_000 } } : {});
      m.sync(0);
      const owner = m.owns({});
      m.cue({ patch: hold(50), loop: false, name: 'c', start: 100, owner });
      m.cue({ patch: hold(1000), loop: true, owner });
      run(m, 10, 200);
      owner.rate = 2;
      const b = m.cue({
        patch: hold(10),
        loop: false,
        owner,
        anchor: { start: { of: 'c', mark: 'start', by: 500 } },
      });
      return startOf(m, b, 200);
    });
    // Owner time 600 is 400 ms on at twice the rate: mix time 400.
    expect(starts).toEqual([400, 400]);
  });

  it('lets go of the children of an owner that leaves with its own owner', () => {
    const m = mix<Row, Pose>(K);
    let t = 0;
    m.sync(t);
    for (let i = 0; i < 30; i++) {
      const outer = m.owns({});
      const inner = m.owns({ owner: outer });
      m.cue({ patch: hold(10), loop: false, name: `short${i}`, owner: inner });
      m.cue({ patch: hold(1000), loop: true, owner: inner });
      for (let k = 0; k < 3; k++) {
        t += 10;
        m.sync(t);
      }
      outer.fade({ over: 0 });
      for (let k = 0; k < 2; k++) {
        t += 10;
        m.sync(t);
      }
    }
    expect((m as unknown as { departed: { all: Set<unknown> } }).departed.all.size).toBeLessThan(
      10,
    );
  });
});

it('lets go of a departure under a live owner that no query can pick, including during a pause', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  m.cue({ patch: hold(1000), loop: true, owner });
  for (const start of [10, 20, 30]) {
    m.cue({ patch: hold(10), loop: false, name: 'child', start, owner });
  }
  run(m, 10, 100);
  owner.rate = 0;
  m.cue({ patch: hold(10), loop: false });
  run(m, 110, 200);
  expect(
    [...(m as unknown as { departed: { all: Set<{ name?: string }> } }).departed.all].filter(
      (d) => d.name === 'child',
    ),
  ).toHaveLength(2);
  owner.fade({ over: 0 });
  run(m, 210, 240);
  expect(
    [...(m as unknown as { departed: { all: Set<{ name?: string }> } }).departed.all].filter(
      (d) => d.name === 'child',
    ),
  ).toHaveLength(0);
});

it('lets a departure only next could pick go once the slowest mix passes its marks', () => {
  const t = transport();
  const m = mix<Row, Pose>(K, { transport: t });
  mix<Row, Pose>(K, { transport: t, grid: 100 });
  const index = (m as unknown as { departed: { all: Set<unknown> } }).departed;
  t.sync(0);
  for (const start of [0, 10, 20]) m.cue({ patch: hold(10), loop: false, name: 'source', start });
  for (const at of [15, 25, 35, 99]) t.sync(at);
  expect(index.all.size).toBe(3);
  t.sync(100);
  expect(index.all.size).toBe(2);
});

it('does not merge distinct names and tags containing the signature separator', () => {
  const scene = (m: M) => {
    m.cue({ patch: hold(10), loop: false, name: 'a', tags: ['b\0c'], start: 0 });
    m.cue({ patch: hold(10), loop: false, name: 'a\0b', tags: ['c'], start: 20 });
    m.cue({ patch: hold(10), loop: false, name: 'a', tags: ['b\0c'], start: 40 });
    run(m, 10, 100);
    return 100;
  };
  expect(follows(scene, { after: { name: 'a\0b', tag: 'c' }, by: 1000 })).toEqual([1030, 1030]);
});

it('keeps the child’s owner-relative start when it leaves history during a pause', () => {
  const m = mix<Row, Pose>(K, { history: { ms: 100 } });
  m.sync(0);
  const owner = m.owns({});
  m.cue({ patch: hold(10), start: 80, name: 'short', loop: false, owner });
  m.cue({ patch: hold(1000), loop: true, owner });
  run(m, 10, 100);
  owner.rate = 0;
  run(m, 110, 300);
  owner.rate = 1;
  const h = m.cue({
    patch: hold(10),
    loop: false,
    owner,
    anchor: { start: { of: 'short', mark: 'start', by: 300 } },
  });
  expect(startOf(m, h, 300)).toBe(580);
});

it('treats constructor as absent unless the departure really has that mark', () => {
  const m = mix<Row, Pose>(K) as Mixer<Row, Pose>;
  m.sync(0);
  const a = m.cue({ patch: hold(100), name: 'plain' });
  const b = m.cue({ patch: hold(100), name: 'marked', marks: { constructor: 50 } });
  m.sync(200);
  const end = (id: number) => [...m.departed.all].find((d) => d.id === id);
  const plain = end(a.id);
  const marked = end(b.id);
  if (plain === undefined || marked === undefined) throw new Error('expected departures');
  expect(departedMark(plain, 'constructor')).toBeUndefined();
  expect(departedMark(marked, 'constructor')).toBe(50);
});

it('retains departed next marks within paged history for an anchor placed in the past', () => {
  const m = mix<Row, Pose>(K, {
    history: { ms: 5, every: 1, tape, store: memoryStore(), revive: () => ({ patch: hold(10) }) },
    keyOf: (r) => r.id,
  }) as Mixer<Row, Pose>;
  m.sync(0);
  for (const start of [0, 10, 20]) {
    m.cue({ patch: hold(10), start, name: 'source', as: { kind: 'source', data: {} } });
  }
  for (const t of [10, 20, 30, 40, 50]) m.sync(t);
  expect(m.gone).toHaveLength(0);
  expect([...m.departed.all].map((d) => departedMark(d, 'end'))).toEqual([10, 20, 30]);
  const follower = m.cue({
    patch: hold(100),
    loop: true,
    name: 'follower',
    anchor: { start: 15, out: { of: { name: 'source', resolver: 'next' }, mark: 'end' } },
  });
  expect(m.cued.find((v) => v.id === follower.id)?.outAt).toBe(20);
});

it('places a mix on a coarser grid by a departed next mark it has yet to reach', () => {
  const t = transport();
  const a = mix<Row, Pose>(K, { transport: t });
  const b = mix<Row, Pose>(K, { transport: t, grid: 100 });
  t.sync(0);
  for (const start of [80, 120, 130])
    a.cue({ patch: hold(10), loop: false, start, name: 'source', score: 'shared' });
  t.sync(150);
  const h = b.cue({
    patch: hold(100),
    loop: true,
    anchor: {
      start: { of: { score: 'shared', name: 'source', resolver: 'next' }, mark: 'end', by: 50 },
    },
  });
  const start = () =>
    b.marks(0, 400).find((k) => k.voice === h.id && k.mark === 'start')?.timestamp;
  expect(start()).toBe(180);
  t.sync(225);
  expect(start()).toBe(180);
  expect(h.state).toBe('live');
});

it('replaces a paged departure after seeking back before it left', async () => {
  const build = () => ({ patch: hold(100) });
  const m = mix<Row, Pose>(K, {
    history: { ms: 25, every: 1, tape, store: memoryStore(), revive: build },
    keyOf: (r) => r.id,
  }) as Mixer<Row, Pose>;
  m.sync(0);
  const h = m.cue({ ...build(), name: 'source', as: { kind: 'source', data: {} } });
  for (const at of [50, 100, 150, 200]) m.sync(at);
  const ends = () =>
    [...m.departed.all].filter((d) => d.id === h.id).map((d) => departedMark(d, 'end'));
  expect(ends()).toEqual([100]);
  await m.prepare(50);
  m.seek(50);
  expect(ends()).toEqual([]);
  expect(h.state).toBe('live');
  h.fade({ at: 50, over: 10 });
  m.sync(300);
  m.sync(350);
  expect(ends()).toEqual([60]);
});

it('releases the old gone index as soon as a seek restores an empty gone list', () => {
  const m = mix<Row, Pose>(K, { history: { ms: 1000, every: 1, tape } }) as Mixer<Row, Pose>;
  m.sync(0);
  m.sync(50);
  m.cue({ patch: hold(10), name: 'soon gone' });
  m.sync(100);
  expect(m.goneIx.general).toHaveLength(1);
  m.seek(25);
  expect(m.gone).toHaveLength(0);
  expect(m.goneIx.of).toBe(m.gone);
  expect(m.goneIx.general).toHaveLength(0);
});

for (const reverse of [false, true]) {
  it(`keeps a departed next mark for the earliest sampling member, reversed ${reverse}`, () => {
    const t = transport();
    const gridded = () => mix<Row, Pose>(K, { transport: t, grid: 100 });
    const exact = () => mix<Row, Pose>(K, { transport: t });
    const first = reverse ? gridded() : exact();
    const second = reverse ? exact() : gridded();
    const [a, b] = reverse ? [second, first] : [first, second];
    a.cue({ patch: hold(120), name: 'source', score: 'shared' });
    t.sync(0);
    t.sync(150);
    const h = b.cue({
      patch: hold(100),
      anchor: { start: { of: { score: 'shared', name: 'source', resolver: 'next' }, mark: 'end' } },
    });
    t.sync(150);
    expect(
      b.marks(100, 150).find((mark) => mark.voice === h.id && mark.mark === 'start')?.timestamp,
    ).toBe(120);
    t.sync(200);
    expect(h.elapsed).toBe(80);
  });
}

it('keeps the end of a departed child when its owner pauses', () => {
  const m = mix<Row, Pose>(K, { history: { ms: 100 } }) as Mixer<Row, Pose>;
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({ patch: hold(1000), loop: false, owner });
  m.cue({ patch: hold(1000), loop: true, owner });
  run(m, 10, 90);
  child.fade({ over: 0 });
  m.sync(100);
  owner.rate = 0;
  run(m, 110, 300);
  const left = [...m.departed.all].find((d) => d.id === child.id);
  if (left === undefined) throw new Error('expected a departure');
  expect(departedMark(left, 'end')).toBe(90);
});

it('keeps the absolute start of a departed child placed during its owner’s pause', () => {
  const m = mix<Row, Pose>(K) as Mixer<Row, Pose>;
  m.sync(0);
  const owner = m.owns({});
  m.cue({ patch: hold(1000), loop: true, owner });
  m.sync(100);
  owner.rate = 0;
  m.announce('go', { score: 'music', at: 150 });
  const child = m.cue({
    patch: hold(100),
    owner,
    anchor: { start: { with: { score: 'music', name: 'go' } } },
  });
  m.sync(150);
  expect(child.state).toBe('live');
  m.sync(160);
  child.fade({ over: 0 });
  m.sync(170);
  const left = [...m.departed.all].find((d) => d.id === child.id);
  if (left === undefined) throw new Error('expected a departure');
  expect(departedMark(left, 'start')).toBe(150);
});
