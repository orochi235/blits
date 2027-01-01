import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import type { Mixer } from '../../../src/engine/mix/mixer.js';
import { kit, mix, patch, sum } from '../../../src/index.js';
import { memoryStore } from '../../store.js';

interface X {
  x: number;
}

/** A patch that sends once a step, counting them. */
const sender = () =>
  patch<string, X, { n: number }>(1000, (_phase, _subject, st) => ({ x: st.state.n }), {
    writes: ['x'],
    state: () => ({ n: 0 }),
    step: (state, _dt, _subject, setting) => setting.send(++state.n),
    pack: (state) => ({ ...state }),
    unpack: (data) => ({ ...(data as { n: number }) }),
  });

for (const stored of [false, true])
  describe(`the send log of a voice sought again and again${stored ? ', with a store' : ''}`, () => {
    const playing = (opts: { ms: number; grid?: number }) => {
      const store = stored ? memoryStore() : undefined;
      const m = mix<string, X>(kit<X>({ x: sum() }), {
        history: { ms: opts.ms, every: 0, tape: createHistory, ...(store && { store }) },
        stepMs: 10,
        lanes: false,
        ...(opts.grid && { grid: opts.grid }),
      }) as Mixer<string, X>;
      m.sync(0);
      const h = m.cue({ patch: sender() });
      const log = () => {
        const held = m.cued[0]?.subjects.get('a');
        return (held && m.sends?.get(held)) ?? [];
      };
      const counts = new Map<number, number>();
      /** A frame at host time `t` that rebuilds the voice at `n` steps. */
      const frame = (t: number, n: number) => {
        m.sync(t);
        h.seek(n * 10);
        m.probe('a');
        counts.set(m.seq, n);
        m.drain();
      };
      /** Every frame's count is in memory or in the store. */
      const accounted = () => {
        const logged = new Set(log().filter((_, i) => i % 3 === 0));
        const rows = new Set(
          [...(store?.held.values() ?? [])].filter((r) => r.stream === 'sent').map((r) => r.seq),
        );
        if (stored)
          for (const seq of counts.keys()) expect(logged.has(seq) || rows.has(seq)).toBe(true);
      };
      /** A seek to each frame still held at `from` or later finds the count it sent. */
      const finds = (from = 0) => {
        const held = m.transport.frames
          .all()
          .filter((f) => counts.has(f.seq) && f.at >= from && f.seq < m.seq)
          .reverse();
        for (const { seq } of held) {
          m.seek({ frame: seq });
          const live = m.cued[0]?.subjects.get('a');
          expect([seq, live && m.resent?.get(live)]).toEqual([seq, counts.get(seq)]);
        }
        return held.length;
      };
      return { m, log, frame, accounted, finds };
    };

    it('lets go of the frames cut from the middle of a pause', () => {
      const { m, log, frame, accounted, finds } = playing({ ms: 1000 });
      m.sync(50);
      m.probe('a');
      m.rate = 0;
      for (let i = 1; i <= 10; i++) frame(50 + i, i % 5);
      // One host time from here, whose oldest frames go while those before it stay.
      for (let i = 0; i < 300; i++) frame(70, (i % 5) + 1);
      expect(log().length / 3).toBeLessThan(2 * 60);
      accounted();
      expect(finds()).toBeGreaterThan(40);
    });

    it('lets go of a pause’s frames where it stands off the grid', () => {
      for (const at of [55, 60]) {
        const { m, log, frame, accounted, finds } = playing({ ms: 30, grid: 20 });
        for (let t = 5; t <= at; t += 5) frame(t, 2);
        m.rate = 0;
        for (let i = 1; i <= 300; i++) frame(at + i, (i % 5) + 1);
        expect(log().length / 3).toBeLessThan(2 * 80);
        accounted();
        expect(finds(at)).toBeGreaterThan(20);
      }
    });

    it('prunes expired sends when paused reads stop rebuilding', () => {
      const { m, log, frame } = playing({ ms: 500 });
      m.rate = 0;
      for (let t = 10; t <= 400; t += 10) frame(t, (t % 70) / 10 + 1);
      const before = log().length;
      expect(before).toBeGreaterThan(100);
      for (let t = 1000; t <= 1100; t += 10) {
        m.sync(t);
        m.probe('a');
      }
      expect(log().length).toBeLessThan(30);
    });

    it('keeps the counts of frames held in a grid cell longer than memory', () => {
      const { frame, accounted, finds, log } = playing({ ms: 50, grid: 200 });
      for (let t = 205; t <= 395; t += 10) frame(t, (Math.floor(t / 10) % 7) + 1);
      expect(log().length / 3).toBeLessThan(2 * 9);
      accounted();
      expect(finds()).toBeGreaterThan(4);
    });
  });

// Its state shows which steps the cap skipped, as each adds the time it ends at.
for (const grid of [0, 50])
  it(`a seek back runs the capped steps play ran, from a copy older than memory${grid ? ', on a grid' : ''}`, () => {
    const m = mix<string, X>(kit<X>({ x: sum() }), {
      history: { ms: 100, every: 400, tape: createHistory },
      stepMs: 10,
      maxDt: 20,
      lanes: false,
      ...(grid && { grid }),
    });
    m.sync(0);
    m.cue({
      patch: patch<string, X, { n: number }>(
        10_000,
        (_phase, _subject, st) => ({ x: st.state.n }),
        {
          writes: ['x'],
          state: () => ({ n: 0 }),
          step: (state, _dt, _subject, setting) => {
            state.n += setting.elapsed;
          },
        },
      ),
    });
    const shown = new Map<number, number>();
    for (let t = 0; t <= 990; t += 45) {
      m.sync(t);
      shown.set(t, m.probe('a').x);
    }
    for (const t of [945, 900]) {
      m.seek(t);
      expect([t, m.probe('a').x]).toEqual([t, shown.get(t)]);
    }
  });

it('pages grid-rounded sends at their transport frame time', () => {
  const store = memoryStore();
  const m = mix<string, X>(kit({ x: sum() }), {
    history: { ms: 40, every: 200, tape: createHistory, store },
    stepMs: 10,
    grid: 25,
    lanes: false,
  });
  m.sync(0);
  m.cue({ patch: sender() });
  m.probe('a');
  m.sync(60);
  m.probe('a');
  const seq = m.seq;
  m.sync(76);
  m.sync(90);
  m.probe('a');
  for (const at of [120, 150, 180, 210, 240]) {
    m.sync(at);
    m.probe('a');
  }
  expect([...store.held.values()].find((row) => row.stream === 'sent' && row.seq === seq)?.at).toBe(
    60,
  );
});

it('records a restored rebuild count before paging can throw', () => {
  const store = memoryStore();
  const page = store.page;
  let fail = false;
  store.page = (rows) => {
    if (fail && rows.some((r) => r.stream === 'sent')) {
      fail = false;
      throw new Error('send page unavailable');
    }
    page(rows);
  };
  const m = mix<string, X>(kit({ x: sum() }), {
    history: { ms: 35, every: 200, tape: createHistory, store },
    stepMs: 10,
    lanes: false,
  }) as Mixer<string, X>;
  m.sync(0);
  const h = m.cue({ patch: sender() });
  for (const t of [10, 20, 30]) {
    m.sync(t);
    m.probe('a');
  }
  m.sync(90);
  h.seek(50);
  const voice = m.cued[0];
  const held = voice?.subjects.get('a');
  if (voice === undefined || held === undefined) throw new Error('missing send record');
  // The replayed rebuild is due on this probe. Its previous send count is restored by seek.
  m.redone = new WeakMap([[held, voice.jumps]]);
  m.resent = new WeakMap([[held, 5]]);
  fail = true;
  expect(() => m.probe('a')).toThrow('send page unavailable');
  expect(m.sends?.get(held)?.slice(-3)).toEqual([m.seq, m.now, 5]);
  m.drain();
  expect(m.probe('a').x).toBe(5);
  expect(m.drain()).toHaveLength(0);
});

it('does not page a metadata-only rebuild over the original send count', async () => {
  const store = memoryStore();
  const load = store.load;
  let from = -Infinity;
  store.load = async (at) => (await load(at)).filter((r) => r.stream !== 'sent' || r.at >= from);
  const m = mix<string, X>(kit({ x: sum() }), {
    name: 'send pages',
    history: { ms: 45, every: 0, tape: createHistory, store },
    stepMs: 10,
    lanes: false,
  });
  m.sync(0);
  const h = m.cue({ patch: sender() });
  m.probe('a');
  m.sync(20);
  h.seek(50);
  m.probe('a');
  const rebuilt = m.seq;
  const read = (t: number) => {
    m.sync(t);
    m.probe('a');
    m.drain();
  };
  for (let t = 30; t <= 200; t += 10) read(t);
  const count = () =>
    [...store.held.values()].find((r) => r.stream === 'sent' && r.seq === rebuilt)?.data;
  const original = count();
  expect(original).toMatchObject({ value: { n: 5 } });
  from = 30;
  await m.prepare(30);
  m.seek(30);
  for (let t = 210; t <= 400; t += 10) read(t);
  expect(count()).toEqual(original);
  from = -Infinity;
  await m.prepare(20);
  m.seek(20);
  expect(m.probe('a').x).toBe(5);
  expect(m.drain()).toHaveLength(0);
});
