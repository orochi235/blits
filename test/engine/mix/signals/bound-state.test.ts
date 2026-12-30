import { createHistory } from '@weasel-js/history';
import { afterEach, expect, it, vi } from 'vitest';
import type { Mixer } from '../../../../src/engine/mix/mixer.js';
import {
  color,
  input,
  keys,
  kit,
  last,
  level,
  max,
  mix,
  mul,
  oklab,
  patch,
} from '../../../../src/index.js';

type Dot = { seed: number; x: number; y: number };
type Pose = { gain: number; dark: number };
const K = kit<Pose>({ gain: mul(), dark: max() });
const glowPatch = () => patch<Dot, Pose>(1000, () => ({ gain: 1.5 }), { writes: ['gain'] });
const flicker = () => patch<Dot, Pose>(180, (phase) => ({ gain: 1 + phase }), { writes: ['gain'] });

afterEach(() => vi.restoreAllMocks());

it.each([true, false])('rejects a negative within radius in all reads, lanes %s', (lanes) => {
  const m = mix<Dot, Pose>(K, { lanes });
  const dot = { seed: 0, x: 0, y: 0 };
  const area = { x: 0, y: 0, r: 2 };
  m.plot([dot], Float64Array.of(0, 0));
  m.cue({ patch: glowPatch(), weight: () => 1, within: area, loop: true });
  m.sync(0);
  expect(m.probe(dot).gain).toBe(1.5);
  area.r = -2;
  m.sync(16);
  expect(m.probe(dot).gain).toBe(1);
  expect(m.project(16).probe(dot).gain).toBe(1);
});

it.each([true, false])('reuses the finder across a level refill, role %s', (role) => {
  const m = mix<Dot, Pose>(K, { lanes: true });
  const dot = { seed: 0, x: 0, y: 0 };
  const dim = level<Dot>(0);
  m.plot([dot], Float64Array.of(0, 0));
  let asks = 0;
  const h = m.cue({
    patch: glowPatch(),
    weight: () => 1,
    loop: true,
    ...(role ? { role: 'pair' } : {}),
    within: {
      find(out) {
        out[0] = 0;
        return ++asks === 1 ? 1 : 0;
      },
    },
  });
  m.cue({
    patch: flicker(),
    weight: dim,
    loop: true,
    ...(role ? { role: 'pair' } : {}),
  });
  m.sync(0);
  m.probe(dot);
  expect((m as Mixer<Dot, Pose>).lanes?.lanes.some((lane) => lane.voice.id === h.id)).toBe(true);
  dim.set(0.5);
  m.probe(dot);
  expect(asks).toBe(1);
  expect(h.weightOf(dot)).toBe(1);
});

it('does not replace a bounded fill’s remaining indices during a nested probe', () => {
  const m = mix<Dot, Pose>(K, { lanes: true });
  const a = { seed: 0, x: 0, y: 0 };
  const b = { seed: 1, x: 1, y: 0 };
  const other = { seed: 2, x: 9, y: 0 };
  m.plot([a, b, other], Float64Array.of(0, 0, 1, 0, 9, 0));
  let nested = false;
  let nestedCalls = 0;
  m.cue({
    name: 'outer',
    patch: patch<Dot, Pose>(
      100,
      (phase, s) => {
        if (nested && s === a) {
          nestedCalls++;
          m.probe(other);
        }
        return { gain: 1 + phase };
      },
      { writes: ['gain'] },
    ),
    weight: m.around({ x: 0, y: 0, r: 2 }, { ease: { steps: 1, jump: 'start' } }),
    loop: true,
  });
  m.cue({
    patch: patch<Dot, Pose>(0, () => ({ dark: 0.5 }), { writes: ['dark'] }),
    weight: (s) => (s === other ? 1 : 0),
    within: {
      find(out) {
        out[0] = 0;
        out[1] = 2;
        return 2;
      },
    },
  });
  m.sync(0);
  for (const s of [a, b, other]) m.probe(s);
  nested = true;
  m.sync(32);
  expect(m.probe(b).gain).toBeCloseTo(1.32);
  expect(nestedCalls).toBeGreaterThan(0);
  expect(
    (m as Mixer<Dot, Pose>).lanes?.lanes.some((lane) => lane.voice.spec.name === 'outer'),
  ).toBe(true);
});

it('does not stamp an index merely because it fits the finder buffer', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const m = mix<Dot, Pose>(K, { lanes: false });
  const a = { seed: 0, x: 0, y: 0 };
  for (let i = 0; i < 64; i++) m.place(i === 0 ? a : { seed: i, x: 0, y: 0 });
  let index = 0;
  m.cue({
    patch: glowPatch(),
    weight: () => 1,
    within: {
      find(out) {
        out[0] = index;
        return 1;
      },
    },
  });
  m.sync(0);
  expect(m.probe(a).gain).toBe(1.5);
  m.place({ seed: 64, x: 0, y: 0 });
  index = 65;
  m.sync(16);
  m.probe(a);
  const later = { seed: 65, x: 0, y: 0 };
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('found index 65'));
  index = 0;
  expect(m.place(later)).toBe(65);
  expect(m.probe(later).gain).toBe(1);
  index = 65;
  m.sync(32);
  expect(m.probe(later).gain).toBe(1.5);
  warn.mockRestore();
});

it('keeps a projected finder answer out of the live frame cache', () => {
  const m = mix<Dot, Pose>(K, { lanes: false });
  const a = { seed: 0, x: 0, y: 0 };
  const b = { seed: 1, x: 1, y: 0 };
  m.plot([a, b], Float64Array.of(0, 0, 1, 0));
  let index = 0;
  m.cue({
    patch: glowPatch(),
    weight: () => 1,
    within: {
      find(out) {
        out[0] = index;
        return 1;
      },
    },
  });
  m.sync(0);
  expect(m.project(0).probe(a).gain).toBe(1.5);
  index = 1;
  expect(m.probe(a).gain).toBe(1);
  expect(m.probe(b).gain).toBe(1.5);
});

it('warns about invalid indices and clipping independently, at the current pass', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const m = mix<Dot, Pose>(K, { lanes: false });
  const a = { seed: 0, x: 0, y: 0 };
  const b = { seed: 1, x: 2.1, y: 0 };
  m.plot([a, b], Float64Array.of(0, 0, 2.1, 0), { cell: 1 });
  m.cue({
    patch: patch<Dot, Pose>(70, () => ({ gain: 1.5 }), { writes: ['gain'] }),
    weight: (s, setting) => (s === a || setting.pass >= 1 ? 1 : 0),
    loop: true,
    within: {
      find(out) {
        out[0] = 0;
        out[1] = 10;
        return 2;
      },
    },
  });
  for (let f = 0; f < 8; f++) {
    m.sync(f * 10);
    m.probe(a);
  }
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('found index 10'));
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('within finder did not find'));
  warn.mockRestore();
});

it('checks only reached subjects and shares keep state within each sampled read', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const m = mix<Dot, Pose>(K, { lanes: false });
  const a = { seed: 0, x: 0, y: 0 };
  const b = { seed: 1, x: 2.1, y: 0 };
  const label = { seed: 2, x: 2.2, y: 0 };
  m.plot([a, b, label], Float64Array.of(0, 0, 2.1, 0, 2.2, 0), { cell: 1 });
  const owner = {};
  const touched = new Set<Dot>();
  m.cue({
    patch: glowPatch(),
    target: (s) => s !== label,
    weight: (s, setting) => {
      touched.add(s);
      setting.keep(owner, () => ({ v: 1 })).v = s === a ? 1 : 0;
      return setting.keep(owner, () => ({ v: 1 })).v;
    },
    loop: true,
    within: { x: 0, y: 0, r: 2 },
  });
  for (let f = 0; f < 8; f++) {
    m.sync(f * 10);
    m.probe(a);
  }
  expect(touched.has(b)).toBe(true);
  expect(touched.has(label)).toBe(false);
  expect(warn).not.toHaveBeenCalled();
  warn.mockRestore();
});

it('drops tracked records of bounded voices that always use the general fold', () => {
  type Text = { text: string };
  const m = mix<Dot, Text>(
    kit({
      text: {
        rest: '',
        merge: (a, b) => a + b,
        scale: (text, w) => (w > 0 ? text : ''),
        lerp: (a, b, u) => (u < 1 ? a : b),
      },
    }),
    { lanes: true },
  );
  const dot = { seed: 0, x: 0, y: 0 };
  m.plot([dot], Float64Array.of(0, 0));
  m.cue({
    patch: patch<Dot, Text>(0, () => ({ text: 'x' }), { writes: ['text'] }),
    weight: () => 1,
    within: { x: 0, y: 0, r: 2 },
  });
  m.sync(0);
  expect(m.probe(dot).text).toBe('x');
  const bound = (m as Mixer<Dot, Text>).cued[0]?.bound;
  expect(bound?.reads?.size).toBe(1);
  m.drop(dot);
  expect(bound?.reads?.size).toBe(0);
});

it('shares a projected finder result across probes without filling the live cache', () => {
  const m = mix<Dot, Pose>(K, { lanes: false });
  const dot = { seed: 0, x: 0, y: 0 };
  m.place(dot);
  let calls = 0;
  m.cue({
    patch: glowPatch(),
    weight: () => 1,
    within: {
      find(out) {
        out[0] = 0;
        return ++calls === 1 ? 1 : 0;
      },
    },
  });
  m.sync(0);
  const projected = m.project(0);
  expect(projected.probe(dot).gain).toBe(1.5);
  expect(projected.probe(dot).gain).toBe(1.5);
  expect(calls).toBe(1);
  expect(m.probe(dot).gain).toBe(1);
  expect(calls).toBe(2);
});

it('projects current ball membership as it stood on the live frame', () => {
  const m = mix<Dot, Pose>(K, { lanes: false });
  const a = { seed: 0, x: 0, y: 0 };
  const b = { seed: 1, x: 10, y: 0 };
  const ball = { x: 0, r: 2 };
  m.plot([a, b], Float64Array.of(0, 0, 10, 0));
  m.cue({ patch: glowPatch(), weight: m.around(ball), loop: true });
  m.sync(0);
  expect(m.probe(a).gain).toBe(1.5);
  ball.x = 10;
  expect(m.probe(b).gain).toBe(1);
  expect(m.project(0).probe(b).gain).toBe(1);
  expect(m.project(16).probe(b).gain).toBe(1.5);
});

it('uses geometry for an implicitly bounded around ball with a find method', () => {
  const m = mix<Dot, Pose>(K);
  const dot = { seed: 0, x: 0, y: 0 };
  const find = vi.fn(() => 0);
  m.plot([dot], Float64Array.of(0, 0));
  const ball = { x: 0, r: 2, find };
  m.cue({ patch: glowPatch(), weight: m.around(ball) });
  m.sync(0);
  expect(m.probe(dot).gain).toBe(1.5);
  expect(find).not.toHaveBeenCalled();
});

it('clears old bounded lane weights after a fill throws', () => {
  const m = mix<Dot, Pose>(K, { lanes: true });
  const dots = Array.from({ length: 8 }, (_, seed) => ({ seed, x: seed < 4 ? 0 : 10, y: 0 }));
  const left = dots[0] as Dot;
  const right = dots[4] as Dot;
  const area = { x: 5, r: 6 };
  let fail = false;
  m.plot(dots, Float64Array.from(dots.flatMap(({ x, y }) => [x, y])));
  const h = m.cue({
    patch: keys<Dot, Pose>(1000, [{ at: 0, delta: { gain: 1.5 } }]),
    weight: (s) => {
      if (fail && s === right) {
        fail = false;
        throw new Error('weight failed');
      }
      return Math.abs(s.x - area.x) < area.r ? 1 : 0;
    },
    within: area,
  });
  for (const t of [0, 16]) {
    m.sync(t);
    for (const dot of dots) m.probe(dot);
  }
  expect((m as Mixer<Dot, Pose>).lanes?.lanes.some((lane) => lane.voice.id === h.id)).toBe(true);
  area.x = 0;
  area.r = 2;
  m.sync(32);
  expect(m.probe(left).gain).toBe(1.5);
  expect(h.weightOf(left)).toBe(1);
  area.x = 10;
  fail = true;
  m.sync(48);
  expect(() => m.probe(right)).toThrow('weight failed');
  expect(m.probe(right).gain).toBe(1.5);
  expect(m.probe(left).gain).toBe(1);
  expect(h.weightOf(left)).toBe(0);
});

it.each([true, false])(
  'shares an in-progress finder with role and time projections, lanes %s',
  (lanes) => {
    const m = mix<Dot, Pose>(K, { lanes });
    const dot = { seed: 0, x: 0, y: 0 };
    const index = m.place(dot);
    let calls = 0;
    let current: ReturnType<typeof m.project> | undefined;
    let later: ReturnType<typeof m.project> | undefined;
    m.cue({
      patch: glowPatch(),
      weight: () => 1,
      role: 'glow',
      within: {
        find(out) {
          if (++calls === 1) {
            expect(m.probe(dot, undefined, { role: 'glow' }).gain).toBe(1);
            current = m.project(m.now);
            expect(current.probe(dot).gain).toBe(1);
            later = m.project(10);
            expect(later.probe(dot).gain).toBe(1);
          }
          out[0] = index;
          return 1;
        },
      },
    });
    m.sync(0);
    expect(m.probe(dot).gain).toBe(1.5);
    expect(current?.probe(dot).gain).toBe(1.5);
    expect(calls).toBe(1);
    expect(later?.probe(dot).gain).toBe(1.5);
    expect(calls).toBe(2);
  },
);

it.each([true, false])(
  'leaves a provisional finder read available for the real step, lanes %s',
  (lanes) => {
    const m = mix<Dot, Pose>(K, { lanes });
    const a = { seed: 0, x: 0, y: 0 };
    const b = { seed: 1, x: 1, y: 0 };
    const first = m.place(a);
    const second = m.place(b);
    let nested = false;
    m.cue({
      patch: patch<Dot, Pose, { steps: number }>(
        1000,
        (_phase, _subject, setting) => ({ gain: 1 + setting.state.steps }),
        {
          writes: ['gain'],
          state: () => ({ steps: 0 }),
          step: (state, _dt, _subject, setting) => {
            state.steps += setting.weight;
          },
        },
      ),
      weight: () => 1,
      within: {
        find(out) {
          if (nested) m.probe(b);
          out[0] = first;
          out[1] = second;
          return 2;
        },
      },
    });
    m.sync(0);
    m.probe(a);
    const initial = m.probe(b).gain;
    m.sync(16);
    nested = true;
    m.probe(a);
    expect(m.probe(b).gain).toBe(initial + 1);
  },
);

it.each([true, false])('clears a deferred band on leaving the bound, lanes %s', (lanes) => {
  type Pose = { mark?: number[] };
  const mark = oklab(0x40e020);
  const m = mix<Dot, Pose>(kit<Pose>({ mark: color(last()) }), {
    lanes,
    band: { on: 0.8, off: 0.2 },
  });
  const a = { seed: 0, x: 0, y: 0 };
  const b = { seed: 1, x: 1, y: 0 };
  const area = { x: 0, r: 2 };
  const bWeight = level<Dot>(1);
  m.plot([a, b], Float64Array.of(0, 0, 1, 0));
  m.cue({
    patch: keys<Dot, Pose>(1000, [{ at: 0, delta: { mark } }]),
    weight: input((subject, setting) => (subject === a ? 1 : bWeight(subject, setting)), [bWeight]),
    within: area,
  });
  for (const t of [0, 16, 32, 48]) {
    m.sync(t);
    m.probe(a);
    expect(m.probe(b).mark).toEqual(mark);
  }
  if (lanes) expect((m as Mixer<Dot, Pose>).lanes?.lanes.length).toBe(1);
  bWeight.set(0);
  m.sync(64);
  m.probe(a);
  area.r = 0.5;
  m.sync(80);
  expect(m.probe(b).mark).toBeUndefined();
  area.r = 2;
  bWeight.set(0.5);
  m.sync(96);
  expect(m.probe(b).mark).toBeUndefined();
});

it.each([true, false])(
  'keeps an answer it had this frame while a projection runs the finder, lanes %s',
  (lanes) => {
    const m = mix<Dot, Pose>(K, { lanes, history: { ms: 1000, tape: createHistory } });
    const dot = { seed: 0, x: 0, y: 0 };
    const index = m.place(dot);
    let inside: number | undefined;
    let nested = false;
    m.cue({
      patch: glowPatch(),
      weight: () => 1,
      within: {
        find(out) {
          if (nested) inside = m.probe(dot).gain;
          out[0] = index;
          return 1;
        },
      },
    });
    m.sync(0);
    m.sync(10);
    const plain = m.probe(dot).gain;
    nested = true;
    m.project(5).probe(dot);
    expect(inside).toBe(plain);
    m.close();
  },
);
