import { createHistory as tape } from '@weasel-js/history';
import { expect, it, vi } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { GONE, HistoryMiss, Keys } from '../../../src/engine/history/paging.js';
import { pin } from '../../../src/engine/history/seek/entry.js';
import { cover } from '../../../src/engine/history/unpage.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import type { Paged } from '../../../src/types.js';
import { patch } from '../../../src/values/motion/patch.js';
import { memoryStore } from '../../store.js';

const K = kit<{ x: number }>({ x: sum() });

it.each([false, true])(
  'pages a grid leaving at the numbered read boundary (held %s)',
  async (held) => {
    const store = memoryStore();
    const m = mix<string, { x: number }>(K, { grid: 100, history: { ms: 100, tape, store } });
    const owner = {};
    m.sync(100);
    m.cue({
      patch: patch<string, { x: number }>(
        1000,
        (_phase, _s, settings) => ({
          x: ++settings.keep(owner, () => ({ count: 0 })).count,
        }),
        { writes: ['x'] },
      ),
    });
    const frame = m.seq;
    const pose = m.probe('a');
    m.drop('a');
    m.sync(220);
    if (held) {
      m.rate = 0;
      m.sync(230);
    }
    expect(() => m.project({ frame }).probe('a')).toThrow(HistoryMiss);
    await m.prepare({ frame });
    expect(m.project({ frame }).probe('a')).toEqual(pose);
  },
);

it('prepares paged frames even when their paused time is still in memory', async () => {
  const store = memoryStore();
  const m = mix<string, { x: number }>(K, { history: { ms: 100, tape, store } });
  m.sync(0);
  m.sync(100);
  m.rate = 0;
  m.sync(110);
  const frame = m.seq;
  m.sync(120);
  m.rate = 1;
  m.sync(220);

  expect([...store.held.values()].some((p) => p.stream === 'frame' && p.seq === frame)).toBe(true);
  await m.prepare({ frame });
  expect(m.project({ frame }).timestamp).toBe(100);
  m.seek({ frame });
  expect(m.now).toBe(100);
});

it('loads nothing for a numbered frame in memory that shares its time with a paged one', async () => {
  const disk = memoryStore();
  let down = true;
  const store = {
    ...disk,
    load: (t: number) => (down ? Promise.reject(new Error('store down')) : disk.load(t)),
  };
  const m = mix<string, { x: number }>(K, { history: { ms: 100, tape, store } });
  m.sync(0);
  m.sync(100);
  m.rate = 0;
  m.sync(110);
  const older = m.seq;
  m.sync(120);
  m.rate = 1;
  m.sync(220);
  m.rate = 0;
  m.sync(230);
  const paged = [...disk.held.values()].filter((p) => p.stream === 'frame' && p.at === 100);
  expect(paged.some((p) => p.seq === older)).toBe(true);
  const resident = Math.max(...paged.map((p) => p.seq)) + 1;

  await m.prepare({ frame: resident });
  expect(m.project({ frame: resident }).timestamp).toBe(100);
  await expect(m.prepare({ frame: older })).rejects.toThrow('store down');
  await expect(m.prepare(100)).rejects.toThrow('store down');
  down = false;
  await m.prepare({ frame: older });
  expect(m.project({ frame: older }).timestamp).toBe(100);
  m.seek({ frame: resident });
  expect(m.now).toBe(100);
});

it('keeps older prepared frames available after preparing a later time', async () => {
  const m = mix<string, { x: number }>(K, { history: { ms: 100, tape, store: memoryStore() } });
  for (const at of [0, 100, 200, 300, 500]) m.sync(at);
  expect(m.horizon).toBeGreaterThan(200);
  await m.prepare(100);
  await m.prepare(200);
  expect(m.project(100).timestamp).toBe(100);
});

it('prepares frames paged after the store took its asynchronous snapshot', async () => {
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
  const m = mix<string, { x: number }>(K, { history: { ms: 100, tape, store } });
  m.sync(0);
  const older = m.seq;
  for (const t of [100, 200]) m.sync(t);
  const frame = m.seq;
  m.sync(300);
  await expect(m.prepare(Number.NaN)).rejects.toThrow(RangeError);
  const pending = m.prepare({ frame: older });
  await Promise.resolve();
  m.sync(500);
  expect(snapshot.some((p) => p.stream === 'frame' && p.seq === frame)).toBe(false);
  expect([...disk.held.values()].some((p) => p.stream === 'frame' && p.seq === frame)).toBe(true);
  finish(snapshot);
  await pending;
  expect(m.project({ frame }).timestamp).toBe(200);
});

it('keeps outgoing frames when the store rejects a page', () => {
  const disk = memoryStore();
  let fail = false;
  const store = {
    ...disk,
    page(out: readonly Paged[]) {
      if (fail) throw new Error('store failed');
      disk.page(out);
    },
  };
  const m = mix<string, { x: number }>(K, { history: { ms: 100, tape, store } });
  m.sync(0);
  const frame = m.seq;
  m.announce('beat', { at: 10 });
  m.sync(50);
  fail = true;
  expect(() => m.sync(300)).toThrow('store failed');
  fail = false;
  m.sync(350);
  expect([...disk.held.values()].some((p) => p.stream === 'frame' && p.seq === frame)).toBe(true);
  expect([...disk.held.values()].some((p) => p.stream === 'mark')).toBe(true);
});

it('projects the early control value when early and late weights share a paged frame', async () => {
  const store = memoryStore();
  const m = mix<string, { x: number }>(K, { history: { ms: 50, tape, store } });
  const constant = patch<string, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] });
  m.sync(0);
  const h = m.cue({ patch: constant, subjects: ['a'] });
  m.sync(16);
  const frame = m.seq;
  h.weight = 0.25;
  const early = m.probe('a').x;
  h.weight = 0.75;
  m.sync(32);
  h.weight = 0.5;
  m.sync(128);
  h.weight = 0.8;

  expect(early).toBe(0.25);
  expect([...store.held.values()].some((p) => p.stream === 'controls' && p.seq === frame)).toBe(
    true,
  );
  await m.prepare({ frame });
  expect(m.project({ frame }).probe('a').x).toBe(early);
});

it('keeps a mark selected by the combination of name and tag on its score', () => {
  const m = mix<string, { x: number }>(K, { history: { ms: 100, tape, store: memoryStore() } });
  m.sync(0);
  for (const [at, name, tag] of [
    [100, 'beat', 'blue'],
    [200, 'pulse', 'red'],
    [300, 'beat', 'red'],
    [400, 'beat', 'blue'],
    [500, 'pulse', 'red'],
  ] as const) {
    m.sync(at);
    m.announce(name, { at, score: 'song', tags: [tag] });
  }
  m.sync(750);
  const h = m.cue({
    patch: patch<string, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
    score: 'song',
    anchor: { start: { with: { score: 'song', name: 'beat', tag: 'red' } } },
  });
  expect(h.elapsed).toBe(450);
});

it('keeps the latest mark known at a recent frame after rewinding to it', () => {
  const m = mix<string, { x: number }>(K, { history: { ms: 150, tape, store: memoryStore() } });
  m.sync(0);
  for (const at of [550, 580, 610, 700, 720, 800]) {
    m.sync(at);
    if (at !== 700 && at !== 800) m.announce('beat', { at });
  }
  m.seek(700);
  const h = m.cue({
    patch: patch<string, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
    anchor: { start: { with: 'beat' } },
  });
  expect(h.elapsed).toBe(90);
});

it('retains a preparation when the store has no frame at the requested time', async () => {
  const store = memoryStore();
  const m = mix<string, { x: number }>(K, { history: { ms: 100, tape, store } }) as Mixer<
    string,
    { x: number }
  >;
  for (const t of [0, 100, 200, 300, 500]) m.sync(t);
  for (const [key, p] of store.held) if (p.at <= 100) store.held.delete(key);
  await m.prepare(100);
  const loaded = m.transport.pager?.loaded;
  const floor = m.transport.floor;
  expect(() => m.seek(100)).toThrow();
  expect(m.now).toBe(500);
  expect(m.transport.floor).toBe(floor);
  expect(m.transport.pager?.loaded).toBe(loaded);
});

it('restores each announcement once when the loaded page repeats it', async () => {
  const disk = memoryStore();
  const store = {
    ...disk,
    async load(t: number) {
      const records = await disk.load(t);
      return [...records, ...records.filter((r) => r.stream === 'mark')];
    },
  };
  const m = mix<string, { x: number }>(K, { history: { ms: 100, tape, store } }) as Mixer<
    string,
    { x: number }
  >;
  for (const at of [0, 50, 100, 150, 400]) {
    m.sync(at);
    if (at < 400) m.announce('beat', { at });
  }
  await m.prepare(0);
  expect(cover(m.transport, 0)).toBe(true);
  expect(m.transport.announced.filter((r) => r.name === 'beat').map((r) => r.at)).toEqual([
    0, 50, 100, 150,
  ]);
});

it('does not substitute a primitive storage key for a collected object subject', () => {
  const keys = new Keys(() => 'subject');
  const object = {};
  expect(keys.key(object)).toBe('subject');
  expect(keys.subject('subject')).toBe(object);
  const ref = vi.spyOn(WeakRef.prototype, 'deref').mockReturnValue(undefined);
  try {
    expect(typeof keys.subject('subject')).toBe('symbol');
    expect(keys.subject('subject')).toBe(GONE);
    expect(keys.subject('primitive')).toBe('primitive');
  } finally {
    ref.mockRestore();
  }
});

it('restores a paged same-frame snapshot to the new subject life', async () => {
  type Pose = { x: number };
  const store = memoryStore();
  const m = mix<string, Pose>(K, { history: { ms: 100, every: 0, tape, store } }) as Mixer<
    string,
    Pose
  >;
  const value = patch<string, Pose, { x: number }>(0, (_p, _s, h) => ({ x: h.state.x }), {
    writes: ['x'],
    state: () => ({ x: 0 }),
    pack: (state) => state.x,
    unpack: (x) => ({ x: x as number }),
    step: (s, dt) => {
      s.x += dt;
    },
  });
  m.sync(0);
  m.cue({ patch: value });
  m.probe('a');
  m.sync(50);
  m.drop('a');
  const dropped = m.seq;
  m.probe('a');
  for (const t of [100, 200, 300, 400]) {
    m.sync(t);
    m.probe('a');
  }
  expect([...store.held.values()].some((r) => r.stream === 'snap' && r.seq === dropped)).toBe(true);
  await m.prepare(50);
  expect(cover(m.transport, 50)).toBe(true);
  const voice = m.cued[0];
  expect(voice?.subjects.get('a')?.snaps?.some((r) => r.seq === dropped)).toBe(true);
  expect(voice?.left?.of('a')[0]?.held?.snaps?.some((r) => r.seq === dropped)).toBe(false);
});

it('asks a bounded store for the snapshot before a numbered paused frame', async () => {
  const disk = memoryStore();
  const store = {
    ...disk,
    async load(t: number, frame?: number) {
      const byKey = new Map<string, Paged[]>();
      for (const r of await disk.load(t)) {
        const key = JSON.stringify([r.mix, r.stream, r.voice, r.subject]);
        const group = byKey.get(key);
        if (group === undefined) byKey.set(key, [r]);
        else group.push(r);
      }
      return [...byKey.values()].flatMap((group) => {
        const order = (r: Paged) => (frame === undefined ? r.at : r.seq);
        const to = frame ?? t;
        const bound = Math.max(-Infinity, ...group.map(order).filter((n) => n <= to));
        return group.filter((r) => order(r) >= bound);
      });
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
  const transport = (m as Mixer<string, { x: number }>).transport;
  // A history stream can move the horizon ahead of a frame whose time is still known.
  transport.floor = 101;
  store.page([
    { mix: '', stream: 'snap', voice: 1, subject: 'a', seq: frame - 1, at: 90, data: 1 },
    { mix: '', stream: 'snap', voice: 1, subject: 'a', seq: frame + 1, at: 100, data: 2 },
  ]);
  await m.prepare(100);
  expect(() => m.project({ frame })).toThrow(/prepare/);
  expect(() => m.seek({ frame })).toThrow(/prepare/);
  await m.prepare({ frame });
  const archived = transport.pager?.loaded?.records;
  expect(archived?.filter((r) => r.stream === 'snap').map((r) => r.data)).toEqual([1, 2]);
});

it('keeps the number of a queued seek when its paused frame pages out', async () => {
  const store = memoryStore();
  const m = mix<string, { x: number }>(K, { history: { ms: 30, tape, store } });
  m.sync(0);
  m.sync(100);
  m.rate = 0;
  m.sync(110);
  const frame = m.seq;
  m.sync(120);
  const landing = pin((m as Mixer<string, { x: number }>).transport, { frame });
  m.rate = 1;
  m.sync(220);
  m.sync(320);
  expect([...store.held.values()].some((r) => r.stream === 'frame' && r.seq === frame)).toBe(true);
  await m.prepare({ frame });
  expect(landing()).toEqual({ frame });
});
