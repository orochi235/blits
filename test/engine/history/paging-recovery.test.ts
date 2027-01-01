import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it, vi } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { HistoryMiss, Keys, lifeData, objectPage } from '../../../src/engine/history/paging.js';
import { Restored } from '../../../src/engine/history/seek/restored.js';
import { inspectPage } from '../../../src/engine/history/tape/inspect-page.js';
import { cover } from '../../../src/engine/history/unpage.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { transport } from '../../../src/engine/time/transport/transport.js';
import type { Mix, Paged } from '../../../src/types.js';
import { tween } from '../../../src/values/motion/motion.js';
import { patch } from '../../../src/values/motion/patch.js';
import { memoryStore } from '../../store.js';

const K = kit<{ x: number }>({ x: sum() });

it('prepares the first of several paged frames at the same paused time', async () => {
  const disk = memoryStore();
  const store = {
    ...disk,
    async load(t: number) {
      const rows = await disk.load(t);
      const latest = rows.filter((r) => r.stream === 'frame' && r.at < t).at(-1);
      return rows.filter((r) => r === latest || r.at >= t);
    },
  };
  const m = mix<string, { x: number }>(K, { history: { ms: 100, tape, store } });
  m.sync(0);
  m.sync(100);
  m.rate = 0;
  m.sync(110);
  const frame = m.seq;
  m.sync(120);
  m.rate = 1;
  m.sync(350);
  expect(() => m.project({ frame })).toThrow(HistoryMiss);
  try {
    m.project({ frame });
  } catch (err) {
    expect(err).toMatchObject({ seq: frame });
  }
  await m.prepare({ frame });
  expect(m.project({ frame }).timestamp).toBe(100);
});

it('lets an asynchronous preparation survive a seek through newer history', async () => {
  const disk = memoryStore();
  let finish!: (records: readonly Paged[]) => void;
  let snapshot: readonly Paged[] = [];
  const store = {
    ...disk,
    async load(t: number) {
      snapshot = await disk.load(t);
      return new Promise<readonly Paged[]>((resolve) => {
        finish = resolve;
      });
    },
  };
  const m = mix<string, { x: number }>(K, { history: { ms: 150, tape, store } });
  for (const t of [0, 100, 200, 300, 400, 500]) m.sync(t);
  const pending = m.prepare(100);
  await Promise.resolve();
  m.seek(400);
  finish(snapshot);
  await pending;
  expect(m.project(100).timestamp).toBe(100);
});

it('returns compacted announcements only after preparing their time range', async () => {
  const m = mix<string, { x: number }>(K, { history: { ms: 30, tape, store: memoryStore() } });
  m.sync(0);
  for (const at of [10, 20, 30]) {
    m.sync(at);
    m.announce('beat', { at });
  }
  for (const at of [100, 200]) m.sync(at);
  expect(() => m.marks(0, 40)).toThrow(HistoryMiss);
  await m.prepare(0);
  expect(
    m
      .marks(0, 40)
      .filter((mark) => mark.name === 'beat')
      .map((mark) => mark.timestamp),
  ).toEqual([10, 20, 30]);
});

it('reads the later archived mark window and leaves unrelated mixes readable', async () => {
  const clock = transport({ history: { ms: 30, tape, store: memoryStore() } });
  const first = mix<string, { x: number }>(K, { name: 'first', transport: clock });
  const second = mix<string, { x: number }>(K, { name: 'second', transport: clock });
  clock.sync(0);
  for (const at of [10, 20, 60, 100]) {
    clock.sync(at);
    first.announce('beat', { at });
  }
  for (const at of [200, 300]) clock.sync(at);
  expect(second.marks(55, 65)).toEqual([]);
  expect(() => first.marks(55, 65)).toThrow(HistoryMiss);
  await clock.prepare(50);
  expect(first.marks(55, 65).map((mark) => mark.timestamp)).toEqual([60]);
});

it('misses only a range that holds an announcement memory let go of', async () => {
  const m = mix<string, { x: number }>(K, { history: { ms: 30, tape, store: memoryStore() } });
  m.sync(0);
  // Out of order, as marks booked ahead can be.
  for (const at of [10, 60, 20, 100]) m.announce('beat', { at });
  for (const at of [150, 200]) m.sync(at);
  expect(m.marks(30, 50)).toEqual([]);
  expect(m.marks(5, 15).map((mark) => mark.timestamp)).toEqual([10]);
  for (const [from, to, at] of [
    [15, 50, 20],
    [20, 20, 20],
    [30, 60, 60],
    [0, 100, 20],
  ] as const)
    expect(() => m.marks(from, to)).toThrow(expect.objectContaining({ at, stream: 'mark' }));
  await m.prepare(0);
  expect(m.marks(15, 60).map((mark) => mark.timestamp)).toEqual([20, 60]);
});

it('archives keyed booleans and restores the original subjects', async () => {
  const keys = new Keys((flag) => (flag ? 'enabled' : 'disabled'));
  expect(keys.key(true)).toBe('enabled');
  expect(keys.key(false)).toBe('disabled');
  expect(keys.subject('enabled')).toBe(true);
  expect(keys.subject('disabled')).toBe(false);
  const store = memoryStore();
  const m = mix<boolean, { x: number }>(K, {
    keyOf: (flag) => (flag ? 'enabled' : 'disabled'),
    history: { ms: 25, every: 0, tape, store },
  });
  m.sync(0);
  m.cue({
    patch: patch<boolean, { x: number }>(0, (_p, flag) => ({ x: flag === true ? 1 : 2 }), {
      writes: ['x'],
    }),
  });
  for (const t of [10, 20, 50, 100, 200]) {
    m.sync(t);
    m.probe(true);
    m.probe(false);
  }
  await m.prepare(10);
  expect(m.project(10).probe(true).x).toBe(1);
  expect(m.project(10).probe(false).x).toBe(2);
});

it('retries a prepared restore after the patch rejects its first unpack', async () => {
  const store = memoryStore();
  let reject = false;
  const value = patch<string, { x: number }, { x: number }>(0, (_p, _s, h) => ({ x: h.state.x }), {
    writes: ['x'],
    state: () => ({ x: 0 }),
    step: (s, dt) => {
      s.x += dt;
    },
    pack: (s) => s.x,
    unpack: (x) => {
      if (reject) throw new Error('unpack failed');
      return { x: x as number };
    },
  });
  const m = mix<string, { x: number }>(K, { history: { ms: 50, every: 0, tape, store } }) as Mixer<
    string,
    { x: number }
  >;
  m.sync(0);
  m.cue({ patch: value });
  for (const t of [10, 20, 50, 100, 200]) {
    m.sync(t);
    m.probe('a');
  }
  await m.prepare(10);
  const before = m.transport.frames.all().slice();
  const loaded = m.transport.pager?.loaded;
  reject = true;
  expect(() => cover(m.transport, 10)).toThrow('unpack failed');
  expect(m.transport.frames.all()).toEqual(before);
  expect(m.transport.pager?.loaded).toBe(loaded);
  reject = false;
  expect(cover(m.transport, 10)).toBe(true);
});

it('skips decoding a resident snapshot when a wider page overlaps it', async () => {
  const disk = memoryStore();
  const store = {
    ...disk,
    async load(t: number) {
      const rows = await disk.load(t);
      return t >= 50 ? rows.filter((r) => r.at >= 50) : rows;
    },
  };
  let rejectResident = false;
  const unpacked: number[] = [];
  const value = patch<string, { x: number }, { x: number }>(0, (_p, _s, h) => ({ x: h.state.x }), {
    writes: ['x'],
    state: () => ({ x: 0 }),
    step: (s, dt) => {
      s.x += dt;
    },
    pack: (s) => s.x,
    unpack: (x) => {
      unpacked.push(x as number);
      if (rejectResident && x === 50) throw new Error('resident snapshot');
      return { x: x as number };
    },
  });
  const m = mix<string, { x: number }>(K, { history: { ms: 50, every: 0, tape, store } }) as Mixer<
    string,
    { x: number }
  >;
  m.sync(0);
  m.cue({ patch: value });
  m.probe('a');
  for (const t of [10, 20, 50, 100, 200]) {
    m.sync(t);
    m.probe('a');
  }
  await m.prepare(50);
  expect(cover(m.transport, 50)).toBe(true);
  expect(unpacked).toContain(50);
  unpacked.length = 0;
  rejectResident = true;
  await m.prepare(10);
  expect(cover(m.transport, 10)).toBe(true);
  expect(unpacked).toContain(10);
  expect(unpacked).not.toContain(50);
  expect(m.project(10).probe('a').x).toBe(10);
});

it('installs a page without materializing a lazy subject record', async () => {
  const store = memoryStore();
  const m = mix<string, { x: number }>(K, { history: { ms: 50, every: 0, tape, store } }) as Mixer<
    string,
    { x: number }
  >;
  m.sync(0);
  m.cue({
    patch: patch<string, { x: number }, { x: number }>(0, (_p, _s, h) => ({ x: h.state.x }), {
      writes: ['x'],
      state: () => ({ x: 0 }),
      step: (s, dt) => {
        s.x += dt;
      },
      pack: (s) => s.x,
      unpack: (x) => ({ x: x as number }),
    }),
  });
  for (const t of [10, 20, 50, 100, 200]) {
    m.sync(t);
    m.probe('a');
  }
  const voice = m.cued[0];
  if (voice === undefined) throw new Error('missing voice');
  let fail = true;
  const lazy = new Restored(
    voice.subjects,
    (_key, held) => held,
    (held) => {
      if (fail) {
        fail = false;
        throw new Error('lazy subject');
      }
      return held;
    },
    () => false,
  );
  lazy.back(200, { seq: m.seq, strict: false }, null);
  voice.subjects = lazy;
  await m.prepare(10);
  expect(cover(m.transport, 10)).toBe(true);
  expect(() => voice.subjects.get('a')).toThrow('lazy subject');
  expect(voice.subjects.get('a')?.snaps?.map((snap) => snap.at)).toContain(10);
});

it('stores and restores two lives that leave in the same frame', async () => {
  const store = memoryStore();
  const value = patch<string, { x: number }, { x: number }>(0, (_p, _s, h) => ({ x: h.state.x }), {
    writes: ['x'],
    state: () => ({ x: 0 }),
    step: (s, dt) => {
      s.x += dt;
    },
    pack: (s) => s.x,
    unpack: (x) => ({ x: x as number }),
  });
  const m = mix<string, { x: number }>(K, { history: { ms: 40, every: 0, tape, store } }) as Mixer<
    string,
    { x: number }
  >;
  m.sync(0);
  m.cue({ patch: value });
  m.probe('a');
  m.sync(30);
  m.probe('a');
  m.drop('a');
  m.probe('a');
  m.drop('a');
  const frame = m.seq;
  for (const t of [100, 200]) m.sync(t);
  const rows = [...store.held.values()].filter((r) => r.stream === 'left' && r.seq === frame);
  expect(rows).toHaveLength(1);
  expect(rows[0]?.data).toMatchObject({ lives: [{}, {}] });
  await m.prepare(30);
  expect(cover(m.transport, 30)).toBe(true);
  expect(m.cued[0]?.left?.of('a').map((row) => row.seq)).toEqual([frame, frame]);
});

it('restores the full interval of a paged rebase hold', async () => {
  const store = memoryStore();
  const m = mix<string, { x: number }>(K, { history: { ms: 50, tape, store } });
  m.sync(0);
  m.sync(20);
  m.rebase();
  m.sync(200);
  const time = m.now;
  m.sync(210);
  m.rate = 2;
  for (const at of [300, 400, 500]) m.sync(at);
  const pace = [...store.held.values()].filter((r) => r.stream === 'pace');
  expect(pace).toContainEqual(
    expect.objectContaining({
      at: time,
      data: expect.arrayContaining([
        expect.objectContaining({ stop: true }),
        expect.objectContaining({ rate: 1 }),
      ]),
    }),
  );
  await m.prepare(time);
  m.seek(time);
  expect(m.now).toBe(time);
});

it('does not resample the duration of a historical tween release', () => {
  const m = mix<string, { x: number }>(K, { history: { ms: 1000, tape } });
  let duration = 200;
  const motion = tween<string, { x: number }>('x', {
    from: 0,
    to: 0,
    ms: () => duration,
    ease: 'linear',
  });
  m.sync(0);
  const voice = m.cue({ patch: motion });
  m.probe('a');
  m.sync(20);
  voice.to('a', 20);
  m.probe('a');
  m.sync(70);
  const frame = m.seq;
  const original = m.probe('a').x;
  expect(original).toBeCloseTo(5);
  duration = 400;
  m.sync(100);
  voice.to('a', 40);
  m.probe('a');
  expect(m.project({ frame }).probe('a').x).toBeCloseTo(original);
});

it('shows a sleeping motion change only from the frame that woke it', () => {
  const m = mix<string, { x: number }>(K, { history: { ms: 1000, tape } });
  const motion = tween<string, { x: number }>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  m.sync(0);
  const voice = m.cue({ patch: motion });
  m.probe('a');
  m.rate = 0;
  m.sync(500);
  expect(m.inert).toBe(true);
  const frame = m.seq;
  voice.set('a', 10);
  m.sync(600);
  expect(m.probe('a').x).toBe(10);
  expect(m.project({ frame }).probe('a').x).toBe(0);
});

it('does not index failed state initializers as live history records', () => {
  const store = memoryStore();
  const m = mix<string, { x: number }>(K, {
    history: { ms: 100, tape, store },
    name: 'keys',
  }) as Mixer<string, { x: number }>;
  m.sync(0);
  m.cue({
    patch: patch<string, { x: number }, { count: number }>(1000, () => ({ x: 1 }), {
      writes: ['x'],
      state: () => {
        throw new Error('bad state');
      },
      pack: (s) => s.count,
      unpack: (count) => ({ count: count as number }),
    }),
  });
  for (const subject of ['a', 'b', 'c']) {
    expect(() => m.probe(subject)).toThrow('bad state');
    m.drop(subject);
  }
  expect(m.cued[0]?.keyed?.size ?? 0).toBe(0);
});

it('expires motion meeting removals without further subject drops', () => {
  const m = mix<object, { x: number }>(K, { history: { ms: 50, tape } }) as Mixer<
    object,
    { x: number }
  >;
  m.sync(0);
  m.cue({ patch: tween('x', { from: 0, to: 1, ms: 1000 }), stagger: () => 500, loop: true });
  m.sync(10);
  const a = {};
  m.probe(a);
  m.drop(a);
  const voice = m.cued[0];
  expect(voice?.metRead?.length).toBe(1);
  m.sync(100);
  m.sync(110);
  expect(voice?.metRead).toBeNull();
});

it('retains expired motion meeting removals until the store accepts them', () => {
  const disk = memoryStore();
  let fail = true;
  const written: Paged[] = [];
  const store = {
    ...disk,
    page(records: readonly Paged[]) {
      const meetings = records.filter((record) => record.stream === 'met');
      if (meetings.length > 0 && fail) throw new Error('paging meetings failed');
      written.push(...meetings);
      disk.page(records);
    },
  };
  const m = mix<string, { x: number }>(K, {
    history: { ms: 50, tape, store },
    name: 'meetings',
  }) as Mixer<string, { x: number }>;
  m.sync(0);
  m.cue({ patch: tween('x', { from: 0, to: 1, ms: 1000 }), stagger: () => 500, loop: true });
  m.sync(10);
  m.probe('a');
  m.drop('a');
  const voice = m.cued[0];
  expect(voice?.metRead?.length).toBe(1);
  m.sync(100);
  expect(() => m.sync(110)).toThrow('paging meetings failed');
  expect(voice?.metRead?.length).toBe(1);
  fail = false;
  m.sync(120);
  expect(voice?.metRead).toBeNull();
  expect(written.map((record) => record.subject)).toEqual(['a']);
});

it('sweeps history keys for collected object subjects as the index grows', () => {
  interface Dot {
    id: number;
  }
  let collectedBelow = 0;
  class TestRef<T extends object> extends WeakRef<T> {
    override deref(): T | undefined {
      const subject = super.deref();
      return subject !== undefined && 'id' in subject && (subject as T & Dot).id < collectedBelow
        ? undefined
        : subject;
    }
  }
  vi.stubGlobal('WeakRef', TestRef);
  try {
    const m = mix<Dot, { x: number }>(K, {
      history: { ms: 100, tape, store: memoryStore() },
      keyOf: (dot) => dot.id,
      lanes: false,
      name: 'weak keys',
    }) as Mixer<Dot, { x: number }>;
    m.sync(0);
    m.cue({
      patch: patch<Dot, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
      loop: true,
    });
    for (let id = 0; id < 63; id++) m.probe({ id });
    expect(m.cued[0]?.keyed?.size).toBe(63);
    collectedBelow = 60;
    const live = { id: 63 };
    m.probe(live);
    expect([...(m.cued[0]?.keyed ?? [])]).toEqual([60, 61, 62, 63]);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('keeps host history when a page throws and retries an unchanged value', () => {
  const disk = memoryStore();
  let fail = false;
  const store = {
    ...disk,
    page(out: readonly Paged[]) {
      if (fail && out.some((r) => r.stream === 'host')) throw new Error('host page failed');
      disk.page(out);
    },
  };
  const host = { value: 1 };
  const m = mix<string, { x: number }, typeof host>(K, {
    host,
    history: { ms: 30, inputs: true, tape, store },
  });
  m.cue({
    patch: patch<string, { x: number }, unknown, typeof host>(
      1000,
      (_phase, _subject, st) => ({ x: st.host.value }),
      { writes: ['x'], reads: ['value'] },
    ),
  });
  m.sync(0);
  m.probe('a');
  const frame = m.seq;
  host.value = 2;
  m.sync(10);
  m.probe('a');
  m.sync(100);
  fail = true;
  expect(() => m.probe('a')).toThrow('host page failed');
  fail = false;
  m.sync(101);
  m.probe('a');
  expect([...disk.held.values()].some((r) => r.stream === 'host' && r.seq === frame)).toBe(true);
});

it('pages and releases the leavings of expired paused frames', () => {
  const store = memoryStore();
  const m = mix<string, { x: number }>(K, {
    history: { ms: 40, tape, store },
  }) as Mixer<string, { x: number }>;
  m.cue({ patch: patch(1000, () => ({ x: 1 }), { writes: ['x'] }) });
  m.sync(0);
  m.rate = 0;
  for (let stamp = 1; stamp <= 200; ++stamp) {
    m.sync(stamp);
    const subject = String(stamp);
    m.probe(subject);
    m.drop(subject);
  }
  expect(m.cued[0]?.left?.all().length).toBeLessThan(100);
  expect([...store.held.values()].some((r) => r.stream === 'left' && r.subject === '1')).toBe(true);
});

it('ages unread prepared pages by host time while the mix is paused', async () => {
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, tape, store: memoryStore() },
  }) as Mixer<string, { x: number }>;
  for (const stamp of [0, 50, 100, 150]) m.sync(stamp);
  m.rate = 0;
  await m.prepare(0);
  expect(m.transport.pager?.loaded).not.toBeNull();
  for (let stamp = 151; stamp <= 190; stamp++) {
    m.announce('late beat', { at: stamp - 150 });
    m.sync(stamp);
  }
  expect(m.now).toBe(150);
  expect(m.transport.pager?.loaded).toBeNull();
  await m.prepare(0);
  expect(m.transport.pager?.loaded).not.toBeNull();
});

it('ages an unread prepared page while the mix is paused with nothing to page', async () => {
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, tape, store: memoryStore() },
  }) as Mixer<string, { x: number }>;
  for (const stamp of [0, 50, 100, 150]) m.sync(stamp);
  m.rate = 0;
  await m.prepare(0);
  m.sync(170);
  expect(m.project(0).timestamp).toBe(0);
  await m.prepare(0);
  m.sync(190);
  expect(m.transport.pager?.loaded).not.toBeNull();
  m.sync(201);
  expect(m.transport.pager?.loaded).toBeNull();
  expect(() => m.project(0)).toThrow(HistoryMiss);
});

it('archives an independent copy of stamped announcements', () => {
  const disk = memoryStore();
  const raw: Paged[] = [];
  const store = { ...disk, page: (out: readonly Paged[]) => raw.push(...out) };
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, tape, store },
  }) as Mixer<string, { x: number }>;
  m.sync(0);
  m.announce('beat', { at: 50, tags: ['pulse'] });
  for (const stamp of [50, 100, 150]) m.sync(stamp);
  const archived = raw.find((r) => r.stream === 'mark');
  const live = m.transport.announced[0];
  expect(live?.t).toBe(50);
  expect(archived?.data).toEqual(live);
  expect(archived?.data).not.toBe(live);
  expect((archived?.data as { tags: readonly string[] } | undefined)?.tags).not.toBe(live?.tags);
});

it('keeps compacted gaps from outliving the announcing frames', async () => {
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, tape, store: memoryStore() },
  }) as Mixer<string, { x: number }>;
  for (const stamp of [0, 100, 200]) m.sync(stamp);
  for (const at of [10, 20, 30]) m.announce('beat', { at });
  for (const stamp of [250, 300]) m.sync(stamp);
  expect(m.transport.pager?.markGaps.own.size).toBe(1);
  await m.prepare(100);
  m.seek(100);
  expect(m.transport.pager?.markGaps.own.size).toBe(0);
  expect(m.transport.pager?.markGaps.scored.size).toBe(0);
  expect(m.marks(-Infinity, Infinity).filter((mark) => mark.name === 'beat')).toEqual([]);
});

it('does not evict marks inside a live booker’s late window', () => {
  const m = mix<string, { x: number }>(K, { history: { ms: 100, tape, store: memoryStore() } });
  m.sync(0);
  const took: number[] = [];
  m.book({
    clock: () => m.timestamp,
    ahead: 0,
    late: 500,
    take(item) {
      if (!('hit' in item) && item.name === 'beat') took.push(item.timestamp);
    },
  });
  for (const stamp of [10, 20, 30]) {
    m.sync(stamp);
    m.announce('beat');
  }
  for (const stamp of [180, 220, 310]) expect(() => m.sync(stamp)).not.toThrow();
  expect(took).toEqual([10, 20, 30]);
});

it.each([true, false])('bounds scoped host touch frames with probing %s', (probe) => {
  const host = { x: 0 };
  const m = mix<string, { x: number }, typeof host>(K, {
    host,
    history: { ms: 50, inputs: true },
  });
  m.cue({
    patch: patch<string, { x: number }, unknown, typeof host>(
      1000,
      (_phase, _subject, setting) => ({ x: setting.host.x }),
      { writes: ['x'], reads: ['x'] },
    ),
  });
  const internal = m as Mixer<string, { x: number }>;
  m.sync(0);
  m.sync(100);
  if (probe) m.rate = 0;
  for (let stamp = 101; stamp <= 400; stamp++) {
    m.sync(stamp);
    host.x = stamp;
    m.touch('a');
    if (probe) m.probe('a');
  }
  expect(internal.hostTouches.size).toBeLessThan(90);
});

it('keeps scoped host reads for the frame that seeds the resident window', () => {
  const host = { x: 0 };
  const m = mix<string, { x: number }, typeof host>(K, {
    host,
    history: { ms: 100, inputs: true, tape, store: memoryStore() },
  });
  m.cue({
    patch: patch<string, { x: number }, unknown, typeof host>(
      0,
      (_phase, _subject, st) => ({ x: st.host.x }),
      { writes: ['x'], reads: ['x'] },
    ),
  });
  m.sync(0);
  m.probe('baseline');
  m.sync(100);
  host.x = 1;
  m.touch('player');
  expect(m.probe('player').x).toBe(1);
  host.x = 0;
  m.sync(200);
  m.sync(250);
  expect(m.project(160).probe('player').x).toBe(1);
});

it('archives distinct scoped snapshots and remembers the subject kind at the probe', () => {
  const host = { x: 0 };
  const store = memoryStore();
  const subject = { id: 'player' };
  const m = mix<typeof subject, { x: number }, typeof host>(K, {
    host,
    keyOf: (s) => s.id,
    history: { ms: 30, tape, store, inputs: true },
  });
  m.cue({
    patch: patch<typeof subject, { x: number }, unknown, typeof host>(
      1000,
      (_phase, _subject, setting) => ({ x: setting.host.x }),
      { writes: ['x'], reads: ['x'] },
    ),
  });
  const internal = m as Mixer<typeof subject, { x: number }>;
  m.sync(0);
  for (const value of [0, 1, 0]) {
    host.x = value;
    m.touch(subject);
    m.probe(subject);
  }
  if (internal.keys === null) throw new Error('expected keyed history');
  // The eviction-time identity index answers as if finalization dropped the key.
  vi.spyOn(internal.keys, 'weak').mockReturnValue(false);
  for (const stamp of [50, 100]) m.sync(stamp);
  const row = [...store.held.values()].find((r) => r.stream === 'host' && r.voice === 0);
  expect(row).toBeDefined();
  if (row === undefined) return;
  expect(objectPage(row)).toBe(true);
  expect(lifeData(row).data).toEqual([{ x: 1 }, { x: 0 }]);
});

it('archives a touched subject’s host value once a key that threw can be read', () => {
  const host = { x: 1 };
  const store = memoryStore();
  let fail = false;
  const subject = { id: 'player' };
  const m = mix<typeof subject, { x: number }, typeof host>(K, {
    host,
    keyOf: (s) => {
      if (fail) throw new Error('no key yet');
      return s.id;
    },
    history: { ms: 30, tape, store, inputs: true },
  });
  m.cue({
    patch: patch<typeof subject, { x: number }, unknown, typeof host>(
      1000,
      (_phase, _subject, setting) => ({ x: setting.host.x }),
      { writes: ['x'], reads: ['x'] },
    ),
  });
  m.sync(0);
  host.x = 2;
  m.touch(subject);
  // Not met yet: the mix keeps the key of a subject it has met, and asks no more.
  fail = true;
  expect(() => m.probe(subject)).toThrow('no key yet');
  fail = false;
  expect(m.probe(subject).x).toBe(2);
  for (const stamp of [50, 100]) m.sync(stamp);
  const row = [...store.held.values()].find((r) => r.stream === 'host' && r.voice === 0);
  expect(row?.subject).toBe('player');
  expect(row && lifeData(row).data).toEqual([{ x: 2 }]);
});

it('restores writable pages and archives new scope seen after a seek', async () => {
  const host = { x: 1 };
  const store = memoryStore();
  const m = mix<string, { x: number }, typeof host>(K, {
    host,
    history: { ms: 30, tape, store, inputs: true },
  });
  m.cue({
    patch: patch<string, { x: number }, unknown, typeof host>(
      1000,
      (_phase, _subject, setting) => ({ x: setting.host.x }),
      { writes: ['x'], reads: ['x'] },
    ),
  });
  const internal = m as Mixer<string, { x: number }>;
  m.sync(0);
  const frame = m.seq;
  m.touch('player');
  m.probe('player');
  m.sync(100);
  await m.prepare({ frame });
  m.seek({ frame });
  expect(internal.hostTouches.get(frame)?.pages?.has('player')).toBe(true);
  const revisited = m.seq;
  host.x = 2;
  m.touch('player');
  expect(m.probe('player').x).toBe(2);
  for (const stamp of [200, 250]) m.sync(stamp);
  const row = [...store.held.values()].find(
    (r) => r.stream === 'host' && r.voice === 0 && r.seq === revisited,
  );
  expect(row).toBeDefined();
  if (row !== undefined) expect(lifeData(row).data).toEqual([{ x: 2 }]);
});

it('reports stepped after a subject used a different host value earlier in the same frame', () => {
  const host = { x: 0, stamp: 0 };
  const m = mix<string, { x: number }, typeof host>(K, {
    host,
    history: { ms: 1000, every: 200, inputs: true },
  });
  m.cue({
    patch: patch<string, { x: number }, { total: number }, typeof host>(
      0,
      (_phase, _subject, st) => ({ x: st.state.total }),
      {
        writes: ['x'],
        reads: ['x'],
        state: () => ({ total: 0 }),
        step: (state, _dt, _subject, st) => {
          state.total += st.host.x;
        },
      },
    ),
    stepMs: 10,
  });
  const stamp = patch<string, { x: number }, unknown, typeof host>(0, () => ({ x: 0 }), {
    writes: ['x'],
    reads: ['stamp'],
  });
  m.cue({ patch: stamp, weight: 0, loop: true });
  for (const t of [0, 10, 20, 30, 40, 50]) {
    // An independent field forces a mix-wide snapshot before the two scoped touches.
    host.stamp = t;
    m.sync(t);
    m.probe('baseline');
    if (t === 30) {
      host.x = 1;
      m.touch('player');
      m.probe('player');
      host.x = 0;
      m.touch('player');
    }
    m.probe('player');
  }
  const projected = m.project(40);
  expect(projected.assess('baseline').x).toBe('exact');
  expect(projected.assess('player').x).toBe('stepped');
});

describe.each([
  ['in memory', false],
  ['paged out and prepared', true],
])('touches of the mix and of one subject in one frame, %s', (_how, paged) => {
  interface Host {
    x: number;
  }
  const reads = patch<string, { x: number }, { total: number }, Host>(
    0,
    (_phase, _subject, st) => ({ x: st.host.x }),
    {
      writes: ['x'],
      reads: ['x'],
      state: () => ({ total: 0 }),
      step: (state, _dt, _subject, st) => {
        state.total += st.host.x;
      },
      pack: (s) => s.total,
      unpack: (total) => ({ total: total as number }),
    },
  );

  /** Plays to 50, `at30` in place of the frame at 30, and reads that frame and the one after back. */
  async function played(
    at30: (m: Mix<string, { x: number }, Host>, host: Host) => void,
    onlyA = false,
  ) {
    const host = { x: 0 };
    const history = { ms: paged ? 20 : 1000, every: 1000, tape, inputs: true };
    const m = mix<string, { x: number }, Host>(K, {
      host,
      history: paged ? { ...history, store: memoryStore() } : history,
    });
    m.cue({ patch: reads, stepMs: 10 });
    let frame = 0;
    for (const t of [0, 10, 20, 30, 40, 50, 100, 150]) {
      m.sync(t);
      if (t === 30) {
        frame = m.seq;
        at30(m, host);
      }
      m.probe('a');
      if (t !== 30 || !onlyA) m.probe('b');
    }
    if (paged) await m.prepare(0);
    const watched = paged ? inspectPage(m as never, 'a', 30)?.pose : m.project(30).probe('a');
    if (paged) await m.prepare({ frame });
    const read = m.project({ frame });
    expect(watched).toEqual(read.probe('a'));
    return { read, after: m.project(40) };
  }

  it('keeps the value a step read before the whole mix was touched', async () => {
    const { read, after } = await played((m, host) => {
      m.probe('b');
      host.x = 1;
      m.touch('a');
      expect(m.probe('a').x).toBe(1);
      host.x = 0;
      m.touch();
      expect(m.probe('a').x).toBe(0);
    });
    expect(read.probe('a').x).toBe(0);
    expect(after.assess('a').x).toBe('stepped');
    expect(after.assess('b').x).toBe('exact');
  });

  it('keeps the value every subject read before a second touch of the mix', async () => {
    const { read, after } = await played((m, host) => {
      host.x = 1;
      m.touch();
      m.probe('a');
      host.x = 0;
      m.touch();
    });
    expect(read.probe('a').x).toBe(0);
    expect(after.assess('a').x).toBe('stepped');
  });

  it('keeps a touch of one subject made after one of the whole mix, another probed first', async () => {
    const { read } = await played((m, host) => {
      host.x = 1;
      m.touch();
      m.touch('a');
      expect(m.probe('b').x).toBe(1);
      host.x = 2;
      expect(m.probe('a').x).toBe(2);
      host.x = 0;
    });
    expect(read.probe('a').x).toBe(2);
    expect(read.probe('b').x).toBe(1);
  });

  it('keeps a touch of one subject out of what another reads back', async () => {
    const { read } = await played((m, host) => {
      expect(m.probe('b').x).toBe(0);
      host.x = 1;
      m.touch('a');
      expect(m.probe('a').x).toBe(1);
      host.x = 0;
    });
    expect(read.probe('a').x).toBe(1);
    expect(read.probe('b').x).toBe(0);
  });

  it('records a whole-mix touch when the first probe had an older unread scoped touch', async () => {
    const { read } = await played((m, host) => {
      host.x = 1;
      m.touch('a');
      host.x = 2;
      m.touch();
      expect(m.probe('a').x).toBe(2);
    }, true);
    expect(read.probe('b').x).toBe(2);
  });

  it('reads the whole mix’s value where it was touched after one subject, another probed first', async () => {
    const { read } = await played((m, host) => {
      host.x = 1;
      m.touch('a');
      m.probe('a');
      host.x = 2;
      m.touch();
      expect(m.probe('b').x).toBe(2);
      expect(m.probe('a').x).toBe(2);
      host.x = 0;
    });
    expect(read.probe('a').x).toBe(2);
    expect(read.probe('b').x).toBe(2);
  });
});

it('records a host field first read by a voice cued after the frame was probed', () => {
  const host = { x: 1, y: 2 };
  const m = mix<string, { x: number }, typeof host>(K, {
    host,
    history: { ms: 1000, tape, inputs: true },
  });
  const reading = (field: 'x' | 'y') =>
    patch<string, { x: number }, unknown, typeof host>(
      1000,
      (_phase, _subject, st) => ({ x: st.host[field] }),
      { writes: ['x'], reads: [field] },
    );
  m.cue({ patch: reading('x') });
  m.sync(0);
  m.probe('a');
  m.sync(10);
  m.probe('a');
  m.cue({ patch: reading('y') });
  expect(m.probe('a').x).toBe(3);
  m.sync(20);
  host.y = 5;
  m.sync(30);
  m.probe('a');
  expect(m.project(15).assess('a').x).toBe('exact');
  expect(m.project(15).probe('a').x).toBe(3);
});

it('reads a paged frame in the debugger with a child its owner was sought into after the read', async () => {
  const m = mix<string, { x: number }>(kit<{ x: number }>({ x: sum() }), {
    history: { ms: 100, every: 50, tape, store: memoryStore() },
  });
  m.sync(0);
  const owner = m.owns({});
  m.cue({
    patch: patch<string, { x: number }>(1000, (p) => ({ x: 10 + 100 * p }), { writes: ['x'] }),
    start: 500,
    seek: 300,
    freeze: 'before',
    owner,
  });
  m.sync(100);
  expect(m.probe('a').x).toBe(40);
  owner.seek(600);
  for (let t = 120; t <= 600; t += 20) {
    m.sync(t);
    m.probe('a');
  }
  await m.prepare(100);
  expect(inspectPage(m as never, 'a', 100)?.pose).toEqual({ x: 40 });
});

it('prepares scoped input changes since a checkpoint with a minimal store', async () => {
  const disk = memoryStore();
  const minimum = {
    ...disk,
    async load(t: number, frame?: number) {
      const rows = await disk.load(t);
      const key = (r: Paged) => JSON.stringify([r.mix, r.stream, r.voice, r.subject]);
      if (frame !== undefined) {
        const last = new Map<string, number>();
        for (const r of rows)
          if (r.seq <= frame) last.set(key(r), Math.max(r.seq, last.get(key(r)) ?? 0));
        return rows.filter((r) => r.seq >= (last.get(key(r)) ?? 0));
      }
      const latest = new Map<string, number>();
      for (const r of rows)
        if (r.at <= t) latest.set(key(r), Math.max(r.at, latest.get(key(r)) ?? -Infinity));
      return rows.filter((r) => r.at > t || r.at === latest.get(key(r)));
    },
  };
  const run = async (store: typeof minimum | undefined, numbered = false) => {
    const host = { x: 0 };
    const m = mix<string, { x: number }, typeof host>(K, {
      host,
      history: { ms: store === undefined ? 1000 : 50, every: 200, inputs: true, tape, store },
    });
    m.cue({
      patch: patch<string, { x: number }, { total: number }, typeof host>(
        0,
        (_phase, _subject, st) => ({ x: st.state.total }),
        {
          writes: ['x'],
          reads: ['x'],
          state: () => ({ total: 0 }),
          step: (state, _dt, _subject, st) => {
            state.total += st.host.x;
          },
          pack: (state) => state.total,
          unpack: (data) => ({ total: data as number }),
        },
      ),
      stepMs: 10,
    });
    for (const t of [0, 10, 20, 30, 40]) {
      m.sync(t);
      m.probe('baseline');
      if (t === 20 || t === 30) {
        host.x = t === 20 ? 1 : 0;
        m.touch('player');
      }
      m.probe('player');
      host.x = 0;
    }
    const frame = m.seq;
    m.sync(100);
    m.sync(150);
    const to = numbered ? { frame } : 40;
    if (store !== undefined) await m.prepare(to);
    return m.project(to).assess('player').x;
  };
  expect(await run(undefined)).toBe('stepped');
  expect(await run(minimum)).toBe('stepped');
  expect(await run(minimum, true)).toBe('stepped');
});

it.each(['seek', 'drive'])(
  'finishes a forward %s when deferred voice paging fails',
  async (advance) => {
    const disk = memoryStore();
    const fault = new Error('voice page failed');
    let failed = false;
    const store = {
      ...disk,
      page(out: readonly Paged[]) {
        if (!failed && out.some((r) => r.stream === 'voice')) {
          failed = true;
          throw fault;
        }
        disk.page(out);
      },
    };
    const refused: unknown[] = [];
    const finite = patch<string, { x: number }, number>(20, () => ({ x: 1 }), {
      writes: ['x'],
      state: () => 1,
      pack: (state) => {
        try {
          a.cue({ patch: finite });
        } catch (error) {
          refused.push(error);
        }
        return state;
      },
      unpack: (state) => state as number,
    });
    const t = transport({
      history: { ms: 100, every: 0, tape, store, revive: () => ({ patch: finite }) },
      seek: 'jump',
    });
    const a = mix<string, { x: number }>(K, { name: 'a', transport: t });
    const b = mix<string, { x: number }>(K, { name: 'b', transport: t });
    t.sync(0);
    a.cue({ patch: finite, as: { kind: 'finite', data: null }, subjects: ['s'] });
    a.probe('s');
    t.sync(30);
    const live = b.cue({ patch: patch(150, () => ({ x: 1 }), { writes: ['x'] }) });
    t.sync(40);
    let done = false;
    void live.done.then(() => {
      done = true;
    });
    const heard: number[] = [];
    let timestamp = 40;
    if (advance === 'drive') {
      t.rate = -1;
      t.sync(50);
      expect(t.now).toBe(30);
      t.rate = 1;
      timestamp = 270;
    }
    const played = a.played;
    t.onSeek(({ at }) => heard.push(at));
    expect(() => (advance === 'drive' ? t.sync(timestamp) : t.seek(250))).toThrow(fault);
    expect(a.played - played).toBe(advance === 'drive' ? 220 : 0);
    await Promise.resolve();
    expect([done, heard, t.now]).toEqual([true, [250], 250]);
    expect(refused).toContainEqual(
      expect.objectContaining({ message: expect.stringMatching(/cannot cue/) }),
    );
    t.sync(timestamp + 10);
    expect(t.now).toBe(260);
    expect([...disk.held.values()].some((r) => r.stream === 'voice' && r.mix === 'a')).toBe(true);
  },
);

it('keeps the current frame when the store rejects a rewind cut', () => {
  const disk = memoryStore();
  let fail = false;
  const fault = new Error('cut failed');
  const store = {
    ...disk,
    cut(seq: number) {
      if (fail) throw fault;
      disk.cut(seq);
    },
  };
  const m = mix<string, { x: number }>(K, { history: { ms: 100, tape, store } });
  m.sync(0);
  m.sync(100);
  const frame = m.seq;
  fail = true;
  expect(() => m.seek(0)).toThrow(fault);
  fail = false;
  expect([m.seq, m.now]).toEqual([frame, 100]);
  m.seek(200);
  expect(m.now).toBe(200);
});

it('keeps the checkpoint for a cached probe when archiving an older checkpoint throws', () => {
  const disk = memoryStore();
  const fault = new Error('checkpoint page failed');
  let fail = true;
  const store = {
    ...disk,
    page(rows: readonly Paged[]) {
      if (fail && rows.some((row) => row.stream === 'snap')) {
        fail = false;
        throw fault;
      }
      disk.page(rows);
    },
  };
  const m = mix<string, { x: number }>(K, {
    lanes: false,
    history: { ms: 50, tape, every: 0, store },
  }) as Mixer<string, { x: number }>;
  m.cue({
    patch: patch<string, { x: number }, { count: number }>(
      0,
      (_p, _s, st) => ({ x: st.state.count }),
      {
        writes: ['x'],
        state: () => ({ count: 0 }),
        step: (state) => {
          state.count++;
        },
        pack: (state) => state.count,
        unpack: (data) => ({ count: data as number }),
      },
    ),
  });
  m.sync(0);
  m.probe('a');
  m.sync(25);
  m.probe('a');
  m.sync(100);
  expect(() => m.probe('a')).toThrow(fault);
  expect(m.probe('a').x).toBe(2);
  expect(m.cued[0]?.subjects.get('a')?.snaps?.at(-1)?.seq).toBe(m.seq);
});

it('loads scoped host rows at the checkpoint time for a numbered preparation', async () => {
  const base = { mix: 'player', at: 100, subject: 'a' };
  const snap: Paged = { ...base, stream: 'snap', voice: 1, seq: 1, data: { stepped: 100 } };
  const touch: Paged = { ...base, stream: 'host', voice: 0, seq: 3, data: [{ x: 0 }] };
  const earlier: Paged = { ...touch, seq: 2, data: [{ x: 1 }] };
  const load = vi.fn(async (_time: number, frame?: number) =>
    frame === undefined ? [snap, earlier, touch] : [snap, touch],
  );
  const t = transport({ history: { ms: 50, store: { ...memoryStore(), load } } });
  await t.prepare({ frame: 4 });
  expect(load).toHaveBeenLastCalledWith(100);
});

it('blocks a revive callback from installing the live page during inspection', async () => {
  const finite = patch<string, { x: number }>(100, () => ({ x: 2 }), { writes: ['x'] });
  const refused: unknown[] = [];
  let calls = 0;
  const t = transport({
    history: {
      ms: 100,
      tape,
      store: memoryStore(),
      revive: () => {
        if (++calls === 1) {
          try {
            b.project(50);
          } catch (error) {
            refused.push(error);
          }
        }
        return { patch: finite, subjects: ['a'] };
      },
    },
  });
  const a = mix<string, { x: number }>(K, { transport: t, name: 'a' });
  const b = mix<string, { x: number }>(K, { transport: t, name: 'b' });
  t.sync(0);
  a.cue({ patch: finite, subjects: ['a'], as: { kind: 'finite', data: null } });
  t.sync(50);
  expect(a.probe('a').x).toBe(2);
  t.sync(150);
  t.sync(300);
  await t.prepare(50);
  expect(inspectPage(a as never, 'a', 50)?.pose).toEqual({ x: 2 });
  expect(calls).toBe(1);
  expect(refused).toEqual([
    expect.objectContaining({ message: expect.stringContaining('being restored') }),
  ]);
  expect(a.project(50).probe('a').x).toBe(2);
});

it('leaves the live motion registry alone when inspecting an archived voice', async () => {
  const moving = tween<string, { x: number }>('x', { from: 0, to: 100, ms: 100 });
  const m = mix<string, { x: number }>(K, {
    history: { ms: 100, tape, store: memoryStore(), revive: () => ({ patch: moving }) },
  });
  const mixer = m as Mixer<string, { x: number }>;
  m.sync(0);
  const voice = m.cue({ patch: moving, as: { kind: 'motion', data: null } });
  m.sync(50);
  const pose = m.probe('a');
  m.sync(150);
  voice.fade({ over: 0 });
  m.sync(300);
  await m.prepare(50);
  const registry = [...mixer.playedMotions];
  expect(inspectPage(m as never, 'a', 50)?.pose).toEqual(pose);
  expect([...mixer.playedMotions]).toEqual(registry);
});
it('inspects an archived motion with inherited voice options', async () => {
  const moving = tween<string, { x: number }>('x', { from: 0, to: 100, ms: 100 });
  class Spec {
    patch = moving;
    get weight() {
      return 0.5;
    }
    get subjects() {
      return ['a'];
    }
  }
  const m = mix<string, { x: number }>(K, {
    history: { ms: 100, tape, store: memoryStore(), revive: () => new Spec() },
  });
  m.sync(0);
  const voice = m.cue({
    ...new Spec(),
    weight: 0.5,
    subjects: ['a'],
    as: { kind: 'motion', data: null },
  });
  m.sync(50);
  const pose = m.probe('a');
  m.sync(150);
  voice.fade({ over: 0 });
  m.sync(300);
  await m.prepare(50);
  expect(inspectPage(m as never, 'a', 50)?.pose).toEqual(pose);
  expect(inspectPage(m as never, 'b', 50)?.pose).toEqual({ x: 0 });
  expect(m.project(50).probe('a')).toEqual(pose);
});

it.each([false, true])(
  'inspects reused motion runs without mixing archived owners (later also archived %s)',
  async (archived) => {
    const store = memoryStore();
    const motion = tween<string, { x: number }>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
    const m = mix<string, { x: number }>(K, {
      history: {
        ms: 100,
        every: 0,
        tape,
        store,
        revive: () => ({ patch: motion, subjects: ['a'] }),
      },
    });
    m.sync(0);
    const first = m.cue({ patch: motion, subjects: ['a'], as: { kind: 'first', data: null } });
    m.probe('a');
    first.to('a', 20);
    m.sync(30);
    m.probe('a');
    first.fade({ over: 0 });
    m.sync(40);
    const later = m.cue({ patch: motion, subjects: ['a'], as: { kind: 'later', data: null } });
    m.probe('a');
    later.to('a', 100);
    m.sync(80);
    const wanted = m.probe('a');
    for (const at of [100, 140, 180, 220, 260]) {
      m.sync(at);
      later.to('a', at);
      m.probe('a');
    }
    if (archived) {
      later.fade({ over: 0 });
      m.sync(500);
    }
    expect([...store.held.values()].some((row) => row.stream === 'stretch')).toBe(true);
    await m.prepare(80);
    expect(inspectPage(m as never, 'a', 80)?.pose).toEqual(wanted);
    expect(m.project(80).probe('a')).toEqual(wanted);
  },
);

it('keeps the first registered key when keyOf probes its own subject', () => {
  const subject = {};
  let nested = false;
  const m = mix<typeof subject, { x: number }>(K, {
    history: { ms: 30, tape, store: memoryStore() },
    keyOf: () => {
      if (nested) return 'inner';
      nested = true;
      m.probe(subject);
      return 'outer';
    },
  }) as Mixer<typeof subject, { x: number }>;
  m.sync(0);
  m.cue({ patch: patch(100, () => ({ x: 1 }), { writes: ['x'] }) });
  expect(m.keys?.key(subject)).toBe('inner');
  expect(m.keys?.known(subject)).toBe('inner');
  expect([...(m.cued[0]?.keyed ?? [])]).toEqual(['inner']);
  m.drop(subject);
  expect(m.cued[0]?.keyed?.size).toBe(0);
  m.close();
});

it.each([false, true])(
  'releases a paging key after seeking before its meeting (fade %s)',
  (fade) => {
    const m = mix<string, { x: number }>(K, {
      history: { ms: 300, tape, store: memoryStore() },
    }) as Mixer<string, { x: number }>;
    m.sync(0);
    const h = m.cue({
      patch: patch<string, { x: number }, object>(1000, () => ({ x: 1 }), {
        writes: ['x'],
        state: () => ({}),
        pack: () => 0,
        unpack: () => ({}),
      }),
    });
    m.sync(20);
    m.sync(40);
    m.probe('late');
    m.sync(60);
    m.seek(20);
    const voice = m.cued[0];
    expect(voice?.keyed?.has('late')).toBe(true);
    if (fade) h.fade({ subject: 'late', over: 0 });
    else m.drop('late');
    expect(voice?.keyed?.has('late')).toBe(false);
    m.close();
  },
);

it('expires motion meeting removals from the middle of a held run', () => {
  const m = mix<object, { x: number }>(K, { history: { ms: 50, tape } }) as Mixer<
    object,
    { x: number }
  >;
  m.sync(0);
  m.cue({ patch: tween('x', { from: 0, to: 1, ms: 1000 }), stagger: () => 500, loop: true });
  m.sync(10);
  m.rate = 0;
  m.sync(20);
  const subjects = Array.from({ length: 40 }, () => ({}));
  for (const a of subjects) m.probe(a);
  m.sync(21);
  for (const a of subjects) m.drop(a);
  const voice = m.cued[0];
  expect(voice?.metRead?.length).toBe(40);
  for (let stamp = 22; stamp <= 150; stamp++) m.sync(stamp);
  expect(m.transport.frames.cuts).toBeGreaterThan(0);
  expect(voice?.metRead).toBeNull();
  m.close();
});
