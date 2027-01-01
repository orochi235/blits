import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it, vi } from 'vitest';
import { kit, mul, sum } from '../../../../src/engine/fold/channels.js';
import { HistoryMiss } from '../../../../src/engine/history/paging.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { slew } from '../../../../src/engine/mix/signals/follow.js';
import { peak } from '../../../../src/engine/mix/signals/signals.js';
import { MOST } from '../../../../src/engine/time/limits.js';
import { type Stint, stintCount } from '../../../../src/engine/time/stints.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import { Outs } from '../../../../src/engine/voice/gone/revive.js';
import { VoiceHandle } from '../../../../src/engine/voice/handle.js';
import type { Voice } from '../../../../src/engine/voice/voice.js';
import type {
  Described,
  Handle,
  HistoryOptions,
  Mix,
  MixOptions,
  Paged,
  VoiceSpec,
} from '../../../../src/types.js';
import { spring, tween } from '../../../../src/values/motion/motion.js';
import { patch } from '../../../../src/values/motion/patch.js';
import { memoryStore } from '../../../store.js';

interface Pose {
  x: number;
  gain: number;
}
const K = kit<Pose>({ x: sum(), gain: mul() });
interface Part {
  id: string;
}
const a = { id: 'a' };
const b = { id: 'b' };
const probes = (m: Mix<Part, Pose>) => [a, b].map((s) => ({ ...m.probe(s) }));
const every = (from: number, to: number, step: number) => {
  const out: number[] = [];
  for (let t = from; t <= to; t += step) out.push(t);
  return out;
};

const wave = patch<Part, Pose>(400, (phase) => ({ x: Math.sin(phase * 2 * Math.PI) * 10 }), {
  writes: ['x'],
});

/** What astv does: every voice is built from plain data, so the store can rebuild it. */
function build(d: Described): VoiceSpec<Part, Pose> {
  const data = d.data as { w: number };
  switch (d.kind) {
    case 'wave':
      return { patch: wave, weight: data.w, loop: false, fade: { in: 50, out: 50 } };
    case 'spring':
      return { patch: spring<Part, Pose>('x', { from: 0, to: 100 }) };
    case 'staggered':
      return {
        patch: tween<Part, Pose>('x', { from: 0, to: 1, ms: 100, ease: 'linear' }),
        stagger: () => 200,
      };
    default:
      return {
        patch: patch<Part, Pose, { x: number }>(0, (_p, _s, st) => ({ x: st.state.x }), {
          writes: ['x'],
          state: () => ({ x: 0 }),
          step: (s, dt) => {
            s.x += (50 - s.x) * Math.min(1, dt / 200);
          },
          pack: (s) => ({ ...s }),
          unpack: (p) => ({ ...(p as { x: number }) }),
        }),
        // State kept by two signals inside a third, which no path into the spec reaches.
        weight: peak(
          slew(() => 1, { riseMs: 300 }),
          slew(() => 0.5, { riseMs: 100 }),
        ),
      };
  }
}

const cue = (m: Mix<Part, Pose>, d: Described) => {
  const spec = build(d);
  return { spec, h: m.cue({ ...spec, as: d }) };
};

const opts = (store = memoryStore()): MixOptions & { history: HistoryOptions } => ({
  history: { ms: 100, every: 50, tape, store, revive: build },
  stepMs: 4,
  keyOf: (p: Part) => p.id,
});

type Scene = (m: Mix<Part, Pose>, t: number, h: Record<string, Handle<Part>>) => void;

const roster: Scene = (m, t, h) => {
  if (t === 0) {
    h.wave = cue(m, { kind: 'wave', data: { w: 0.5 } }).h;
    const s = cue(m, { kind: 'spring', data: {} });
    h.spring = s.h;
    (h as Record<string, unknown>).patch = s.spec.patch;
  }
  if (t === 48) h.drift = cue(m, { kind: 'drift', data: {} }).h;
  if (t === 96) (h as unknown as { patch: { to(s: Part, x: number): void } }).patch.to(a, 20);
  if (t === 304) h.spring?.fade({ over: 100 });
  if (t === 400) h.drift?.fade({ over: 100 });
  if (t === 560) h.late = cue(m, { kind: 'wave', data: { w: 0.3 } }).h;
  if (t === 608) (h.late as { weight: number }).weight = 0.8;
};

function play(scene: Scene, frames: number[], o: MixOptions) {
  const m = mix<Part, Pose>(K, o);
  const h: Record<string, Handle<Part>> = {};
  const poses = new Map<number, Pose[]>();
  for (const t of frames) {
    m.sync(t);
    scene(m, t, h);
    poses.set(t, probes(m));
  }
  return { m, h, poses };
}

const gone = (m: Mix<Part, Pose>) => (m as unknown as { gone: unknown[] }).gone.length;

describe('voices paged out with a descriptor', () => {
  it('leave memory once they have left, and come back exactly on a seek', async () => {
    const frames = every(0, 1200, 16);
    for (const t of [32, 208, 320, 464, 640]) {
      const store = memoryStore();
      const run = play(roster, frames, opts(store));
      expect(gone(run.m)).toBe(0);
      expect([...store.held.values()].filter((p) => p.stream === 'voice')).toHaveLength(4);
      expect(run.h.wave?.state).toBe('done');
      await run.m.prepare(t);
      run.m.seek(t);
      expect(probes(run.m)).toEqual(run.poses.get(t));
      for (const f of frames.filter((f) => f > t)) {
        run.m.sync(1200 + (f - t));
        expect(probes(run.m)).toEqual(run.poses.get(f));
      }
    }
  });

  it.each([false, true])('preserves cue muting %s over the revival default', async (muted) => {
    const store = memoryStore();
    const options = opts(store);
    const m = mix<Part, Pose>(K, {
      ...options,
      history: { ...options.history, revive: (d) => ({ ...build(d), muted: !muted }) },
    });
    const as = { kind: 'wave', data: { w: 1 } };
    m.sync(0);
    m.cue({ ...build(as), as, muted });
    for (const t of every(16, 1200, 16)) {
      m.sync(t);
      if (t === 80) expect(m.probe(a).x === 0).toBe(muted);
    }
    expect(gone(m)).toBe(0);
    expect([...store.held.values()].some((page) => page.stream === 'voice')).toBe(true);
    await m.prepare(80);
    m.seek(80);
    expect(m.probe(a).x === 0).toBe(muted);
  });

  it('come back behind the handles the host holds', async () => {
    const run = play(roster, every(0, 1200, 16), opts());
    const late = run.h.late as Handle<Part>;
    expect(run.h.drift?.state).toBe('done');
    expect(await run.h.drift?.played).toBe(false);
    await run.m.prepare(464);
    run.m.seek(464);
    expect(run.h.drift?.state).toBe('fading');
    expect(late.state).toBe('pending');
    run.m.sync(1200 + 200);
    expect(late.state).toBe('live');
    expect(late.weight).toBe(0.8);
    expect(run.m.voices()).toContain(late);
  });

  it('stay in memory without a descriptor', () => {
    const m = mix<Part, Pose>(K, opts());
    for (const t of every(0, 1200, 16)) {
      m.sync(t);
      if (t === 0) m.cue({ patch: wave, loop: false });
    }
    expect(gone(m)).toBe(1);
  });

  it('throw HistoryMiss where the store does not give one back', async () => {
    const store = memoryStore();
    const run = play(roster, every(0, 1200, 16), opts(store));
    const load = store.load;
    store.load = async (t) => (await load(t)).filter((p: Paged) => p.stream !== 'voice');
    await run.m.prepare(208);
    expect(() => run.m.seek(208)).toThrow(HistoryMiss);
    expect(run.m.now).toBe(1200);
  });

  it('refuse a descriptor at cue without history.revive', () => {
    const m = mix<Part, Pose>(K, { ...opts(), history: { ms: 100, tape, store: memoryStore() } });
    expect(() => m.cue({ patch: wave, as: { kind: 'wave', data: {} } })).toThrow(/revive/);
  });

  it('page and come back across the mixes of a transport', async () => {
    const t = transport({
      history: { ms: 100, every: 50, tape, store: memoryStore(), revive: build },
    });
    const one = mix<Part, Pose>(K, { transport: t, name: 'one', keyOf: (p: Part) => p.id });
    const two = mix<Part, Pose>(K, { transport: t, name: 'two', keyOf: (p: Part) => p.id });
    const seen = new Map<number, Pose[]>();
    for (const at of every(0, 1000, 20)) {
      t.sync(at);
      if (at === 0) cue(one, { kind: 'wave', data: { w: 1 } });
      if (at === 100) cue(two, { kind: 'drift', data: {} }).h.fade({ over: 200 });
      seen.set(at, [...probes(one), ...probes(two)]);
    }
    await t.prepare(240);
    t.seek(240);
    expect([...probes(one), ...probes(two)]).toEqual(seen.get(240));
  });

  // Past MOST clocks a staggered voice keeps only its latest half, so it has to page out the count
  // let go, not the count it holds, or it comes back missing its latest clocks.
  it('come back exactly after more rate changes than a voice keeps clocks for', async () => {
    const frames = every(0, 6000, 16);
    const store = memoryStore();
    let h: Handle<Part> | undefined;
    const clocksOf = () => [
      ...((VoiceHandle.voiceOf(h as never) as Voice<Part, Pose>).stints ?? []),
    ];
    let held: Stint[] = [];
    const run = play(
      (m, t) => {
        if (t === 0) h = cue(m, { kind: 'staggered', data: {} }).h;
        else if (t < 4800) (h as { rate: number }).rate = (t / 16) % 2 === 0 ? 0.05 : 0.06;
        else if (t === 4800) h?.fade({ over: 50 });
        if (t === 4784) held = clocksOf();
      },
      frames,
      opts(store),
    );
    expect(stintCount(held)).toBeGreaterThan(MOST);
    expect([...store.held.values()].filter((p) => p.stream === 'voice')).toHaveLength(1);
    for (const t of [4784, 4000]) {
      await run.m.prepare(t);
      run.m.seek(t);
      if (t === 4784) expect(clocksOf()).toEqual(held);
      expect(probes(run.m)).toEqual(run.poses.get(t));
    }
  });

  // A motion subject met inside its stagger has no run until it is read once the stagger runs out,
  // so the mix is not inert until then; a voice paged out has to come back knowing which those are.
  for (const readFirst of [false, true])
    it(`come back knowing which subjects met inside their stagger are still unread${readFirst ? ', read after the moment sought' : ''}`, async () => {
      const m = mix<Part, Pose>(K, opts());
      let h: Handle<Part> | undefined;
      for (const t of every(0, 1200, 10)) {
        m.sync(t);
        if (t === 0) h = cue(m, { kind: 'staggered', data: {} }).h;
        if (t === 10) m.probe(a);
        if (readFirst && t === 350) m.probe(a);
        if (t === 400) h?.fade({ over: 0 });
      }
      expect(gone(m)).toBe(0);
      await m.prepare(300);
      m.seek(300);
      m.sync(1210);
      expect(m.inert).toBe(false);
      m.probe(a);
      m.sync(1310);
      m.probe(a);
      m.sync(1400);
      expect(m.inert).toBe(true);
    });
});

describe('a voice whose leaving a later frame decided', () => {
  // Its fade ends at 100, but no frame runs between 90 and 150, so 150 decided it had left.
  const scene: Scene = (m, t, h) => {
    if (t === 0) h.wave = cue(m, { kind: 'wave', data: { w: 1 } }).h;
    if (t === 90) h.wave?.fade({ over: 10 });
  };
  const frames = [...every(0, 90, 10), ...every(150, 1200, 10)];

  it('asks the store for it on a seek between its end and that frame', async () => {
    const store = memoryStore();
    const run = play(scene, frames, opts(store));
    expect(gone(run.m)).toBe(0);
    const load = store.load;
    store.load = async (t) => (await load(t)).filter((p: Paged) => p.stream !== 'voice');
    await run.m.prepare(125);
    expect(() => run.m.seek(125)).toThrow(HistoryMiss);
  });

  it('is paged with that frame, which a revived voice reads its reach from', () => {
    const store = memoryStore();
    play(scene, frames, opts(store));
    const paged = [...store.held.values()].find((p) => p.stream === 'voice');
    expect((paged?.data as { decidedAt?: number } | undefined)?.decidedAt).toBe(150);
  });
});

describe('Outs', () => {
  it('requires a voice at an earlier paused frame with the same mix timestamp', () => {
    const outs = new Outs();
    const handle = {};
    outs.add(1, 100, 10, true, handle);
    expect(outs.missing(100, { seq: 9, strict: false }, () => false)).toBe(1);
    expect(outs.missing(100, { seq: 10, strict: false }, () => false)).toBeUndefined();
    expect(outs.take(1)).toBe(handle);
  });
  it('registers a handle paged again and again once, and lets it go when taken back', () => {
    const registry = FinalizationRegistry.prototype;
    let held = 0;
    const register = vi.spyOn(registry, 'register').mockImplementation(() => {
      held++;
    });
    const unregister = vi.spyOn(registry, 'unregister').mockImplementation(() => {
      held = Math.max(0, held - 1);
      return true;
    });
    try {
      const outs = new Outs();
      const h = {};
      for (let i = 0; i < 5; i++) {
        outs.add(1, 100, 10, true, h);
        expect(outs.take(1)).toBe(h);
      }
      outs.add(1, 100, 10, true, h);
      expect(held).toBe(1);
    } finally {
      register.mockRestore();
      unregister.mockRestore();
    }
  });
});

it('accepts a history reviver whose voice uses a typed host', () => {
  type Subject = { id: string };
  type Pose = { x: number };
  type Host = { pressure: number };
  const spec: VoiceSpec<Subject, Pose, Host> = {
    patch: patch<Subject, Pose, void, Host>(100, () => ({ x: 10 }), { writes: ['x'] }),
    weight: (_subject, setting) => setting.host.pressure,
  };
  const history: HistoryOptions = { ms: 50, revive: () => spec };
  const m = mix<Subject, Pose, Host>(kit({ x: sum() }), { history, host: { pressure: 0.5 } });
  m.cue(spec);
  m.sync(0);
  expect(m.probe({ id: 'a' }).x).toBe(5);
  expect(history.revive?.({ kind: 'host', data: null })).toBe(spec);
});
