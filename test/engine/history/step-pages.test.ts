import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import {
  BATCH_WIDTH,
  Batch,
  packBatchesAfter,
  unpackBatches,
} from '../../../src/engine/fold/step-batches.js';
import type { Mixer } from '../../../src/engine/mix/mixer.js';
import { kit, mix, patch, sum } from '../../../src/index.js';
import { memoryStore } from '../../store.js';

interface X {
  x: number;
}

/** Its state shows which steps the cap skipped, as each adds the time it ends at. */
const times = () =>
  patch<string, X, { n: number }>(100_000, (_phase, _subject, st) => ({ x: st.state.n }), {
    writes: ['x'],
    state: () => ({ n: 0 }),
    step: (state, _dt, _subject, setting) => {
      state.n += setting.elapsed;
    },
    pack: (state) => ({ ...state }),
    unpack: (data) => ({ ...(data as { n: number }) }),
  });

/** Host frames of 10 ms, `a` read only on every fifth or, past 1 s, seventh: 2 of 5 or 7 steps are taken. */
const reads = (t: number) => (t < 1000 ? t % 50 === 0 : t % 70 === 0);

const playing = (lanes: boolean, every = 200, stepMs = 10) => {
  const store = memoryStore();
  const m = mix<string, X>(kit<X>({ x: sum() }), {
    name: 'paged',
    history: { ms: 300, every, tape: createHistory, store },
    stepMs,
    maxDt: 20,
    ...(lanes ? {} : { lanes: false }),
  });
  const shown = new Map<number, number>();
  const play = (from: number, to: number, when = reads) => {
    for (let t = from; t <= to; t += 10) {
      m.sync(t);
      if (when(t)) shown.set(t, m.probe('a').x);
    }
  };
  return { m, store, shown, play };
};

for (const lanes of [true, false])
  describe(`capped steps paged out${lanes ? '' : ', without lanes'}`, () => {
    it('come back as the reads play made took them', async () => {
      const { m, shown, play } = playing(lanes);
      m.sync(0);
      m.cue({ patch: times() });
      play(0, 2100);
      for (const t of [1540, 1050, 750, 250]) {
        await m.prepare(t);
        m.seek(t);
        expect([t, m.probe('a').x]).toEqual([t, shown.get(t)]);
      }
    });

    it('come back in a copy older than the one before memory', async () => {
      const { m, shown, play } = playing(lanes, 450);
      m.sync(0);
      m.cue({ patch: times() });
      play(0, 2100);
      for (const t of [1190, 850, 400]) {
        await m.prepare(t);
        m.seek(t);
        expect([t, m.probe('a').x]).toEqual([t, shown.get(t)]);
      }
    });

    it('come back for a voice that ended', async () => {
      const { m, shown, play } = playing(lanes);
      m.sync(0);
      const h = m.cue({ patch: times() });
      play(0, 900);
      h.fade({ over: 0 });
      play(910, 2100, () => false);
      for (const t of [850, 650, 300]) {
        await m.prepare(t);
        m.seek(t);
        expect([t, m.probe('a').x]).toEqual([t, shown.get(t)]);
      }
    });

    it('come back for a subject dropped and read again', async () => {
      const { m, shown, play } = playing(lanes);
      m.sync(0);
      m.cue({ patch: times() });
      play(0, 900);
      m.drop('a');
      play(910, 2100);
      for (const t of [1330, 850, 650]) {
        await m.prepare(t);
        m.seek(t);
        expect([t, m.probe('a').x]).toEqual([t, shown.get(t)]);
      }
    });

    it('follow the reads made after a seek back, not those it discarded', async () => {
      const { m, shown, play } = playing(lanes);
      m.sync(0);
      m.cue({ patch: times() });
      play(0, 1500);
      await m.prepare(750);
      m.seek(750);
      shown.clear();
      const host = 1500;
      const again = (t: number) => t % 40 === 0;
      for (let t = 10; t <= 1200; t += 10) {
        m.sync(host + t);
        if (again(m.now)) shown.set(m.now, m.probe('a').x);
      }
      for (const t of [1200, 960, 800]) {
        await m.prepare(t);
        m.seek(t);
        expect([t, m.probe('a').x]).toEqual([t, shown.get(t)]);
      }
    });

    it('leave out reads a seek back discarded from a page memory never let go of', async () => {
      const { m, play } = playing(lanes);
      m.sync(0);
      m.cue({ patch: times() });
      // Not read at 0, so a copy is made at 50, right where the seek lands.
      play(10, 1500, (t) => t % 50 === 0);
      await m.prepare(50);
      m.seek(50);
      m.probe('a');
      // Read once, so every step from 50 up to here was capped in one read.
      for (let t = 10; t <= 550; t += 10) m.sync(1500 + t);
      expect(m.now).toBe(600);
      m.probe('a');
      await m.prepare(240);
      m.seek(240);
      // The two steps up to 50 as play took them, then the two up to 240.
      expect(m.probe('a').x).toBe(40 + 50 + 230 + 240);
    });

    it('plays on from there as it did', async () => {
      const { m, shown, play } = playing(lanes);
      m.sync(0);
      m.cue({ patch: times() });
      play(0, 2100);
      await m.prepare(700);
      m.seek(700);
      m.probe('a');
      const first = m.seq;
      for (let t = 710; t <= 900; t += 10) {
        m.sync(2100 + t - 700);
        if (reads(m.now)) expect([m.now, m.probe('a').x]).toEqual([m.now, shown.get(m.now)]);
      }
      expect(m.seq).toBeGreaterThan(first);
    });
  });

it('pages a rebuild read after a snapshot in the same frame', async () => {
  const { m, shown, play } = playing(false);
  m.sync(0);
  const h = m.cue({ patch: times() });
  play(0, 200);
  h.seek(0);
  m.probe('a');
  play(210, 2100);
  await m.prepare(350);
  m.seek(350);
  expect(m.probe('a').x).toBe(shown.get(350));
});

it('expires pause frames and their generations before they can be paged', async () => {
  const { m } = playing(false);
  const live = m as Mixer<string, X>;
  m.sync(0);
  const h = m.cue({ patch: times() });
  m.probe('a');
  m.rate = 0;
  let old = 0;
  for (let t = 10; t <= 3000; t += 10) {
    m.sync(t);
    h.seek(t % 100);
    m.probe('a');
    if (t === 10) old = live.seq;
  }
  const held = live.chains.get('a');
  const logs = held === undefined ? undefined : live.stepBatches?.get(held);
  expect(logs?.length).toBeLessThan(70);
  await m.prepare({ frame: old });
  expect(() => m.seek({ frame: old })).toThrow(/frame/);
  const at = m.probe('a').x;
  m.rate = 1;
  m.sync(3010);
  m.probe('a');
  m.seek(0);
  expect(m.probe('a').x).toBe(at);
});

it('discards superseded same-frame rebuilds while a scrubber holds the mix', () => {
  const { m } = playing(false);
  const live = m as Mixer<string, X>;
  m.sync(0);
  const h = m.cue({ patch: times() });
  m.probe('a');
  for (let i = 0; i < 100; i++) {
    h.seek(i * 10);
    m.probe('a');
  }
  const held = live.chains.get('a');
  expect(held && live.stepBatches?.get(held)?.length).toBeLessThanOrEqual(2);
});

it('keeps batches taken after a checkpoint in the same frame', () => {
  const { m } = playing(false, 200, 5);
  const live = m as Mixer<string, X>;
  m.grid = 10;
  m.sync(0);
  const h = m.cue({ patch: times() });
  m.sync(28);
  m.probe('a');
  const held = live.chains.get('a');
  const snap = held?.snaps?.[0];
  if (held === undefined || snap === undefined) throw new Error('missing checkpoint');
  h.weight = 0.5;
  m.grid = 0;
  m.probe('a');
  const packed = packBatchesAfter(live, held, snap.held, snap.seq, m.seq);
  expect(packed?.rows[Batch.Weight]).toBe(0.5);
  m.sync(40);
  m.probe('a');
  const log = live.stepBatches?.get(held)?.at(-1);
  expect(log?.rows[(log?.head ?? 0) + Batch.Weight]).toBe(0.5);
});

it('restores a checkpoint generation before a same-frame rebuild on an older page', () => {
  const { m } = playing(false);
  const live = m as Mixer<string, X>;
  m.sync(0);
  m.cue({ patch: times() });
  m.probe('a');
  const held = live.chains.get('a');
  if (held === undefined) throw new Error('missing record');
  unpackBatches(live, held, {
    version: 2,
    covered: 0,
    rows: [],
    seq: m.seq,
    other: [
      {
        since: 30,
        rebuilt: held.rebuilt + 1,
        seq: m.seq,
        covered: 0,
        rows: [m.seq, 30, 1, 2, 1, 0],
      },
    ],
  });
  const logs = live.stepBatches?.get(held);
  expect(logs?.map((log) => log.rebuilt)).toEqual([held.rebuilt, held.rebuilt + 1]);
  expect(logs?.at(-1)?.rows.length).toBe(BATCH_WIDTH);
});

it.each([
  { grid: 0, historyMs: 0 },
  { grid: 20, historyMs: 30 },
])('bounds rebuild history during a pause with %o', ({ grid, historyMs }) => {
  const m = mix<string, X>(kit({ x: sum() }), {
    history: { ms: 0, every: 200, tape: createHistory },
    grid,
    stepMs: 10,
    lanes: false,
  }) as Mixer<string, X>;
  m.sync(0);
  const h = m.cue({ patch: times() });
  m.probe('a');
  m.sync(55);
  m.probe('a');
  m.historyMs = historyMs;
  m.rate = 0;
  for (let t = 60; t <= 3000; t += 10) {
    m.sync(t);
    h.seek(10 + (t % 100));
    m.probe('a');
  }
  const held = m.chains.get('a');
  expect(held && m.stepBatches?.get(held)?.length).toBeLessThan(70);
});
