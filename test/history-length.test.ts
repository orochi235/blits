import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { type Mixer, mix } from '../src/engine/mix/mixer.js';
import { transport } from '../src/engine/time/transport/transport.js';
import type { Mix, Transport } from '../src/types.js';
import { patch } from '../src/values/motion/patch.js';
import { a, drift, K, type Part, type Pose, ramp } from './owner-fixtures.js';
import { memoryStore } from './store.js';

/** Counts its steps, and packs as data for a store. */
const count = patch<Part, Pose, { n: number }>(0, (_p, _s, st) => ({ x: st.state.n }), {
  writes: ['x'],
  state: () => ({ n: 0 }),
  step: (s) => {
    s.n++;
  },
  pack: (s) => s.n,
  unpack: (n) => ({ n: n as number }),
});

/** A run of 16 ms frames from the last to `to`, each read. */
const play = (t: Mix<Part, Pose> | Transport, m: Mix<Part, Pose>, to: number): number[] => {
  const out: number[] = [];
  for (let at = Number.isNaN(t.now) ? 0 : t.now + 16; at <= to; at += 16) {
    t.sync(at);
    out.push(m.probe(a).x);
  }
  return out;
};

describe('historyMs', () => {
  it('reads the length history was made with, and NaN without', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 300 } });
    expect(m.historyMs).toBe(300);
    expect(mix<Part, Pose>(K).historyMs).toBeNaN();
    expect(transport().historyMs).toBeNaN();
  });

  it('raised before anything is let go, keeps the whole run', () => {
    const t = transport({ history: { ms: 320, every: 50, tape }, catchUp: 'frames' });
    const m = mix<Part, Pose>(K, { transport: t });
    m.cue({ patch: drift() });
    m.cue({ patch: ramp, start: 40, name: 'cued' });
    const shown = play(t, m, 320);
    t.historyMs = 5000;
    expect(t.history?.ms).toBe(5000);
    shown.push(...play(t, m, 1600));
    expect(t.horizon).toBe(0);
    for (const i of [90, 40, 3, 0]) {
      expect(m.project(i * 16).probe(a).x).toBe(shown[i]);
      t.seek(i * 16);
      expect(m.probe(a).x).toBe(shown[i]);
    }
    expect(m.marks(0, 5000).some((at) => at.name === 'cued' && at.mark === 'start')).toBe(true);
  });

  it('raised late, does not claim what was let go', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 320, tape } });
    m.cue({ patch: drift() });
    play(m, m, 1600);
    const was = m.horizon;
    m.historyMs = 5000;
    expect(m.horizon).toBe(was);
    expect(() => m.seek(was - 100)).toThrow();
    play(m, m, 3200);
    expect(m.horizon).toBe(was);
    m.seek(was);
    expect(m.now).toBe(was);
  });

  it('lowered, lets go at once, and does not get it back raised in the same frame', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
    m.cue({ patch: drift() });
    play(m, m, 1600);
    m.historyMs = 160;
    expect(m.horizon).toBeGreaterThanOrEqual(1440);
    m.historyMs = 5000;
    expect(m.horizon).toBeGreaterThanOrEqual(1440);
    expect(() => m.seek(800)).toThrow();
  });

  it.each([false, true])(
    'expires a small front of gone voices on shortening (shared %s)',
    (shared) => {
      const history = { ms: 1000, tape };
      const t = shared ? transport({ history }) : undefined;
      const m = mix<Part, Pose>(K, t === undefined ? { history } : { transport: t });
      const clock = t ?? m;
      const short = patch<Part, Pose>(10, () => ({ x: 1 }), { writes: ['x'] });
      clock.sync(0);
      m.cue({ patch: short, subjects: [a], name: 'early' });
      clock.sync(50);
      clock.sync(400);
      for (let i = 0; i < 8; i++) m.cue({ patch: short, subjects: [a], name: 'late' });
      clock.sync(450);
      clock.sync(500);
      const member = m as Mixer<Part, Pose>;
      expect(member.gone).toHaveLength(9);
      clock.historyMs = 100;
      expect(member.gone).toHaveLength(8);
      expect(m.marks(0, 500).some((mark) => mark.name === 'early')).toBe(false);
    },
  );

  it.each([
    [false, false],
    [false, true],
    [true, false],
    [true, true],
  ])('sheds catch-up frames immediately (store %s, raised again %s)', (stored, raised) => {
    const store = stored ? memoryStore() : undefined;
    const t = transport({ history: { ms: 1000, tape, store }, catchUp: 'frames' });
    const m = mix<Part, Pose>(K, { transport: t, name: 'm', keyOf: (p) => p.id });
    m.cue({ patch: count });
    t.sync(0);
    const first = m.probe(a).x;
    for (const at of [100, 200, 300]) t.sync(at);
    t.historyMs = 50;
    if (raised) t.historyMs = 1000;
    expect(m.probe(a).x - first).toBe(2);
  });

  it('stands through a seek back, as no call the tape keeps', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
    m.cue({ patch: drift() });
    play(m, m, 320);
    m.historyMs = 9000;
    m.seek(160);
    expect(m.historyMs).toBe(9000);
    m.seek(320);
    expect(m.historyMs).toBe(9000);
  });

  it('with a store, keeps in memory what a longer length holds, and still loads the rest', async () => {
    const store = memoryStore();
    const t = transport({ history: { ms: 160, every: 50, tape, store }, catchUp: 'frames' });
    const m = mix<Part, Pose>(K, { transport: t, name: 'm', keyOf: (p) => p.id });
    m.cue({ patch: count });
    const shown = play(t, m, 800);
    t.historyMs = 5000;
    const paged = new Set(store.held.keys());
    shown.push(...play(t, m, 1600));
    // The frames before 640 had left by the raise, so the copy at 576 that only they could read
    // follows at the next copy. Nothing a frame still in memory reads goes.
    const late = [...store.held].filter(([key]) => !paged.has(key)).map(([, r]) => r);
    expect(late.map((r) => [r.stream, r.at])).toEqual([['snap', 576]]);
    for (const i of [40, 45, 99]) expect(m.project(i * 16).probe(a).x).toBe(shown[i]);
    expect(store.loads).toBe(0);
    t.seek(800);
    expect(m.probe(a).x).toBeCloseTo(shown[50] as number, 9);
    await t.prepare(160);
    t.seek(160);
    expect(m.probe(a).x).toBeCloseTo(shown[10] as number, 9);
  });

  it('is written on the transport of a mix that shares one, and only where history is kept', () => {
    const t = transport({ history: { ms: 100 } });
    const m = mix<Part, Pose>(K, { transport: t });
    expect(() => {
      m.historyMs = 200;
    }).toThrow(/transport/);
    expect(m.historyMs).toBe(100);
    const bare = mix<Part, Pose>(K);
    expect(() => {
      bare.historyMs = 200;
    }).toThrow(/history/);
    for (const ms of [-1, Number.NaN])
      expect(() => {
        t.historyMs = ms;
      }).toThrow(RangeError);
    expect(t.historyMs).toBe(100);
  });
});
