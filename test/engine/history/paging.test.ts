import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, mul, sum } from '../../../src/engine/fold/channels.js';
import { HistoryMiss, page } from '../../../src/engine/history/paging.js';
import { projectAll } from '../../../src/engine/history/tape/project.js';
import { cover } from '../../../src/engine/history/unpage.js';
import { before } from '../../../src/engine/history/unpage-voice.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { slew } from '../../../src/engine/mix/signals/follow.js';
import { level } from '../../../src/engine/mix/signals/signals.js';
import type { Placed } from '../../../src/engine/time/anchor.js';
import { outTarget } from '../../../src/engine/time/place.js';
import { markAt } from '../../../src/engine/time/transport/pace.js';
import { transport } from '../../../src/engine/time/transport/transport.js';
import { VoiceHandle } from '../../../src/engine/voice/handle.js';
import type { Handle, HistoryOptions, Mix, MixOptions, Paged, Patch } from '../../../src/types.js';
import { glide, spring, tween } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';
import { memoryStore } from '../../store.js';

interface P {
  x: number;
}
const K = kit<P>({ x: sum() });
const ramp = (ms: number) => patch<string, P>(ms, (ph) => ({ x: ph * 100 }), { writes: ['x'] });

describe('history without a store', () => {
  it('refuses a seek back past what an earlier seek let go', () => {
    const m = mix<string, P>(K, { history: { ms: 500, tape } });
    for (let t = 0; t <= 2000; t += 100) {
      m.sync(t);
      if (t === 300) m.cue({ patch: ramp(1000), subjects: ['a'], loop: false });
    }
    m.seek(1600);
    // 1200 is within 500 of 1600, but the run let go of it at 1500, when it stood at 2000.
    expect(() => m.seek(1200)).toThrow(/older/);
    expect(() => m.project(1200)).toThrow(/older/);
    expect(m.now).toBe(1600);
  });
});

describe('history options changed after they were given', () => {
  const run = (m: { sync(t: number): void }) => {
    for (let t = 0; t <= 1000; t += 100) m.sync(t);
  };
  /** Its horizon and what it paged, for a mix alone and for a transport, `edit` made to its options. */
  const kept = (shared: boolean, edit: (h: HistoryOptions) => void) => {
    const store = memoryStore();
    const history: HistoryOptions = { ms: 500, tape, store };
    const t = shared ? transport({ history }) : undefined;
    const m = mix<string, P>(K, {
      name: 'm',
      ...(t === undefined ? { history } : { transport: t }),
    });
    edit(history);
    m.cue({ patch: ramp(100), subjects: ['a'] });
    run(t ?? m);
    return { horizon: m.horizon, paged: store.held.size };
  };

  for (const shared of [false, true])
    it(`change nothing for ${shared ? 'a transport' : 'a mix alone'}`, () => {
      const as = kept(shared, () => {});
      expect(as.paged).toBeGreaterThan(0);
      const edited = kept(shared, (h) => {
        h.ms = 50;
        h.store = memoryStore();
        h.inputs = true;
      });
      expect(edited).toEqual(as);
    });

  it('do not give a store to a transport made without one', () => {
    const history: HistoryOptions = { ms: 500, tape };
    const t = transport({ history });
    const m = mix<string, P>(K, { transport: t });
    history.store = memoryStore();
    run(t);
    expect(t.history?.store).toBeUndefined();
    expect(m.horizon).toBe(500);
  });

  it('are refused through the transport', () => {
    const { history } = transport({ history: { ms: 500, tape } });
    expect(() => {
      // @ts-expect-error a transport's history is fixed once it is made
      (history as NonNullable<typeof history>).ms = 50;
    }).toThrow(TypeError);
  });

  it('are read where a class gives them', () => {
    class Kept {
      get ms() {
        return 500;
      }
      get tape() {
        return tape;
      }
    }
    const t = transport({ history: new Kept() });
    run(t);
    t.seek(600);
    expect(t.now).toBe(600);
  });
});

interface Pose {
  x: number;
  gain: number;
}
const KP = kit<Pose>({ x: sum(), gain: mul() });
interface Part {
  id: string;
}
const a = { id: 'a' };
const b = { id: 'b' };
const probes = (m: Mix<Part, Pose>) => [a, b].map((s) => ({ ...m.probe(s) }));

const wave = patch<Part, Pose>(400, (phase) => ({ x: Math.sin(phase * 2 * Math.PI) * 10 }), {
  writes: ['x'],
});
const fall = keys<Part, Pose>(300, [
  { at: 0, delta: { gain: 1 } },
  { at: 1, delta: { gain: 0.2 } },
]);
// Integrates toward 50 by explicit Euler, so its value depends on how it is stepped.
const drift = () =>
  patch<Part, Pose, { x: number }>(0, (_p, _s, st) => ({ x: st.state.x }), {
    writes: ['x'],
    state: () => ({ x: 0 }),
    step: (s, dt) => {
      s.x += (50 - s.x) * Math.min(1, dt / 200);
    },
    pack: (s) => ({ ...s }),
    unpack: (d) => ({ ...(d as { x: number }) }),
  });

const every = (from: number, to: number, step: number) => {
  const out: number[] = [];
  for (let t = from; t <= to + 1e-9; t += step) out.push(Math.round(t * 1000) / 1000);
  return out;
};

type Scene = (m: Mix<Part, Pose>, t: number, h: Record<string, Handle<Part>>) => void;

const busy: Scene = (m, t, h) => {
  if (t === 0) {
    h.wave = m.cue({ patch: wave, fade: { in: 100, out: 150 } });
    h.drift = m.cue({ patch: drift(), weight: slew(() => 1, { riseMs: 300 }) });
    h.fall = m.cue({ patch: fall, start: 200, loop: 2, fade: { out: 60 } });
  }
  if (t === 240) (h.wave as { rate: number }).rate = 2;
  if (t === 320) (h.drift as { weight: number }).weight = 0.5;
  if (t === 400) h.wave?.fade();
  if (t === 480) h.drift?.seek(100);
  if (t === 560) h.late = m.cue({ patch: wave, weight: 0.5 });
  if (t === 640) m.drop(b);
};

const paged = (store = memoryStore(), extra: Partial<MixOptions> = {}): MixOptions => ({
  history: { ms: 100, every: 50, tape, store },
  stepMs: 4,
  keyOf: (p: Part) => p.id,
  ...extra,
});

function play(scene: Scene, frames: number[], opts: MixOptions) {
  const m = mix<Part, Pose>(KP, opts);
  const h: Record<string, Handle<Part>> = {};
  const poses = new Map<number, Pose[]>();
  for (const t of frames) {
    m.sync(t);
    scene(m, t, h);
    poses.set(t, probes(m));
  }
  return { m, h, poses };
}

/** Seeks back to `t`, which the run shows, and plays on, each frame equal to what the run showed. */
function replays(run: ReturnType<typeof play>, frames: number[], t: number) {
  run.m.seek(t);
  expect(probes(run.m)).toEqual(run.poses.get(t));
  const last = frames[frames.length - 1] as number;
  for (const f of frames.filter((f) => f > t)) {
    run.m.sync(last + (f - t));
    expect(probes(run.m)).toEqual(run.poses.get(f));
  }
}

/** A voice over every subject, met by a new subject each frame and the one before dropped. */
function churn(opts: MixOptions, frames: number, spec: { stagger?: (p: Part) => number } = {}) {
  const m = mix<Part, Pose>(KP, opts);
  m.sync(0);
  m.cue({
    patch: patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }),
    loop: true,
    ...spec,
  });
  let last: Part | null = null;
  for (let i = 0; i < frames; i++) {
    m.sync((i + 1) * 16);
    const s = { id: `s${i}` };
    m.probe(s);
    if (last !== null) m.drop(last);
    last = s;
  }
  return (m as unknown as { cued: { keyed: Set<unknown> | null; staggers: { size: number } }[] })
    .cued[0];
}

describe('history with a store', () => {
  for (const lanes of [true, false])
    it(`keeps no key for a subject dropped${lanes ? '' : ', without lanes'}`, () => {
      const voice = churn(paged(memoryStore(), { lanes }), 2000);
      expect(voice?.keyed?.size ?? 0).toBeLessThan(10);
    });

  for (const lanes of [true, false])
    it(`keeps stagger answers only as long as memory${lanes ? '' : ', without lanes'}`, () => {
      const voice = churn(paged(memoryStore(), { lanes }), 2000, { stagger: () => 0 });
      expect(voice?.staggers.size).toBeLessThan(40);
    });

  // docs/schema.html, "History behind a store": the answers page with the rest and come back with them.
  for (const lanes of [true, false])
    it(`replays a stagger that never answers twice alike${lanes ? '' : ', without lanes'}`, async () => {
      const frames = every(0, 1200, 16);
      for (const seeks of [[96], [400], [656], [656, 96], [96, 400]]) {
        let calls = 0;
        const stagger = () => 30 * ++calls;
        const run = play(
          (m, t) => {
            if (t === 0) m.cue({ patch: wave, loop: true, stagger, fade: { in: 100 } });
            if (t === 304) m.drop(b);
            if (t === 608) m.drop(a);
          },
          frames,
          paged(memoryStore(), { lanes }),
        );
        const asked = calls;
        expect(asked).toBe(4);
        for (const t of seeks) {
          await run.m.prepare(t);
          const ahead = run.m.project(t);
          expect([a, b].map((s) => ({ ...ahead.probe(s) }))).toEqual(run.poses.get(t));
          run.m.seek(t);
          expect(probes(run.m)).toEqual(run.poses.get(t));
        }
        replays(run, frames, seeks[seeks.length - 1] as number);
        expect(calls).toBe(asked);
      }
    });

  it('replays a stagger past memory as the live mix played it', async () => {
    const frames = every(0, 1200, 16);
    const later = (p: Part) => (p.id === 'a' ? 0 : 150);
    const scene: Scene = (m, t) => {
      if (t === 0) m.cue({ patch: wave, loop: true, stagger: later, fade: { in: 100 } });
      if (t === 304) m.drop(b);
      if (t === 608) m.drop(a);
    };
    for (const t of [96, 400, 656]) {
      const run = play(scene, frames, paged());
      await run.m.prepare(t);
      replays(run, frames, t);
    }
  });

  for (const lanes of [true, false])
    it(`pages a subject's fade out with the drop that forgot it${lanes ? '' : ', without lanes'}`, async () => {
      const flat = patch<Part, Pose>(1000, () => ({ x: 8 }), { writes: ['x'] });
      const scene: Scene = (m, t, h) => {
        if (t === 0) h.flat = m.cue({ patch: flat, loop: true });
        if (t === 96) h.flat?.fade({ subject: a, over: 160 });
        if (t === 176) m.drop(a);
      };
      const frames = every(0, 600, 16);
      const store = memoryStore();
      const run = play(scene, frames, paged(store, { lanes }));
      await run.m.prepare(144);
      replays(run, frames, 144);
    });

  for (const lanes of [true, false])
    it(`seeks back past memory exactly once prepared${lanes ? '' : ', without lanes'}`, async () => {
      const frames = every(0, 1200, 16);
      for (const t of [208, 400, 496, 592, 656]) {
        const store = memoryStore();
        const run = play(busy, frames, paged(store, { lanes }));
        expect(store.held.size).toBeGreaterThan(0);
        await run.m.prepare(t);
        replays(run, frames, t);
      }
    });

  it('pages its rate changes, marks and frames, and brings them back for a seek past memory', async () => {
    // Rate 0 holds mix time at 256 from 256 to 336, where a cue waits on a mark announced then.
    const scene: Scene = (m, t, h) => {
      if (t === 0) busy(m, t, h);
      if (t === 128) m.rate = 2;
      if (t === 192) m.rate = 1;
      if (t === 256) m.rate = 0;
      if (t === 288) {
        m.announce('beat', { at: 300 });
        h.on = m.cue({ patch: fall, name: 'on', anchor: { start: { with: 'beat' } } });
      }
      if (t === 336) m.rate = 1;
    };
    const frames = every(0, 1600, 16);
    const store = memoryStore();
    const run = play(scene, frames, paged(store));
    const streams = new Set([...store.held.values()].map((p) => p.stream));
    expect(
      [...streams].filter((s) => s === 'pace' || s === 'mark' || s === 'frame').sort(),
    ).toEqual(['frame', 'mark', 'pace']);
    const t = run.m as unknown as { transport: { frames: unknown[]; announced: unknown[] } };
    expect(t.transport.frames.length).toBeLessThan(16);
    // Paged, and kept too while it is the only mark a later anchor could pick.
    expect(t.transport.announced).toHaveLength(1);
    for (const f of [192, 288, 320, 352]) {
      const again = play(scene, frames, paged());
      const mixT = new Map<number, number>();
      const probe = mix<Part, Pose>(KP, paged());
      const hs: Record<string, Handle<Part>> = {};
      for (const g of frames) {
        probe.sync(g);
        scene(probe, g, hs);
        mixT.set(g, probe.now);
      }
      const at = mixT.get(f) as number;
      // Rate 0 held mix time from 256 to 336: a seek there lands on the last of those frames.
      const landing = Math.max(...frames.filter((g) => mixT.get(g) === at));
      await again.m.prepare(at);
      again.m.seek(at);
      expect(probes(again.m)).toEqual(again.poses.get(landing));
      for (const g of frames.filter((g) => g > landing)) {
        again.m.sync(1600 + (g - landing));
        expect(probes(again.m)).toEqual(again.poses.get(g));
      }
    }
  });

  it('keeps the calls made before a ramp up from rate 0 once memory pages that rate out', async () => {
    const scene: Scene = (m, t) => {
      if (t === 128) {
        m.cue({ patch: fall });
        m.rate = 0;
      }
      if (t === 160) m.ramp(2, 100);
    };
    const frames = every(0, 600, 16);
    const run = play(scene, frames, paged());
    await run.m.prepare(32);
    replays(run, frames, 32);
  });

  for (const lanes of [true, false])
    it(`starts a cue anchored on a mark paged out as it would with every mark in memory${lanes ? '' : ', without lanes'}`, () => {
      const run = (store: boolean) => {
        const m = mix<string, P>(K, {
          lanes,
          history: store ? { ms: 150, every: 50, tape, store: memoryStore() } : { ms: 1e9, tape },
        });
        let h: Handle<string> | undefined;
        const xs: number[] = [];
        for (let t = 0; t <= 800; t += 16) {
          m.sync(t);
          if (t % 96 === 0 && t <= 384) m.announce(t === 96 ? 'first' : 'beat', { at: t + 10 });
          if (t === 464)
            h = m.cue({ patch: ramp(600), anchor: { start: { with: 'beat', by: 40 } } });
          if (t === 480) m.cue({ patch: ramp(600), anchor: { start: { with: 'first' } } });
          xs.push(m.probe('a').x);
        }
        const held = (m as unknown as { transport: { announced: unknown[] } }).transport.announced;
        return { xs, state: h?.state, held: held.length };
      };
      const all = run(false);
      const paged = run(true);
      expect(all.state).toBe('live');
      expect(paged.xs).toEqual(all.xs);
      // Of the five beats behind memory, the first and last stay, and the one named `first`.
      expect(paged.held).toBe(3);
    });

  it('throws HistoryMiss before anything moves when nothing was prepared', () => {
    const frames = every(0, 1200, 16);
    const run = play(busy, frames, paged());
    const before = probes(run.m);
    let miss: unknown;
    try {
      run.m.seek(208);
    } catch (e) {
      miss = e;
    }
    expect(miss).toBeInstanceOf(HistoryMiss);
    expect((miss as HistoryMiss).at).toBe(208);
    expect((miss as HistoryMiss).mix).toBe('');
    expect(run.m.now).toBe(1200);
    expect(probes(run.m)).toEqual(before);
    expect(() => run.m.project(208)).toThrow(HistoryMiss);
  });

  it('reads back past memory once prepared', async () => {
    const frames = every(0, 1200, 16);
    const run = play(busy, frames, paged());
    await run.m.prepare(400);
    const p = run.m.project(496);
    expect([a, b].map((s) => ({ ...p.probe(s) }))).toEqual(run.poses.get(496));
    expect(run.m.now).toBe(1200);
  });

  it('loads nothing for a time memory still holds', async () => {
    const store = memoryStore();
    const run = play(busy, every(0, 1200, 16), paged(store));
    await run.m.prepare(1150);
    expect(store.loads).toBe(0);
    run.m.seek(1150);
  });

  it('forgets the future a seek back leaves, so a later seek reads the one played since', async () => {
    const frames = every(0, 1200, 16);
    const run = play(busy, frames, paged());
    await run.m.prepare(400);
    run.m.seek(400);
    // A different future from 528, where the tape's calls before it play again: no drop, and a
    // voice of its own.
    const other = mix<Part, Pose>(KP, paged());
    const h: Record<string, Handle<Part>> = {};
    const again = new Map<number, Pose[]>();
    for (const t of frames) {
      other.sync(t);
      if (t < 528) busy(other, t, h);
      if (t === 528) other.cue({ patch: fall, weight: 0.3 });
      again.set(t, probes(other));
    }
    for (const f of frames.filter((f) => f > 400)) {
      run.m.sync(1200 + (f - 400));
      if (f === 528) run.m.cue({ patch: fall, weight: 0.3 });
      expect(probes(run.m)).toEqual(again.get(f));
    }
    await run.m.prepare(704);
    run.m.seek(704);
    expect(probes(run.m)).toEqual(again.get(704));
  });

  it('does not archive an unreached mark when a reversing ramp predicts an old time', () => {
    const store = memoryStore();
    const m = mix<string, P>(K, { history: { ms: 100, tape, store } });
    m.sync(1000);
    m.announce('beat', { at: 1500 });
    m.call('reverse', () => m.ramp(-1, 200));
    m.sync(1010);
    expect([...store.held.values()].filter((r) => r.stream === 'mark')).toEqual([]);
    m.rate = 1;
    m.sync(1500);
    m.sync(1700);
    const saved = [...store.held.values()].find((r) => r.stream === 'mark');
    expect(saved?.at).toBeCloseTo(1499.5);
  });

  it('finds a paged mark after a seek back to before a later one, announced behind memory, displaced it', () => {
    const anchored = (resolver: 'last' | 'earliest', store: boolean) => {
      const m = mix<string, P>(K, {
        history: store ? { ms: 400, tape, store: memoryStore() } : { ms: 100_000, tape },
      });
      for (let t = 0; t <= 1296; t += 16) {
        m.sync(t);
        if (t === 96) m.announce('beat', { at: 100 });
        if (t === 192) m.announce('beat', { at: 200 });
        // Behind memory as they are made: they page at the next sync, displacing both as ends.
        if (t === 1200) for (const at of [150, 60, 250]) m.announce('beat', { at });
      }
      m.seek(1100);
      const h = m.cue({
        patch: ramp(100),
        subjects: ['a'],
        anchor: { start: { with: { name: 'beat', resolver }, by: 1000 } },
      });
      for (let t = 1312; t <= 1400; t += 16) m.sync(t);
      return m.marks(-1e9, 1e9).find((k) => k.voice === h.id && k.mark === 'start')?.timestamp;
    };
    for (const resolver of ['last', 'earliest'] as const)
      expect(anchored(resolver, true)).toBe(anchored(resolver, false));
    expect(anchored('last', true)).toBe((anchored('earliest', true) as number) + 100);
  });

  it('tells the store of a seek back within memory, which can hold a record made after it', () => {
    const store = memoryStore();
    const m = mix<string, P>(K, { history: { ms: 100, every: 50, tape, store } });
    for (let t = 0; t <= 1200; t += 16) {
      m.sync(t);
      // Older than memory reaches the moment it is made, so it pages at the next sync.
      if (t === 1152) m.announce('beat', { at: 900 });
    }
    const marks = () => [...store.held.values()].filter((r) => r.stream === 'mark');
    expect(marks()).toHaveLength(1);
    m.seek(1136);
    expect(marks()).toEqual([]);
  });

  it('needs keyOf for a subject that is not a string or number', () => {
    const m = mix<Part, Pose>(KP, { history: { ms: 100, tape, store: memoryStore() } });
    m.sync(0);
    m.cue({ patch: wave });
    expect(() => m.probe(a)).toThrow(/keyOf/);
    const ids = mix<string, Pose>(KP, { history: { ms: 100, tape, store: memoryStore() } });
    ids.sync(0);
    ids.cue({ patch: wave as unknown as Patch<string, Pose, unknown> });
    ids.probe('a');
  });

  it('refuses at cue a stateful patch with no pack and unpack', () => {
    const m = mix<Part, Pose>(KP, paged());
    const bare = patch<Part, Pose, { x: number }>(0, (_p, _s, st) => ({ x: st.state.x }), {
      writes: ['x'],
      state: () => ({ x: 0 }),
      step: () => {},
    });
    expect(() => m.cue({ patch: bare })).toThrow(/pack/);
    const plain = mix<Part, Pose>(KP, { history: { ms: 100, tape } });
    plain.cue({ patch: bare });
  });

  it('names every mix on a transport with a store, once', () => {
    const t = transport({ history: { ms: 100, tape, store: memoryStore() } });
    expect(() => mix(K, { transport: t })).toThrow(/name/);
    mix(K, { transport: t, name: 'one' });
    expect(() => mix(K, { transport: t, name: 'one' })).toThrow(/one/);
  });

  it('pages a motion patch’s stretches and released runs, and plays them back exactly', async () => {
    const frames = every(0, 1200, 16);
    for (const t of [80, 208, 400, 656]) {
      const s = spring<Part, Pose>('x', { from: 0, to: 100 });
      const scene: Scene = (m, at) => {
        if (at === 0) m.cue({ patch: s });
        if (at === 96) s.to(a, 20, 500);
        if (at === 304) s.to(a, -40);
        if (at === 400) s.push(b, 300);
        if (at === 496) s.to(a, 70);
        if (at === 640) m.drop(b);
        if (at === 800) s.to(b, 10);
        if (at === 1008) m.drop(b);
      };
      const store = memoryStore();
      const run = play(scene, frames, paged(store));
      const streams = new Set([...store.held.values()].map((p) => p.stream));
      expect(streams).toContain('stretch');
      expect(streams).toContain('released');
      await run.m.prepare(t);
      replays(run, frames, t);
    }
  });

  it('loads the stretch active at a read when its start was written after its end', async () => {
    const store = memoryStore();
    const all = store.load.bind(store);
    store.load = async (time) => {
      const records = await all(time);
      const latest = new Map<string, (typeof records)[number]>();
      const rest = records.filter((p) => {
        if (p.stream !== 'stretch' || p.at > time) return true;
        const key = JSON.stringify([p.mix, p.voice, p.subject]);
        const prev = latest.get(key);
        if (prev === undefined || prev.at < p.at || (prev.at === p.at && prev.seq < p.seq))
          latest.set(key, p);
        return false;
      });
      return [...rest, ...latest.values()];
    };
    const m = mix<Part, Pose>(KP, paged(store));
    const tw = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
    m.sync(0);
    m.cue({ patch: tw });
    m.probe(a);
    m.sync(100);
    tw.set(a, 30, 300);
    m.probe(a);
    m.sync(150);
    tw.set(a, 20, 200);
    m.probe(a);
    for (const t of [200, 250, 300, 500, 700]) {
      m.sync(t);
      const pose = m.probe(a);
      if (t === 250) expect(pose.x).toBe(10);
    }
    expect([...store.held.values()].some((p) => p.stream === 'stretch')).toBe(true);
    await m.prepare(250);
    m.seek(250);
    expect(m.probe(a).x).toBe(10);
  });

  for (const lanes of [true, false])
    it(`pages a dropped subject's motion run after its voice ended, so a seek back keeps its set${lanes ? '' : ', without lanes'}`, async () => {
      const m = mix<string, P>(K, {
        lanes,
        history: { ms: 150, every: 50, tape, store: memoryStore() },
        stepMs: 4,
        keyOf: (s: string) => s,
      });
      let h: Handle<string> | undefined;
      let at40 = 0;
      for (let t = 0; t < 600; t += 20) {
        m.sync(t);
        if (t === 0) h = m.cue({ patch: glide<string, P>('x', { from: 0, velocity: 100 }) });
        if (t === 20) h?.set('a', 5);
        if (t === 200) m.drop('a');
        // Its voice ends, so the motion patch has no voice asking it when `b`'s drop pages `a`'s run.
        if (t === 380) m.mute({ over: 0 });
        if (t === 520) m.drop('b');
        if (t === 40) at40 = m.probe('a').x;
        m.probe('a');
        m.probe('b');
      }
      await m.prepare(40);
      expect(m.project(40).probe('a').x).toBe(at40);
      await m.prepare(40);
      m.seek(40);
      expect(m.probe('a').x).toBe(at40);
    });

  // Two sets in one frame leave two stretches in force by it, and under a voice clock at rate 0 a
  // set releases its stretch at the very time the one before it was.
  for (const lanes of [true, false])
    for (const how of ['two sets in one frame', 'a set at rate 0'] as const)
      it(`seeks back past memory to before a motion set, after ${how}${lanes ? '' : ', without lanes'}`, async () => {
        const m = mix<string, P>(K, {
          lanes,
          history: { ms: 150, every: 50, tape, store: memoryStore() },
          stepMs: 4,
          keyOf: (s: string) => s,
        });
        let h: Handle<string> | undefined;
        const seen: number[] = [];
        const seqs: number[] = [];
        for (let t = 0; t <= 480; t += 32) {
          m.sync(t);
          if (t === 0)
            h = m.cue({
              patch: spring<string, P>('x', { from: 1, to: 2 }),
              subjects: ['a'],
              ...(how === 'a set at rate 0' ? { rate: 0 } : {}),
            });
          if (t === 96) {
            h?.set('a', 8);
            if (how === 'two sets in one frame') h?.set('a', 5);
          }
          seen.push(m.probe('a').x);
          seqs.push(m.seq);
        }
        const frame = seqs[2] as number;
        await m.prepare({ frame });
        m.seek({ frame });
        expect(m.probe('a').x).toBe(seen[2]);
      });

  for (const lanes of [true, false])
    it(`sends again, after a seek past memory, what a record steps after the moment stamped before it${lanes ? '' : ', without lanes'}`, async () => {
      // Sends at each 50 ms of steps. Run back past its start and turned forward at half speed, its
      // steps stamp behind the mix clock, so some stamped before the moment are sent after it.
      const sender = patch<string, P, { n: number }>(400, () => ({}), {
        writes: [],
        state: () => ({ n: 0 }),
        step: (st, dt, _s, setting) => {
          const before = Math.floor(st.n / 50);
          st.n += dt;
          if (Math.floor(st.n / 50) !== before) setting.send(Math.floor(st.n / 50));
        },
        pack: (st) => st,
        unpack: (st) => st as { n: number },
      });
      const m = mix<string, P>(K, {
        lanes,
        history: { ms: 150, every: 50, tape, store: memoryStore() },
        stepMs: 8,
        keyOf: (s: string) => s,
      });
      let h: Handle<string> | undefined;
      const frame = (host: number, t: number) => {
        m.sync(host);
        if (host === t && t === 0)
          h = m.cue({ patch: sender, subjects: ['a'], seek: 130, rate: -1, stagger: () => 80 });
        if (host === t && t === 48) h?.ramp(0.5, 100);
        if (host === t && t === 320 && h) h.rate = -1;
        if (host === t && t === 400 && h) h.rate = 1;
        m.probe('a');
        return m.drain().map((e) => `${e.timestamp}:${e.event}`);
      };
      const ts = Array.from({ length: 60 }, (_, i) => i * 16);
      const sent = ts.map((t) => frame(t, t));
      const k = 26;
      await m.prepare(ts[k] as number);
      m.seek(ts[k] as number);
      m.probe('a');
      m.drain();
      const again = ts.slice(k + 1).map((t, i) => frame(960 + 16 * i, t));
      expect(again).toEqual(sent.slice(k + 1));
    });

  it('reads input signals and host fields back past memory as they were', async () => {
    const host = { pointer: { x: 0 } };
    const follow = patch<Part, Pose>(
      0,
      (_p, _s, st) => ({ gain: 1 + (st.host as typeof host).pointer.x }),
      { writes: ['gain'], reads: ['pointer'] },
    );
    const knob = level<Part>(0.2);
    const m = mix<Part, Pose>(KP, {
      ...paged(),
      host,
      history: { ms: 100, inputs: true, tape, store: memoryStore() },
    });
    m.cue({ patch: wave, weight: slew(knob, { riseMs: 100, fallMs: 100 }) });
    m.cue({ patch: follow });
    const seen = new Map<number, Pose>();
    for (const t of every(0, 1000, 20)) {
      host.pointer.x = t < 300 ? t / 100 : 3;
      m.sync(t);
      if (t === 200) knob.set(0.9);
      if (t === 600) knob.set(0.4);
      seen.set(t, { ...m.probe(a) });
    }
    await m.prepare(100);
    for (const t of [100, 220, 260, 640]) {
      const p = m.project(t);
      expect({ ...p.probe(a) }).toEqual(seen.get(t));
      expect(p.assess(a)).toEqual({ x: 'exact', gain: 'exact' });
    }
  });
});

describe.each(['alone', 'in a join', 'in an owner'])(
  'a voice waiting %s at a mark that memory lets go of',
  (how) => {
    // The grid holds the mix's time at 200 while every mark passes.
    const played = (paged: boolean) => {
      const m = mix<string, P>(K, {
        grid: 200,
        history: { ms: paged ? 20 : 10000, tape, ...(paged && { store: memoryStore() }) },
      }) as Mixer<string, P>;
      const next = { after: { name: 'beat', score: 's', resolver: 'next' as const } };
      m.sync(0);
      m.sync(200);
      for (const at of [190, 250, 350]) m.announce('beat', { at, score: 's' });
      m.sync(220);
      m.cue({
        patch: ramp(1000),
        anchor: { start: how === 'in a join' ? { all: [next] } : next },
        owner: how === 'in an owner' ? m.owns({}) : undefined,
      });
      for (const t of [380, 390, 400]) m.sync(t);
      return m;
    };
    const seen = (m: Mixer<string, P>) => [m.cued.at(-1)?.start, m.probe('a').x];

    it('starts there', () => {
      const expected = seen(played(false));
      expect(expected[1]).toBe(15);
      expect(seen(played(true))).toEqual(expected);
    });

    it('starts there again after a seek back to before it did', () => {
      const again = (paged: boolean) => {
        const m = played(paged);
        for (const t of [401, 402]) m.sync(t);
        m.seek(395);
        m.sync(410);
        return seen(m);
      };
      expect(again(true)).toEqual(again(false));
    });
  },
);

it('times a mark announced behind the clocks in memory as if none had been paged', async () => {
  const played = async (paged: boolean) => {
    const m = mix<string, P>(K, {
      history: { ms: paged ? 50 : 10000, tape, ...(paged && { store: memoryStore() }) },
    }) as Mixer<string, P>;
    m.sync(0);
    m.sync(100);
    m.rate = 2;
    m.sync(150);
    m.sync(200);
    m.sync(210);
    m.announce('late', { at: 75, score: 's' });
    m.cue({
      patch: ramp(1000),
      loop: true,
      anchor: { start: { after: { name: 'late', score: 's' }, by: 300 } },
    });
    const seen: unknown[] = [];
    // Twice, as the mark pages again once the clocks are loaded back.
    for (const t of [250, 300, 350, 400, 450]) m.sync(t);
    for (const [at, on] of [
      [320, 500],
      [400, 600],
    ] as const) {
      const time = (x: Mixer<string, P>) => x.announced.map((a) => markAt(x.pace, a, x.u)).join();
      await m.prepare(paged ? 0 : at);
      if (paged) cover(m.transport, 0);
      seen.push(time(m), m.project(at).timestamp);
      for (const t of [on, on + 50, on + 100]) m.sync(t);
    }
    await m.prepare(0);
    m.seek(330);
    seen.push(m.announced.map((a) => markAt(m.pace, a, m.u)).join(), m.now);
    return seen;
  };
  const expected = await played(false);
  expect(expected[0]).toBe('75');
  expect(await played(true)).toEqual(expected);
});

describe('a read back and a seek to before a rate change, once a mark after it has paged', () => {
  // The clock at 60 reads the mark as 100, and the one set at 80 reads it as 90.
  async function played() {
    const m = mix<string, { x: number }>(kit<{ x: number }>({ x: sum() }), {
      history: { ms: 50, tape, store: memoryStore() },
    }) as Mixer<string, { x: number }>;
    m.sync(0);
    m.announce('hit', { at: 100, score: 's' });
    m.cue({
      patch: patch<string, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
      anchor: { out: { after: { name: 'hit', score: 's' } } },
      name: 'until the hit',
    });
    let frame = 0;
    for (let t = 20; t <= 400; t += 20) {
      m.sync(t);
      if (t === 60) frame = m.seq;
      if (t === 80) m.rate = 0.5;
      m.probe('a');
    }
    await m.prepare(0);
    return { m, frame };
  }
  // What the voice's anchor answers there, which `place` puts its fade out by.
  const outOf = (m: Mixer<string, { x: number }>) => {
    const voice = m.cued.find((v) => v.spec.name === 'until the hit') as (typeof m.cued)[number];
    return outTarget(m, voice, voice.spec.anchor as Placed, false).time;
  };

  it.each(['time', 'frame'])('answers the mark alike, by %s', async (by) => {
    const { m, frame } = await played();
    const to = by === 'time' ? 65 : { frame };
    if (typeof to !== 'number') await m.prepare(to);
    let read: number | null | undefined;
    projectAll(m.transport, to, undefined, undefined, undefined, undefined, (copies) => {
      read = outOf(copies.get(m as never) as never);
    });
    expect(read).toBe(100);
    m.seek(to);
    expect(outOf(m)).toBe(100);
  });
});

it('pages an expired subject leaving with no subsequent departures', () => {
  const store = memoryStore();
  const m = mix<string, P>(K, { history: { ms: 100, store } });
  m.cue({ patch: ramp(10000), loop: true });
  m.sync(0);
  m.probe('a');
  m.sync(20);
  m.drop('a');
  expect([...store.held.values()].some((r) => r.stream === 'left')).toBe(false);
  m.sync(200);
  expect([...store.held.values()].some((r) => r.stream === 'left' && r.subject === 'a')).toBe(true);
});

it('reports the same rate on a done voice after paging its handle out', () => {
  const build = () => ({ patch: ramp(100) });
  const m = mix<string, P>(K, {
    history: { ms: 100, tape, store: memoryStore(), revive: build },
  });
  m.sync(0);
  const h = m.cue({ ...build(), subjects: ['a'], rate: 2, as: { kind: 'ramp', data: null } });
  m.sync(80);
  expect(h.state).toBe('done');
  expect(h.rate).toBe(2);
  m.sync(500);
  expect(VoiceHandle.voiceOf(h as VoiceHandle<string, P>)).toBeNull();
  expect(h.rate).toBe(2);
});

it('keeps each mix’s endpoint for a locally inherited score after archiving', () => {
  const t = transport({ history: { ms: 100, tape, store: memoryStore() } });
  const first = mix<string, P>(K, { name: 'first', transport: t });
  const middle = mix<string, P>(K, { name: 'middle', transport: t });
  const last = mix<string, P>(K, { name: 'last', transport: t });
  t.sync(0);
  for (const [i, m] of [first, middle, last].entries()) {
    t.sync(10 + i * 10);
    m.announce('beat', { score: 'song' });
  }
  t.sync(180);
  t.sync(250);
  const h = middle.cue({
    patch: ramp(1000),
    score: 'song',
    anchor: { start: { with: 'beat' } },
  });
  t.sync(260);
  expect(h.elapsed).toBe(240);
});

describe('a store written before a span child kept what its `earliest` had answered', () => {
  for (const order of ['queue', 'together'] as const)
    for (const to of [160, 200, 220, 260])
      it(`plays the child as it played (${order}, sought to ${to})`, async () => {
        const inner = memoryStore();
        let stripped = 0;
        const strip = (v: unknown): void => {
          if (v === null || typeof v !== 'object') return;
          if ('floorSeen' in v) {
            stripped++;
            delete v.floorSeen;
          }
          for (const e of Object.values(v)) strip(e);
        };
        const store = {
          ...inner,
          async load(t: number) {
            const out = await inner.load(t);
            strip(out);
            return out;
          },
        };
        const m = mix<string, P>(K, { history: { ms: 100, every: 50, tape, store } });
        m.sync(0);
        const owner = m.span({ duration: 3000, score: 's', order });
        m.cue({ patch: ramp(100), owner });
        const bell = { name: 'bell', score: 's' };
        const child = m.cue({ patch: ramp(300), owner, earliest: { after: bell, by: 30 } });
        const live = new Map<number, number>();
        for (let t = 20; t <= 800; t += 20) {
          m.sync(t);
          // Controls written often, so the store holds some from each side of the answer.
          if (t % 40 === 0) child.weight = t % 80 === 0 ? 0.5 : 1;
          live.set(t, m.probe('a').x);
          if (t === 200) m.announce('bell', { score: 's' });
        }
        await m.prepare(to);
        expect(stripped).toBeGreaterThan(0);
        m.seek(to);
        for (let t = to + 20; t <= 560; t += 20) {
          m.sync(800 + t - to);
          expect(m.probe('a').x, `at ${t}`).toBe(live.get(t));
        }
      });
});

describe('restoring archived journal entries', () => {
  it('fills gaps between resident frames and keeps all resident entries at a shared frame', () => {
    const loaded = [
      { seq: 2, value: 'old archive' },
      { seq: 2, value: 'latest archive' },
      { seq: 3, value: 'overlap' },
    ];
    const held = [
      { seq: 1, value: 'seed' },
      { seq: 3, value: 'early' },
      { seq: 3, value: 'late' },
    ];
    expect(before(loaded, held)).toEqual([held[0], loaded[1], held[1], held[2]]);
  });
});

it.each([true, false])(
  'retains the next beat when a competing mix drops before paging: %s',
  (early) => {
    const t = transport({ history: { ms: 20, tape, store: memoryStore() } });
    const m = mix<string, P>(K, { name: 'listener', grid: 200, transport: t });
    const other = mix<string, P>(K, { name: 'other', transport: t });
    t.sync(0);
    t.sync(200);
    for (const at of [190, 250, 350]) m.announce('beat', { at, score: 's' });
    other.announce('beat', { at: 230, score: 's' });
    t.sync(220);
    m.cue({
      patch: ramp(1000),
      anchor: { start: { after: { name: 'beat', score: 's', resolver: 'next' } } },
    });
    if (early) t.drop(other);
    t.sync(380);
    if (!early) t.drop(other);
    t.sync(400);
    expect(m.probe('a').x).toBe(15);
  },
);

it.each([false, true])('keeps the next beat for a fresh cue (transport grid %s)', (shared) => {
  const t = transport({ grid: shared ? 200 : 0, history: { ms: 20, tape, store: memoryStore() } });
  const m = mix<string, P>(K, { name: 'listener', ...(!shared && { grid: 200 }), transport: t });
  t.sync(0);
  t.sync(200);
  for (const at of [190, 250, 350]) m.announce('beat', { at, score: 's' });
  t.sync(220);
  t.sync(380);
  m.cue({
    patch: ramp(1000),
    anchor: { start: { after: { name: 'beat', score: 's', resolver: 'next' } } },
  });
  t.sync(400);
  expect(m.probe('a').x).toBe(15);
  t.sync(600);
  t.sync(800);
  expect((m as Mixer<string, P>).announced.some((a) => a.at === 250)).toBe(false);
});

it('keeps a paged announcement selected by a pending span floor', () => {
  const t = transport({ history: { ms: 20, tape, store: memoryStore() } });
  const m = mix<string, P>(K, { name: 'listener', grid: 200, transport: t }) as Mixer<string, P>;
  t.sync(0);
  t.sync(200);
  for (const at of [190, 250, 350]) m.announce('beat', { at, score: 's' });
  t.sync(220);
  const span = m.span({ order: 'together' });
  m.cue({
    owner: span,
    patch: ramp(1000),
    earliest: {
      all: [
        { with: { name: 'beat', score: 's', resolver: 'next' } },
        { with: { name: 'ready', score: 's' } },
      ],
    },
  });
  t.sync(380);
  t.sync(400);
  expect(m.announced.filter((a) => a.name === 'beat').map((a) => a.at)).toContain(250);
});

it('exposes only the latest row when a prepared frame is paged again', async () => {
  const m = mix<string, P>(K, { history: { ms: 100, tape, store: memoryStore() } }) as Mixer<
    string,
    P
  >;
  m.sync(0);
  m.sync(200);
  const clock = m.transport;
  const positive: Paged = {
    mix: '',
    stream: 'sent',
    voice: 1,
    subject: 'a',
    at: 0,
    seq: 1,
    data: { n: 3 },
  };
  const mark: Paged = { mix: '', stream: 'mark', subject: 1, at: 0, seq: 1, data: { at: 5 } };
  page(clock, [positive, mark], 100);
  await m.prepare(0);
  const reset = { ...positive, data: { reset: true } };
  const timed = { ...mark, data: { at: 5, t: 2 } };
  page(clock, [reset, timed], 100);
  expect(
    clock.pager?.loaded?.records.filter((r) => r.stream === 'sent' || r.stream === 'mark'),
  ).toEqual([reset, timed]);
});

it.each([false, true])(
  'keeps a same-frame announcement cut across an in-flight load: %s',
  async (inFlight) => {
    const disk = memoryStore();
    let delayed = false;
    let resume: (() => void) | undefined;
    const store = {
      ...disk,
      async load(at: number) {
        const snapshot = disk.load(at);
        if (delayed)
          await new Promise<void>((resolve) => {
            resume = resolve;
          });
        return snapshot;
      },
    };
    const t = transport({ history: { ms: 40, tape, store } });
    const a = mix<string, P>(K, { name: 'remaining', transport: t }) as Mixer<string, P>;
    const b = mix<string, P>(K, { name: 'dropped', transport: t });
    t.sync(100);
    t.sync(150);
    const frame = a.seq;
    t.announce('before', { at: 120, score: 'scene' });
    t.drop(b);
    t.announce('after', { at: 120, score: 'scene' });
    t.sync(200);
    t.sync(250);
    const names = (rows: Iterable<{ stream: string; data: unknown }>) =>
      [...rows].filter((r) => r.stream === 'mark').map((r) => (r.data as { name: string }).name);
    expect(names(store.held.values())).toEqual(['before', 'after']);
    await t.prepare({ frame });
    delayed = inFlight;
    const loading = inFlight ? t.prepare(120) : undefined;
    t.seek({ frame });
    expect(a.transport.announced.map((mark) => mark.name)).toEqual(['before']);
    if (inFlight) {
      expect(resume).toBeDefined();
      resume?.();
      await loading;
    } else await t.prepare(120);
    expect(names(a.transport.pager?.loaded?.records ?? [])).toEqual(['before']);
  },
);

it.each([false, true])('keeps a playing voice’s next out across paging (%s)', (paged) => {
  const m = mix<string, P>(K, {
    grid: 200,
    history: { ms: paged ? 20 : 10000, tape, ...(paged && { store: memoryStore() }) },
  }) as Mixer<string, P>;
  m.sync(0);
  const voice = m.cue({
    patch: ramp(1000),
    loop: true,
    anchor: { out: { with: { name: 'beat', score: 's', resolver: 'next' } } },
  });
  m.sync(200);
  for (const at of [190, 250, 350]) m.announce('beat', { at, score: 's' });
  for (const at of [200, 220, 380, 390]) m.sync(at);
  expect(m.announced.map((mark) => mark.at)).toContain(250);
  m.announce('unrelated');
  m.sync(395);
  expect(m.cued.find((v) => v.id === voice.id)?.outAt).toBe(250);
});
