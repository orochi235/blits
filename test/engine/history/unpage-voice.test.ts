import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { rebuildMark } from '../../../src/engine/fold/step-sends.js';
import { hasLeavings } from '../../../src/engine/history/leave-expiry.js';
import { type PackedRecord, packHeld, unpackHeld } from '../../../src/engine/history/pack.js';
import { lifeData } from '../../../src/engine/history/paging.js';
import type { LivesLog } from '../../../src/engine/history/sent-pages.js';
import { cover } from '../../../src/engine/history/unpage.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { releaseGone } from '../../../src/engine/voice/gone/release.js';
import { patch } from '../../../src/values/motion/patch.js';
import { memoryStore } from '../../store.js';

const K = kit<{ x: number }>({ x: sum() });

it('clears a compacted mark gap after restoring its independently keyed rows', async () => {
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, tape, store: memoryStore() },
  }) as Mixer<string, { x: number }>;
  m.sync(0);
  for (const at of [10, 20, 30]) m.announce('beat', { at });
  for (const at of [50, 100, 150]) m.sync(at);
  expect(m.transport.pager?.markGaps.own.get(m.slot)?.[0]?.time).toBe(20);
  await m.prepare(50);
  expect(cover(m.transport, 50)).toBe(true);
  expect(
    m
      .marks(0, 40)
      .filter((mark) => mark.name === 'beat')
      .map((mark) => mark.timestamp),
  ).toEqual([10, 20, 30]);
});

it('restores the rebuild boundary from one compact sent row', async () => {
  const disk = memoryStore();
  const store = {
    ...disk,
    async load(t: number) {
      const rows = await disk.load(t);
      const last = rows.filter((r) => r.stream === 'sent' && r.at <= t).at(-1);
      return rows.filter((r) => r.stream !== 'sent' || r === last || r.at > t);
    },
  };
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, every: 200, tape, store },
    stepMs: 10,
  }) as Mixer<string, { x: number }>;
  m.sync(0);
  const h = m.cue({
    patch: patch<string, { x: number }, { n: number }>(
      1000,
      (_phase, _subject, st) => ({ x: st.state.n }),
      {
        writes: ['x'],
        state: () => ({ n: 0 }),
        step: (state, _dt, _subject, setting) => {
          setting.send(++state.n);
        },
        pack: (state) => ({ ...state }),
        unpack: (data) => ({ ...(data as { n: number }) }),
      },
    ),
  });
  let rebuilt = -1;
  for (let at = 0; at <= 250; at += 10) {
    m.sync(at);
    if (at === 50) {
      h.seek(0);
      rebuilt = m.seq;
    }
    m.probe('player');
    m.drain();
  }
  const saved = [...disk.held.values()].find((r) => r.stream === 'sent' && r.at === 80);
  expect(saved).toBeDefined();
  if (saved === undefined) return;
  expect(lifeData(saved).data).toMatchObject({ rebuilt: { seq: rebuilt, at: 50 } });
  await m.prepare(80);
  expect(cover(m.transport, 80)).toBe(true);
  const held = m.cued[0]?.subjects.get('player');
  const sends = held === undefined ? undefined : m.sends?.get(held);
  expect(sends?.slice(3, 9)).toEqual([rebuilt, 50, rebuildMark(1), saved.seq, 80, 3]);
});

it('restores the count of a life that sent in the frame an earlier life of its subject left', async () => {
  const store = memoryStore();
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, every: 0, tape, store },
    stepMs: 10,
  }) as Mixer<string, { x: number }>;
  m.sync(0);
  m.cue({
    patch: patch<string, { x: number }, { n: number }>(
      1000,
      (_phase, _subject, st) => ({ x: st.state.n }),
      {
        writes: ['x'],
        state: () => ({ n: 0 }),
        step: (state, _dt, _subject, setting) => {
          setting.send(++state.n);
        },
        pack: (state) => ({ ...state }),
        unpack: (data) => ({ ...(data as { n: number }) }),
      },
    ),
  });
  m.sync(50);
  m.probe('a');
  m.drop('a');
  m.probe('a');
  const second = m.cued[0]?.subjects.get('a');
  const sent = second === undefined ? undefined : m.sends?.get(second)?.at(-1);
  m.drain();
  const frame = m.seq;
  for (let at = 60; at <= 200; at += 10) {
    m.sync(at);
    m.probe('a');
    m.drain();
  }
  await m.prepare({ frame });
  m.seek({ frame });
  const live = m.cued[0]?.subjects.get('a');
  expect(sent).toBe(5);
  expect(live === undefined ? undefined : m.resent?.get(live)).toBe(sent);
});

it('retries a leaving pack without dropping send counts archived for the earlier life', () => {
  const store = memoryStore();
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, every: 0, tape, store },
    stepMs: 10,
  });
  let reject = false;
  m.sync(0);
  m.cue({
    patch: patch<string, { x: number }, { n: number }>(
      1000,
      (_phase, _subject, setting) => ({ x: setting.state.n }),
      {
        writes: ['x'],
        state: () => ({ n: 0 }),
        step: (state, _dt, _subject, setting) => setting.send(++state.n),
        pack(state) {
          if (reject) throw new Error('bad pack');
          return state.n;
        },
        unpack: (n) => ({ n: n as number }),
      },
    ),
  });
  m.sync(50);
  m.probe('a');
  m.drop('a');
  m.probe('a');
  const frame = m.seq;
  const sent = () => [...store.held.values()].find((r) => r.stream === 'sent' && r.seq === frame);
  m.sync(100);
  expect(sent()).toBeDefined();
  m.drop('a');
  reject = true;
  expect(() => m.sync(150)).toThrow('bad pack');
  reject = false;
  m.sync(160);
  expect(sent()?.data).toMatchObject({ lives: [{}, {}] });
});

it('restores a live patch’s keeps by owner when its next sample changes call order', () => {
  const a = {};
  const b = {};
  let reversed = false;
  const m = mix<string, { x: number }>(K) as Mixer<string, { x: number }>;
  m.sync(0);
  m.cue({
    patch: patch<string, { x: number }>(
      100,
      (_phase, _subject, setting) => {
        const owners = reversed ? [b, a] : [a, b];
        const [first, second] = owners.map((owner) =>
          setting.keep(owner, () => ({
            n: owner === a ? 1 : 9,
          })),
        );
        if (first === undefined || second === undefined) throw new Error('missing keep');
        if (!reversed) first.n = 3;
        return { x: first.n - second.n };
      },
      { writes: ['x'] },
    ),
  });
  expect(m.probe('row').x).toBe(-6);
  const voice = m.cued[0];
  const held = voice?.subjects.get('row');
  if (voice === undefined || held === undefined) throw new Error('missing archived record');
  const packed = structuredClone(packHeld(voice, held));
  voice.keepOn = unpackHeld(voice, packed);
  reversed = true;
  expect(voice.patch.at(0.25, 'row', voice.setting).x).toBe(6);
});

/** A patch that sends once a step, its state packed by `pack`. */
const sender = (pack: (state: { n: number }) => unknown = (state) => ({ ...state })) =>
  patch<string, { x: number }, { n: number }>(1000, (_phase, _subject, st) => ({ x: st.state.n }), {
    writes: ['x'],
    state: () => ({ n: 0 }),
    step: (state, _dt, subject, setting) => {
      state.n += subject === 'b' ? 2 : 1;
      setting.send(state.n);
    },
    pack,
    unpack: (data) => ({ ...(data as { n: number }) }),
  });

it('pages the sends of a pause’s earlier frames before memory lets go of them', async () => {
  const store = memoryStore();
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, every: 0, tape, store },
    stepMs: 10,
    lanes: false,
  }) as Mixer<string, { x: number }>;
  m.sync(0);
  const h = m.cue({ patch: sender() });
  m.sync(50);
  m.probe('a');
  m.rate = 0;
  // Two lives of one subject send in one paused frame, and the first pages its sends first.
  m.sync(51);
  h.seek(20);
  m.probe('a');
  m.drop('a');
  m.probe('a');
  const both = m.seq;
  const counts = new Map<number, number>();
  const log = () => {
    const held = m.cued[0]?.subjects.get('a');
    return (held && m.sends?.get(held)) ?? [];
  };
  let refuse = true;
  const page = store.page;
  store.page = (rows) => {
    if (refuse && rows.some((r) => r.stream === 'sent' && r.seq > both)) throw new Error('full');
    page(rows);
  };
  for (let i = 1; i <= 120; i++) {
    m.sync(51 + i);
    h.seek((i % 5) * 10);
    if (refuse && i > 40) {
      const before = [...log()];
      let threw = false;
      try {
        m.probe('a');
      } catch {
        threw = true;
      }
      if (threw) {
        // A store that refuses leaves every count where it was.
        expect(log().slice(0, before.length)).toEqual(before);
        refuse = false;
        m.probe('a');
      }
    } else m.probe('a');
    counts.set(m.seq, i % 5);
    m.drain();
  }
  expect(refuse).toBe(false);
  const rows = () => [...store.held.values()].filter((r) => r.stream === 'sent');
  const inMemory = new Set(log().filter((_, i) => i % 3 === 0));
  expect(rows().find((r) => r.seq === both)?.data).toMatchObject({ lives: [{}, {}] });
  expect((log() as LivesLog).lives?.size ?? 0).toBe(0);
  let paged = 0;
  for (const [seq, n] of counts) {
    if (inMemory.has(seq)) continue;
    paged++;
    const row = rows().find((r) => r.seq === seq);
    expect(row && lifeData(row).data).toMatchObject({ n, rebuilt: { seq } });
  }
  expect(paged).toBeGreaterThan(50);
  expect(log().length / 3).toBeLessThan(2 * 70);

  // Back among the frames memory kept on either side of them, in order and once each.
  m.rate = 1;
  for (let t = 180; t <= 400; t += 10) {
    m.sync(t);
    m.probe('a');
    m.drain();
  }
  await m.prepare(50);
  m.seek(50);
  const back = log();
  const last = new Map<number, number>();
  const order: number[] = [];
  for (let i = 3; i < back.length; i += 3) {
    const seq = back[i] as number;
    if (order.at(-1) !== seq) order.push(seq);
    last.set(seq, Math.max(0, back[i + 2] as number));
  }
  expect(order).toEqual([...new Set(order)].sort((x, y) => x - y));
  for (const [seq, n] of counts) expect([seq, last.get(seq)]).toEqual([seq, n]);
});

it.each([false, true])('packs each state apart from reused output (shared %s)', (shared) => {
  const store = memoryStore();
  const scratch = shared ? new Int32Array(new SharedArrayBuffer(4)) : { n: 0 };
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, every: 0, tape, store },
    stepMs: 10,
  }) as Mixer<string, { x: number }>;
  m.sync(0);
  m.cue({
    patch: sender((state) => {
      if (scratch instanceof Int32Array) {
        scratch[0] = state.n;
        return scratch;
      }
      return Object.assign(scratch, state);
    }),
  });
  m.sync(50);
  expect([m.probe('a').x, m.probe('b').x]).toEqual([5, 10]);
  m.drop('a');
  m.drop('b');
  m.sync(150);
  const left = [...store.held.values()].filter((r) => r.stream === 'left');
  expect(
    left.map((r) => {
      const { state } = (lifeData(r).data as [PackedRecord])[0];
      return [r.subject, state instanceof Int32Array ? state[0] : (state as { n: number }).n];
    }),
  ).toEqual([
    ['a', 5],
    ['b', 10],
  ]);
});

it('restores a fresh copy of shared archive bytes on every unpack', () => {
  const store = memoryStore();
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, tape, store },
  }) as Mixer<string, { x: number }>;
  m.sync(0);
  m.cue({
    patch: patch<string, { x: number }, Int32Array>(
      1000,
      (_phase, _subject, st) => ({
        x: st.state[0] ?? 0,
      }),
      {
        writes: ['x'],
        state: () => new Int32Array(new SharedArrayBuffer(4)).fill(5),
        pack: (state) => state,
        unpack: (state) => state as Int32Array,
      },
    ),
  });
  m.sync(20);
  expect(m.probe('a').x).toBe(5);
  m.drop('a');
  m.sync(100);
  const voice = m.cued[0];
  const row = [...store.held.values()].find((entry) => entry.stream === 'left');
  if (voice === undefined || row === undefined) throw new Error('missing archived record');
  const [archived] = lifeData(row).data as [PackedRecord];
  const live = unpackHeld(voice, archived).state as Int32Array;
  live[0] = 9;
  const again = unpackHeld(voice, archived).state as Int32Array;
  expect(again[0]).toBe(5);
});

it('keeps a bound owner’s value when a partly restored record pages again', () => {
  const [a, b, inner] = [{}, {}, {}];
  // Another descriptor's patch each time, so the first pack's owner ids mean nothing to the second.
  const setup = () => {
    let read: 'both' | 'a' | 'ba' = 'both';
    const m = mix<string, { x: number }>(K) as Mixer<string, { x: number }>;
    m.sync(0);
    m.cue({
      patch: patch<string, { x: number }>(
        100,
        (_phase, _subject, setting) => {
          const ofA = () => setting.keep(a, () => ({ n: 1 })).n;
          const ofB = () =>
            setting.keep(b, () => ({ n: 20 + setting.keep(inner, () => ({ n: 3 })).n })).n;
          if (read === 'a') return { x: ofA() };
          if (read === 'both') return { x: ofA() * 100 + ofB() };
          return { x: ofB() + ofA() * 100 };
        },
        { writes: ['x'] },
      ),
    });
    expect(m.probe('row').x).toBe(123);
    const voice = m.cued[0];
    const held = voice?.subjects.get('row');
    if (voice === undefined || held === undefined) throw new Error('missing record');
    const sample = (order: typeof read) => {
      read = order;
      return voice.patch.at(0.25, 'row', voice.setting).x;
    };
    return { voice, held, sample };
  };
  const first = setup();
  const archived = structuredClone(packHeld(first.voice, first.held));
  const { voice, sample } = setup();
  const partly = unpackHeld(voice, archived);
  voice.keepOn = partly;
  expect(sample('a')).toBe(1);
  const again = unpackHeld(voice, structuredClone(packHeld(voice, partly)));
  voice.keepOn = again;
  expect(sample('ba')).toBe(123);
  expect(again.unkept).toBeUndefined();
  expect(again.kept?.get(inner)).toEqual({ n: 3 });
});

it('recounts nested keep spans when an archived owner is gone', () => {
  const [outer, inner, sibling] = [{}, {}, {}];
  const m = mix<string, { x: number }>(K) as Mixer<string, { x: number }>;
  m.sync(0);
  m.cue({
    patch: patch<string, { x: number }>(
      100,
      (_phase, _subject, st) => {
        const a = st.keep(outer, () => 2 + st.keep(inner, () => 3));
        return { x: a + st.keep(sibling, () => 7) };
      },
      { writes: ['x'] },
    ),
  });
  expect(m.probe('row').x).toBe(12);
  const voice = m.cued[0];
  const held = voice?.subjects.get('row');
  if (voice === undefined || held === undefined) throw new Error('missing record');
  const archived = packHeld(voice, held);
  const ids = archived.keepIds;
  if (ids === undefined) throw new Error('missing keep owners');
  // A missing ID is exactly what the original patch sees once this weak owner is collected.
  ids[1] = -1;
  const repacked = packHeld(voice, unpackHeld(voice, archived));
  expect(repacked.kept).toEqual([5, 7]);
  expect(repacked.keepSpans?.[0] ?? 0).toBe(0);
});

it('retries a whole voice’s page with the send counts of a life that paged before it', () => {
  const store = memoryStore();
  let reject = false;
  const spec = () => ({
    patch: sender((state) => {
      if (reject) throw new Error('bad pack');
      return { ...state };
    }),
    as: { kind: 'sender', data: null },
  });
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, every: 0, tape, store, revive: spec },
    stepMs: 10,
  });
  m.sync(0);
  const h = m.cue(spec());
  m.sync(50);
  m.probe('a');
  m.drop('a');
  m.probe('a');
  const frame = m.seq;
  const sent = () => [...store.held.values()].find((r) => r.stream === 'sent' && r.seq === frame);
  m.sync(60);
  h.fade({ over: 0 });
  m.sync(70);
  m.sync(85);
  expect(sent()).toBeDefined();
  reject = true;
  expect(() => m.sync(150)).toThrow('bad pack');
  reject = false;
  m.sync(160);
  expect([...store.held.values()].some((r) => r.stream === 'voice')).toBe(true);
  expect(sent()?.data).toMatchObject({ lives: [{}, {}] });
});

it('lists a life once in a frame’s sent row however often a seek has it page again', async () => {
  const store = memoryStore();
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, every: 0, tape, store },
    stepMs: 10,
  }) as Mixer<string, { x: number }>;
  m.sync(0);
  m.cue({ patch: sender() });
  m.sync(50);
  m.probe('a');
  m.drop('a');
  m.probe('a');
  const frame = m.seq;
  const archived = () => {
    const live = m.cued[0]?.subjects.get('a');
    return live === undefined ? undefined : m.sends?.get(live)?.lives?.get(frame);
  };
  let now = 50;
  for (let i = 0; i < 3; i++) {
    for (const by of [10, 20, 35]) m.sync(now + by);
    now += 35;
    expect(archived()).toHaveLength(1);
    await m.prepare({ frame });
    m.seek({ frame });
  }
  m.sync(now + 10);
  m.drop('a');
  m.sync(now + 110);
  const row = [...store.held.values()].find((r) => r.stream === 'sent' && r.seq === frame);
  expect(row?.data).toMatchObject({ lives: [{}, {}] });
});

function minimumStore(disk: ReturnType<typeof memoryStore>) {
  return {
    ...disk,
    // The least a store may load: each key's latest records by `t`, and all after it.
    async load(t: number) {
      const rows = await disk.load(t);
      const key = (r: (typeof rows)[number]) => [r.mix, r.stream, r.voice, r.subject].join('|');
      const latest = new Map<string, number>();
      for (const r of rows)
        if (r.at <= t) latest.set(key(r), Math.max(r.at, latest.get(key(r)) ?? r.at));
      return rows.filter((r) => r.at > t || r.at === latest.get(key(r)));
    },
  };
}

it('keeps a life’s count in a shared row a store gave back without that life’s leaving', async () => {
  const disk = memoryStore();
  const store = minimumStore(disk);
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, every: 0, tape, store },
    stepMs: 10,
  }) as Mixer<string, { x: number }>;
  m.sync(0);
  m.cue({ patch: sender() });
  m.sync(50);
  m.probe('a');
  m.drop('a');
  m.probe('a');
  const frame = m.seq;
  m.sync(60);
  m.drop('a');
  m.sync(150);
  const row = () => [...disk.held.values()].find((r) => r.stream === 'sent' && r.seq === frame);
  expect(row()?.data).toMatchObject({ lives: [{}, {}] });
  await m.prepare(60);
  m.seek(60);
  m.sync(250);
  expect(row()?.data).toMatchObject({ lives: [{}, {}] });
});

it('does not attach rows from an absent archived subject life to its next leaving', async () => {
  const disk = memoryStore();
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, every: 0, tape, store: minimumStore(disk) },
    stepMs: 10,
  }) as Mixer<string, { x: number }>;
  let sending = true;
  m.sync(0);
  m.cue({
    patch: patch<string, { x: number }, { n: number }>(
      1000,
      (_phase, _subject, st) => ({ x: st.state.n }),
      {
        writes: ['x'],
        state: () => ({ n: 0 }),
        pack: (state) => state.n,
        unpack: (data) => ({ n: data as number }),
        step: (state, _dt, _subject, setting) => {
          if (sending) setting.send(++state.n);
        },
      },
    ),
  });
  m.sync(50);
  m.probe('a');
  m.drop('a');
  sending = false;
  m.sync(55);
  m.probe('a');
  m.sync(60);
  m.drop('a');
  m.sync(150);
  const sent = [...disk.held.values()].find((r) => r.stream === 'sent');
  expect(sent?.data).toMatchObject({ order: expect.any(Number) });
  if (sent === undefined) throw new Error('missing archived sends');
  disk.page([{ ...sent, stream: 'input', data: { ...(sent.data as object), value: 0.5 } }]);
  await m.prepare(60);
  expect(cover(m.transport, 60)).toBe(true);
  const record = m.cued[0]?.left?.of('a').at(-1)?.held;
  expect(record).toBeDefined();
  expect(record?.inputs).toBeUndefined();
  expect(record && m.sends?.get(record)).toBeUndefined();
});

it('refuses a nested archive restore and keeps the preparation for retry', async () => {
  const m = mix<string, { x: number }>(K, {
    history: { ms: 30, every: 0, tape, store: memoryStore() },
  }) as Mixer<string, { x: number }>;
  let nested = true;
  let decoding = false;
  m.sync(0);
  m.cue({
    patch: patch<string, { x: number }, { n: number }>(1000, (_p, _s, st) => ({ x: st.state.n }), {
      writes: ['x'],
      state: () => ({ n: 1 }),
      pack: (state) => state,
      unpack: (state) => {
        if (decoding) throw new Error('recursive unpack');
        decoding = true;
        try {
          expect(m.project(m.now).timestamp).toBe(m.now);
          if (nested) m.project(20);
        } finally {
          decoding = false;
        }
        return state as { n: number };
      },
    }),
  });
  m.sync(20);
  m.probe('a');
  m.drop('a');
  m.sync(100);
  await m.prepare(20);
  const pager = m.transport.pager;
  const loaded = pager?.loaded;
  expect(loaded).not.toBeNull();
  const frames = m.transport.frames.all().slice();
  expect(() => m.project(20)).toThrow(/while it is being restored/);
  expect(pager?.loaded).toBe(loaded);
  expect(m.transport.frames.all()).toEqual(frames);
  nested = false;
  expect(m.project(20).timestamp).toBe(20);
});

it('takes a released voice out of the leaving monitor during a pause', () => {
  const store = memoryStore();
  const spec = () => ({
    patch: sender(),
    as: { kind: 'sender', data: null },
  });
  const m = mix<string, { x: number }>(K, { history: { ms: 30, tape, store, revive: spec } });
  m.sync(0);
  m.sync(50);
  m.rate = 0;
  m.sync(52);
  // Cued in the pause, so no frame from before it can still show the voice and keep it.
  const h = m.cue(spec());
  m.sync(54);
  m.probe('a');
  m.drop('a');
  expect(hasLeavings(m)).toBe(true);
  m.sync(60);
  h.fade({ over: 0 });
  for (let i = 7; i < 100; i++) m.sync(i * 10);
  expect([...store.held.values()].some((r) => r.stream === 'voice')).toBe(true);
  expect(hasLeavings(m)).toBe(false);
});

it('stops monitoring a voice as history lets go of it, its leavings unexpired', () => {
  const m = mix<string, { x: number }>(K, { history: { ms: 30, tape } }) as Mixer<
    string,
    { x: number }
  >;
  m.sync(0);
  m.cue({ patch: sender() });
  m.sync(10);
  m.probe('a');
  m.drop('a');
  expect(hasLeavings(m)).toBe(true);
  releaseGone(m, m.cued, [...m.cued]);
  expect(hasLeavings(m)).toBe(false);
});

it.each([false, true])('expires unprobed fades during a pause (store %s)', (paged) => {
  const m = mix<string, { x: number }>(K, {
    history: { ms: 20, tape, ...(paged && { store: memoryStore() }) },
  }) as Mixer<string, { x: number }>;
  m.sync(0);
  const h = m.cue({
    patch: patch<string, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
  });
  m.sync(10);
  m.rate = 0;
  for (let i = 2; i <= 100; i++) {
    m.sync(i * 10);
    const subject = String(i);
    h.fade({ subject, over: 100 });
    m.drop(subject);
    if (i === 2) expect(m.cued[0]?.left?.all()).toHaveLength(1);
  }
  expect(m.cued[0]?.left?.all().length ?? 0).toBeLessThan(40);
});
