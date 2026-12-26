import { afterEach, expect, it, vi } from 'vitest';
import { shaderPatch } from '../../../src/gpu/shader-patch.js';
import { kit, type Mix, mix, type Patch, patch, type Setting, sum } from '../../../src/index.js';
import { checkPatch } from '../../../src/testing.js';

type Dot = { id: number; x: number; y: number };
type Pose = { x: number };
const K = kit<Pose>({ x: sum() });
const dot = (id: number, x: number): Dot => ({ id, x, y: 0 });

afterEach(() => vi.restoreAllMocks());

/** Keeps one owner from inside its own initializer. */
const recursive = (s: Pick<Setting, 'keep'>) => {
  const owner = {};
  const ask = (): number => s.keep(owner, ask);
  return ask();
};

it('steps a checked patch in the pass its elapsed time has reached', () => {
  const seen: [number, number][] = [];
  const p = patch<Dot, Pose, { n: number }>(100, (_p, _s, st) => ({ x: st.state.n }), {
    writes: ['x'],
    state: () => ({ n: 0 }),
    step: (s, _dt, _subject, st) => {
      s.n++;
      seen.push([st.elapsed, st.pass]);
    },
  });
  expect(checkPatch(p, { subject: dot(0, 0), stepMs: 50, steps: 5 })).toEqual([]);
  expect(seen.slice(0, 5)).toEqual([
    [50, 0],
    [100, 1],
    [150, 1],
    [200, 2],
    [250, 2],
  ]);
});

it('refuses a recursive keep where a bound checks its signal', () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const m: Mix<Dot, Pose> = mix<Dot, Pose>(K);
  const near = dot(0, 0);
  const far = dot(1, 2.01);
  m.plot([near, far], Float64Array.of(0, 0, 2.01, 0));
  let met = 0;
  m.cue({
    patch: patch<Dot, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] }),
    loop: true,
    weight: (s, setting) => {
      if (s !== far) return 1;
      met++;
      return recursive(setting);
    },
    within: { x: 0, y: 0, r: 2 },
  });
  expect(() => {
    for (let i = 0; i < 40; i++) {
      m.sync(i * 16);
      m.probe(near);
      m.probe(far);
    }
  }).toThrow(/recursively/);
  expect(met).toBe(1);
});

it('refuses a recursive keep in a velocity read', () => {
  const m = mix<Dot, Pose>(K);
  const a = dot(0, 0);
  const h = m.cue({
    patch: patch<Dot, Pose>(1000, (phase) => ({ x: phase }), {
      writes: ['x'],
      velocity: (_p, _s, setting) => ({ x: recursive(setting) }),
    }),
    subjects: [a],
    tags: ['k'],
  });
  m.sync(0);
  m.probe(a);
  expect(h.state).toBe('live');
  expect(() => m.velocity(a, { tag: 'k', channel: 'x' })).toThrow(/recursively/);
});

it('gives a velocity read the stagger the frame had', () => {
  const m = mix<Dot, Pose>(K);
  const a = dot(0, 0);
  const b = dot(1, 0);
  const lags: number[] = [];
  const made = shaderPatch<Dot, Pose>(1000, {
    wgsl: 'out.x = lag;',
    at: (_phase, _s, _setting, _params, lag) => {
      lags.push(lag);
      return { x: lag };
    },
    writes: ['x'],
  });
  m.cue({
    patch: { ...made, velocity: () => ({ x: 1 }) },
    subjects: [a, b],
    stagger: (s) => s.id * 40,
    tags: ['k'],
  });
  m.sync(0);
  m.probe(b);
  m.sync(100);
  expect(m.probe(b).x).toBe(40);
  lags.length = 0;
  m.velocity(b, { tag: 'k', channel: 'x' });
  expect(lags).toEqual([40]);
});

it('keeps an object two keep owners share one object in a read of the velocity', () => {
  const m: Mix<Dot, Pose> = mix<Dot, Pose>(K);
  const s = dot(0, 0);
  const own = {};
  const helper = {};
  const kept = (st: Pick<Setting, 'keep'>) => {
    const state = st.keep(own, () => ({ v: 1, log: undefined as unknown }));
    return { state, link: st.keep(helper, () => ({ state })) };
  };
  const p: Patch<Dot, Pose> = {
    ...patch<Dot, Pose>(1000, (_p, _s, st) => ({ x: kept(st).state.v }), { writes: ['x'] }),
    velocity: (_p, _s, st) => {
      const { state, link } = kept(st);
      link.state.v += 4;
      return { x: state.v };
    },
  };
  const h = m.cue({ patch: p });
  m.sync(0);
  expect(m.probe(s).x).toBe(1);
  expect(h.read(s, undefined)?.velocity).toBe(5);
  // The live entries are left alone, so each read starts from them.
  expect(h.read(s, undefined)?.velocity).toBe(5);
  m.sync(16);
  expect(m.probe(s).x).toBe(1);
});

it('reads a velocity beside a keep entry that cannot be copied', () => {
  const m: Mix<Dot, Pose> = mix<Dot, Pose>(K);
  const s = dot(0, 0);
  const own = {};
  const p: Patch<Dot, Pose> = {
    ...patch<Dot, Pose>(1000, (_p, _s, st) => ({ x: st.keep(own, () => ({ v: 3 })).v }), {
      writes: ['x'],
    }),
    velocity: (_p, _s, st) => ({ x: st.keep(own, () => ({ v: 0 })).v }),
  };
  const h = m.cue({
    patch: p,
    weight: (_s, st) => st.keep(p, () => () => 1)(),
  });
  m.sync(0);
  m.probe(s);
  expect(h.read(s, undefined)?.velocity).toBe(3);
});
