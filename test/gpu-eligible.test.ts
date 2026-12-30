import { describe, expect, it } from 'vitest';
import type { Mixer } from '../src/engine/mix/mixer.js';
import type { Voice } from '../src/engine/voice/voice.js';
import { Answers } from '../src/gpu/answers.js';
import { codesOf, eligibility, within } from '../src/gpu/eligible.js';
import { mixerOf } from '../src/gpu/engine.js';
import { shaderPatch } from '../src/gpu/shader-patch.js';
import { Timings } from '../src/gpu/timings.js';
import { perSubject } from '../src/gpu/weight.js';
import { codeFor } from '../src/gpu/wgsl/channels.js';
import {
  add,
  angle,
  color,
  ink,
  input,
  type Kit,
  keys,
  kit,
  min,
  mix,
  overlay,
  patch,
  quat,
  screen,
  sum,
  tween,
  vec,
} from '../src/index.js';
import { asColor } from '../src/values/color/blend-modes.js';
import { type C, cells, elig, K, type P, wave } from './gpu-fixtures.js';

describe('gpu eligibility', () => {
  it('folds a voice weighted by an input that reads no subject, reading it per subject', () => {
    const m = mix<C, P>(K);
    m.cue({ patch: wave, subjects: cells, weight: input(() => 0.5) });
    m.sync(0);
    const e = elig(m);
    expect(e.channels.has('y')).toBe(true);
    expect(e.reasons).toEqual([]);
    expect(perSubject(e.voices[0] as Voice<C, P>)).toBe(true);
  });

  it('leaves a voice at weight 0 out, until its weight is raised', () => {
    const m = mix<C, P>(K);
    m.cue({ patch: wave, subjects: cells, loop: true });
    const h = m.cue({ patch: patch<C, P>(0, () => ({ y: 1 }), { writes: ['y'] }), weight: 0 });
    m.sync(0);
    const e = elig(m);
    expect(e.channels.has('y')).toBe(true);
    expect(e.voices.length).toBe(1);
    expect(e.reasons).toEqual([]);
    h.weight = 0.5;
    const raised = elig(m);
    expect(raised.channels.has('y')).toBe(false);
    expect(raised.reasons[0]?.why).toMatch(/no gpu runner/);
  });

  it('still sorts a role member at weight 0, which places its role', () => {
    const m = mix<C, P>(K);
    m.cue({ patch: patch<C, P>(0, () => ({ y: 1 }), { writes: ['y'] }), weight: 0, role: 'r' });
    m.sync(0);
    expect(elig(m).channels.has('y')).toBe(false);
  });

  it('folds a voice that misses a registered subject on the GPU', () => {
    const m = mix<C, P>(K);
    m.cue({ patch: wave, subjects: [cells[0] as C] });
    m.sync(0);
    const e = elig(m);
    expect(e.channels.has('y')).toBe(true);
    expect(e.reasons).toEqual([]);
  });

  it('never asks Answers about a voice with no stagger, target or named subjects', () => {
    const m = mix<C, P>(K);
    m.cue({ patch: wave, loop: true });
    m.sync(0);
    const mixer = mixerOf(m);
    const answers = new Answers<C>(mixer as unknown as Mixer<C, unknown>);
    answers.register(cells);
    let asked = 0;
    const of = answers.of.bind(answers);
    answers.of = (v) => {
      asked++;
      return of(v);
    };
    const e = eligibility(mixer, answers);
    expect(e.voices.length).toBe(1);
    const voices = e.voices as unknown as Voice<C, unknown>[];
    const slots = new Timings().place(mixer as unknown as Mixer<C, unknown>, voices, answers, 0);
    expect(slots).toEqual([undefined]);
    expect(asked).toBe(0);
  });

  it('keeps a voice on the CPU whose stagger answers NaN for a subject', () => {
    const m = mix<C, P>(K);
    m.cue({ patch: wave, subjects: cells, stagger: (c: C) => (c.x === 1 ? Number.NaN : 0) });
    m.sync(0);
    const e = elig(m);
    expect(e.channels.has('y')).toBe(false);
    expect(e.reasons.map((r) => r.why)).toEqual([
      'its stagger gives a subject a delay that is not a finite number',
    ]);
  });

  it('folds a staggered voice on the GPU', () => {
    const m = mix<C, P>(K);
    m.cue({ patch: wave, subjects: cells, stagger: (c: C) => c.x * 100, loop: 2 });
    m.cue({ patch: wave, stagger: (c: C) => c.x * 100, loop: true });
    m.sync(0);
    const e = elig(m);
    expect(e.reasons).toEqual([]);
    expect(e.voices.length).toBe(2);
  });

  it('folds a staggered motion voice on the GPU, named or asked as met', () => {
    const m = mix<C, P>(K);
    const motion = () => tween<C, P>('y', { from: 0, to: 1, ms: 500 });
    m.cue({ patch: motion(), subjects: cells, stagger: (c: C) => c.x * 100 });
    m.cue({ patch: motion(), stagger: (c: C) => c.x * 100 });
    m.sync(0);
    const e = elig(m);
    expect(e.reasons).toEqual([]);
    expect(e.voices.length).toBe(2);
  });

  it("keeps a staggered motion voice on the CPU for a staggered voice's reasons", () => {
    const m = mix<C, P>(K);
    const motion = () => tween<C, P>('y', { from: 0, to: 1, ms: 500 });
    const h = m.cue({
      patch: motion(),
      subjects: cells,
      stagger: () => 10,
      fade: { in: 400, out: 300 },
    });
    m.cue({ patch: motion(), stagger: (c: C) => c.x * 100 - 50 });
    m.cue({
      patch: motion(),
      subjects: cells,
      stagger: () => 10,
      fade: { in: 400, ease: (u) => u },
    });
    m.sync(0);
    m.sync(100);
    h.fade();
    m.sync(200);
    h.rise();
    m.sync(250);
    expect(elig(m).reasons.map((r) => r.why)).toEqual([
      'its fade in stalled where a fade out turned back, and its subjects start at different times',
      'its stagger is asked as subjects are met and gives some a negative delay, so where it ends running back depends on which were read',
      'its easing is a function, which the GPU cannot run',
    ]);
  });

  it('keeps an unnamed staggered voice with an end on the CPU', () => {
    const m = mix<C, P>(K);
    m.cue({ patch: wave, stagger: (c: C) => c.x * 100, loop: 2 });
    m.cue({ patch: wave, target: () => true, stagger: (c: C) => c.x * 100 });
    m.sync(0);
    const why =
      'its stagger is asked as subjects are met, so when it ends depends on which were read';
    expect(elig(m).reasons.map((r) => r.why)).toEqual([why, why]);
  });

  it('keeps an unnamed staggered voice with an end on the CPU without asking a subject', () => {
    const m = mix<C, P>(K);
    let calls = 0;
    const counted = (c: C) => {
      calls++;
      return c.x * 100;
    };
    m.cue({ patch: wave, stagger: counted, loop: 2 });
    const reaches = (c: C) => counted(c) > 0;
    m.cue({ patch: wave, target: reaches, stagger: counted });
    m.sync(0);
    const mixer = mixerOf(m);
    const answers = new Answers<C>(mixer as unknown as Mixer<C, unknown>);
    answers.register(Array.from({ length: 1000 }, (_, x) => ({ x })));
    let asked = 0;
    const of = answers.of.bind(answers);
    answers.of = (v) => {
      asked++;
      return of(v);
    };
    expect(eligibility(mixer, answers).reasons.length).toBe(2);
    expect([calls, asked]).toEqual([0, 0]);
  });

  it('keeps an unnamed staggered loop with a negative delay on the CPU, cued forward', () => {
    const m = mix<C, P>(K);
    const h = m.cue({ patch: wave, stagger: (c: C) => c.x * 100 - 50, loop: true });
    m.cue({ patch: wave, stagger: (c: C) => c.x * 100 - 50, loop: true, rate: -1 });
    m.sync(0);
    const why =
      'its stagger is asked as subjects are met and gives some a negative delay, so where it ends running back depends on which were read';
    expect(elig(m).reasons.map((r) => r.why)).toEqual([why]);
    m.sync(100);
    h.rate = -1;
    m.sync(150);
    expect(elig(m).reasons.map((r) => r.why)).toEqual([why]);
  });

  it('keeps a staggered voice fading in on a function on the CPU', () => {
    const m = mix<C, P>(K);
    const stagger = (c: C) => c.x * 100;
    m.cue({ patch: wave, subjects: cells, stagger, fade: { in: 400, ease: (u) => u * u } });
    m.cue({ patch: wave, subjects: cells, stagger, fade: { in: 400, ease: 'ease-in-out' } });
    m.cue({ patch: wave, subjects: cells, fade: { in: 400, ease: (u) => u * u } });
    m.sync(0);
    expect(elig(m).reasons.map((r) => r.why)).toEqual([
      'its easing is a function, which the GPU cannot run',
    ]);
  });

  it('keeps a staggered voice on the CPU once its fade out is turned back', () => {
    const m = mix<C, P>(K);
    const h = m.cue({
      patch: wave,
      subjects: cells,
      stagger: (c: C) => c.x * 100,
      loop: true,
      fade: { in: 400, out: 300 },
    });
    m.sync(0);
    m.sync(100);
    h.fade();
    m.sync(200);
    expect(elig(m).reasons).toEqual([]);
    h.rise();
    m.sync(250);
    expect(elig(m).reasons.map((r) => r.why)).toEqual([
      'its fade in stalled where a fade out turned back, and its subjects start at different times',
    ]);
  });

  it('keeps a channel whose rule has no WGSL on the CPU', () => {
    const m = mix<C, { r: number[] }>(kit({ r: quat() }));
    m.sync(0);
    expect(elig(m).channels.size).toBe(0);
  });

  it('keeps a voice on the CPU, with a reason, where its buffer would pass the device limit', () => {
    const m = mix<C, P>(K);
    m.cue({ patch: wave, subjects: cells, loop: true });
    m.sync(0);
    const e = elig(m);
    within(e, () => ({ values: 4, persub: 0 }), 16);
    expect(e.voices.length).toBe(1);
    within(e, () => ({ values: 4, persub: 8 }), 16);
    expect(e.voices).toEqual([]);
    expect(e.channels.has('y')).toBe(false);
    expect(e.reasons[0]?.why).toMatch(/per-subject buffer past the largest the device binds/);
  });

  it('folds a channel no playing voice writes on the GPU, at its rest', () => {
    const m = mix<C, P>(K);
    m.sync(0);
    expect(elig(m).channels.has('y')).toBe(true);
  });

  it('keeps an angle three members of one role write on the CPU, where they meet at their mean', () => {
    const turns = (n: number) => {
      const m = mix<C, { h: number }>(kit({ h: angle() }));
      const at = (h: number) =>
        keys<C, { h: number }>(1000, [
          { at: 0, delta: { h } },
          { at: 1, delta: { h } },
        ]);
      for (let i = 0; i < n; i++) m.cue({ patch: at(100 * i), role: 'r', subjects: cells });
      m.sync(0);
      return elig(m);
    };
    expect(turns(2).channels.has('h')).toBe(true);
    const three = turns(3);
    expect(three.channels.has('h')).toBe(false);
    expect(three.reasons[0]?.why).toMatch(/mean direction/);
    expect(three.reasons[0]?.channels).toEqual(['h']);
  });

  it('keeps two role members on the CPU where f32 rounding turns them the other way round', () => {
    type H = { h: number | number[] };
    const held = (v: number | number[]) =>
      keys<C, H>(1000, [
        { at: 0, delta: { h: v } },
        { at: 1, delta: { h: v } },
      ]);
    const folds = (h: unknown, a: number | number[], b: number | number[], role = 'r') => {
      const m = mix<C, H>({ h } as Kit<H>);
      m.cue({ patch: held(a), role: 'r', subjects: cells });
      m.cue({ patch: held(b), role, subjects: cells });
      m.sync(0);
      const e = elig(m);
      expect(elig(m).reasons).toEqual(e.reasons);
      return e.channels.has('h') ? 'gpu' : e.reasons.map((r) => r.why).join();
    };
    const turns = /blends h between angles facing each other/;
    // f32 has them exactly opposite, and turns the way round of the pair a hair past it.
    expect(folds(angle(), 10, 189.999999)).toMatch(turns);
    expect(folds(angle(), 189.999999, 10)).toMatch(turns);
    expect(folds(angle(), 10, 189.999999, 'other')).toBe('gpu');
    expect(folds(vec([angle(), angle()]), [0, 10], [0, 189.999999])).toMatch(turns);
    for (const [a, b] of [
      [270, 90],
      [90, 270],
      [0, 180],
      [10, 189.99],
      [350, 20],
    ] as const)
      expect(folds(angle(), a, b), `${a}, ${b}`).toBe('gpu');
    const weighted = (a: number, b: number) => {
      const m = mix<C, H>({ h: angle() } as unknown as Kit<H>);
      const first = m.cue({ patch: held(0), role: 'r', subjects: cells, weight: a });
      m.cue({ patch: held(180), role: 'r', subjects: cells, weight: b });
      m.sync(0);
      return { m, first, on: () => (elig(m).channels.has('h') ? 'gpu' : elig(m).reasons[0]?.why) };
    };
    // Unequal on the CPU and tied in f32, and tied on the CPU to its 1e-9 and unequal in f32.
    expect(weighted(0.5, 0.50000001).on()).toMatch(turns);
    const edge = 0.5 + 2 ** -25;
    expect(weighted(edge - 1e-11, edge + 1e-11).on()).toMatch(turns);
    expect(weighted(0.5, 0.5).on()).toBe('gpu');
    expect(weighted(0.5, 0.500001).on()).toBe('gpu');
    // The weights are asked again as they change.
    const moved = weighted(0.25, 0.5);
    expect(moved.on()).toBe('gpu');
    moved.first.weight = 0.50000001;
    expect(moved.on()).toMatch(turns);
    const across = mix<C, H>({ h: angle() } as unknown as Kit<H>);
    const lead = across.cue({ patch: held(170), role: 'r', subjects: cells });
    across.cue({ patch: held(-170), role: 'r', subjects: cells, weight: 0.9999999 });
    across.sync(0);
    expect(elig(across).reasons[0]?.why).toMatch(turns);
    lead.weight = 0.5;
    expect(elig(across).channels.has('h')).toBe(true);

    const staggered = mix<C, H>({ h: angle() } as unknown as Kit<H>);
    staggered.cue({
      patch: held(180),
      role: 'r',
      subjects: cells,
      loop: true,
      stagger: () => 260,
      fade: { in: 1000 },
    });
    staggered.cue({
      patch: held(0),
      role: 'r',
      subjects: cells,
      loop: true,
      stagger: () => 10,
      fade: { in: 2000 },
    });
    staggered.sync(0);
    staggered.sync(510.000005);
    expect(elig(staggered).reasons[0]?.why).toMatch(turns);
    staggered.sync(3000);
    expect(elig(staggered).channels.has('h')).toBe(true);

    const hues = /blends h between hues facing each other/;
    for (const h of [ink(screen()), ink(overlay())])
      for (const off of [1e-10, -1e-10]) {
        const [a, b] = [
          [0.65, 0.1, 0.1, 1],
          [0.65, -0.1, -0.1 + off, 1],
        ];
        expect(folds(h, a ?? [], b ?? [])).toMatch(hues);
        expect(folds(h, b ?? [], a ?? [])).toMatch(hues);
      }
    expect(folds(ink(screen()), [0.65, 0.1, 0.1, 1], [0.65, -0.1, -0.09, 1])).toBe('gpu');
    // A folded additive pose is a color once converted, its fourth number a mode's tag.
    const pose = [0.2, 0.4, 0.1, -3];
    const [L = 0, A = 0, B = 0] = asColor(pose);
    for (const off of [1e-10, -1e-10]) {
      const across = [L, -A, -B + off, 1];
      expect(folds(ink(add()), pose, across)).toMatch(hues);
      expect(folds(ink(add()), across, pose)).toMatch(hues);
    }
    expect(folds(ink(add()), pose, [L, A, -B, 1])).toBe('gpu');
    for (const rule of [ink(screen()), ink(overlay())]) {
      const gray = [0.65, 0.000099999999, 0, 1];
      const chromatic = [0.65, 0, 0.1, 1];
      expect(folds(rule, gray, chromatic)).toMatch(hues);
      expect(folds(rule, chromatic, gray)).toMatch(hues);
    }
    // Gray has no hue to face.
    expect(folds(ink(screen()), [0.65, 0.1, 0.1, 1], [0.65, 0, 0, 1])).toBe('gpu');
  });

  it('asks a role again once its members change', () => {
    const m = mix<C, { h: number }>(kit({ h: angle() }));
    const at = (h: number) =>
      keys<C, { h: number }>(1000, [
        { at: 0, delta: { h } },
        { at: 1, delta: { h } },
      ]);
    m.cue({ patch: at(10), role: 'r', subjects: cells, loop: true });
    m.sync(0);
    expect(elig(m).channels.has('h')).toBe(true);
    const second = m.cue({ patch: at(189.999999), role: 'r', subjects: cells, loop: true });
    m.sync(1);
    expect(elig(m).channels.has('h')).toBe(false);
    second.fade({ over: 0 });
    m.sync(2);
    expect(elig(m).channels.has('h')).toBe(true);
  });

  it('keeps a voice weighing axes apart on the CPU', () => {
    const m = mix<C, { p: number[] }>(kit({ p: vec(2, sum()) }));
    m.cue({
      patch: keys<C, { p: number[] }>(1000, [
        { at: 0, delta: { p: [0, 0] } },
        { at: 1, delta: { p: [1, 1] } },
      ]),
      subjects: cells,
      axes: { p: [1, 0] },
    });
    m.sync(0);
    const e = elig(m);
    expect(e.channels.has('p')).toBe(false);
    expect(e.reasons[0]?.why).toMatch(/axes apart/);
  });

  it('keeps a turn that rounds away in f32 from becoming a GPU divisor', () => {
    const m = mix<C, P>(kit<P>({ y: angle({ turn: 1e-50 }) }));
    m.cue({ patch: wave, subjects: cells, loop: true });
    m.sync(0);
    const e = elig(m);
    expect(e.channels.has('y')).toBe(false);
    expect(e.reasons[0]?.why).toMatch(/rounds to zero in f32/);
  });

  it('keeps a channel bounded past the largest f32 on the CPU, saying why', () => {
    const m = mix<C, P>(kit<P>({ y: sum({ bounds: [0, 1e39] }) }));
    m.cue({ patch: wave, subjects: cells, loop: true });
    m.sync(0);
    const e = elig(m);
    expect(e.channels.has('y')).toBe(false);
    expect(e.reasons[0]?.why).toBe(
      'it writes y, whose rule takes 1e+39, past the largest number an f32 holds',
    );
  });

  it("keeps a channel whose name is no WGSL identifier on the CPU, and out of the others' kernel", () => {
    type Q = { y: number; 'bg-tint': number };
    const m = mix<C, Q>(kit<Q>({ y: sum(), 'bg-tint': sum() }));
    m.cue({ patch: wave as never, subjects: cells, loop: true });
    m.cue({ patch: patch<C, Q>(1000, () => ({ 'bg-tint': 1 }), { writes: ['bg-tint'] }) });
    m.sync(0);
    const mixer = mixerOf(m);
    expect([...codesOf(mixer).keys()]).toEqual(['y']);
    const e = elig(m);
    expect(e.channels.has('y')).toBe(true);
    expect(e.channels.has('bg-tint')).toBe(false);
    expect(e.reasons[0]?.why).toBe('it writes bg-tint, whose name is not a WGSL identifier');
  });
});

it('keeps a fade to rest on the CPU until its subjects settle', () => {
  const m = mix<C, P>(K);
  m.sync(0);
  const handle = m.cue({ patch: tween<C, P>('y', { from: 1, to: 0, ms: 100 }), subjects: cells });
  handle.fade({ at: 'rest' });
  expect(elig(m).channels.has('y')).toBe(false);
});

it('keeps finite delays that overflow f32 on the CPU', () => {
  const m = mix<C, P>(K);
  m.sync(0);
  m.cue({ patch: wave, subjects: cells, stagger: () => -1e40, loop: true });
  expect(elig(m).channels.has('y')).toBe(false);
});

it('keeps a role on the CPU if its first member only writes an ineligible channel', () => {
  const m = mix<C, { x: number; y: number }>(kit({ x: sum(), y: sum() }));
  m.sync(0);
  m.cue({
    patch: patch<C, { x: number; y: number }>(0, () => ({ x: 1 }), { writes: ['x'] }),
    role: 'r',
  });
  m.cue({ patch: wave, subjects: cells, loop: true, role: 'r' });
  expect(elig(m).channels.has('y')).toBe(false);
});

it('reclaims space used by a channel that fell back before testing a later channel', () => {
  type Pose = { x: number; y: number };
  const m = mix<C, Pose>(kit({ x: sum(), y: sum() }));
  m.sync(0);
  for (const name of ['x', 'x', 'y'] as const)
    m.cue({ patch: keys<C, Pose>(1000, [{ at: 0, delta: { [name]: 1 } }]) });
  const e = elig(m);
  expect(e.voices).toHaveLength(3);
  within(e, () => ({ values: 60, persub: 0 }), 400);
  expect([...e.channels]).toEqual(['y']);
  expect(e.voices).toHaveLength(1);
});

it('keeps customized extrema and blend arithmetic off the GPU', () => {
  const minimum = min();
  const blend = color(overlay());
  const limits = vec(2, minimum);
  expect(codeFor(minimum as never)).toBeDefined();
  expect(codeFor(blend as never)).toBeDefined();
  expect(codeFor(limits as never)).toBeDefined();
  minimum.lerp = (a) => a;
  blend.lerp = (a) => a;
  expect(codeFor(minimum as never)).toBeUndefined();
  expect(codeFor(blend as never)).toBeUndefined();
  expect(codeFor(limits as never)).toBeUndefined();
});

it.each([
  { rate: 1, stagger: undefined },
  { rate: -1, stagger: undefined },
  { rate: 1, stagger: (c: C) => c.x * 0.1 },
])('keeps a pass-reading shader on the CPU beyond i32 at rate $rate', ({ rate, stagger }) => {
  const m = mix<C, P>(K);
  const shader = shaderPatch<C, P>(0.1, {
    wgsl: 'out.y = f32(pass_index % 2);',
    at: (_u, _cell, s) => ({ y: s.pass % 2 }),
    writes: ['y'],
  });
  m.sync(0);
  const voice = m.cue({
    patch: shader,
    subjects: cells,
    loop: true,
    rate,
    ...(stagger === undefined ? {} : { stagger }),
  });
  expect(elig(m).channels.has('y')).toBe(true);
  m.sync((2 ** 31 + 0.5) * 0.1);
  expect(elig(m).reasons[0]?.why).toContain('pass index');
  voice.seek(0);
  expect(elig(m).channels.has('y')).toBe(true);
});

it('allows a zero-duration staggered shader to read its pass index', () => {
  const m = mix<C, P>(K);
  const shader = shaderPatch<C, P>(0, {
    wgsl: 'out.y = f32(pass_index);',
    at: (_u, _cell, s) => ({ y: s.pass }),
    writes: ['y'],
  });
  m.sync(0);
  m.cue({ patch: shader, subjects: cells, stagger: () => 10, loop: true });
  m.sync(32);
  expect(elig(m).channels.has('y')).toBe(true);
});

it('checks facing keys again when another kit reads a different width', () => {
  type H = { h: number[] };
  const patches = [10, 189.999999].map((h) =>
    keys<C, H>(1000, [
      { at: 0, delta: { h: [h, 0] } },
      { at: 1, delta: { h: [h, 0] } },
    ]),
  );
  const eligible = (width: number) => {
    const m = mix<C, H>({ h: vec(Array.from({ length: width }, () => angle())) } as Kit<H>);
    for (const patch of patches) m.cue({ patch, role: 'r', subjects: cells });
    m.sync(0);
    return elig(m);
  };
  eligible(3);
  expect(eligible(2).reasons.some(({ why }) => /angles facing each other/.test(why))).toBe(true);
});
