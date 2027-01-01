import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum, vec } from '../../../../src/engine/fold/channels.js';
import { standingAt } from '../../../../src/engine/history/tape/project.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import type { Voice } from '../../../../src/engine/voice/voice.js';
import type { Easing, Handle, Mix, Patch } from '../../../../src/index.js';
import { quat } from '../../../../src/values/geometry/rotation.js';
import { readOf } from '../../../../src/values/motion/easing/velocity.js';
import { spring, tween } from '../../../../src/values/motion/motion.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
  y: number;
  p: number[];
}
const K = kit<Pose>({ x: sum(), y: sum(), p: vec(2, sum()) });
interface Part {
  id: string;
}

const flung = (velocity: number, channel: 'x' | 'y' = 'x') =>
  spring<Part, Pose>(channel, { from: 0, to: 100, velocity, stiffness: 120, damping: 8 });

/** Syncs to `t` and reads each subject, as a host's frame does. */
const frame = (m: { sync(t: number): void; probe(s: Part): unknown }, t: number, ...at: Part[]) => {
  m.sync(t);
  for (const s of at) m.probe(s);
};

/** A ramp on x across `ms`: 100 units a pass, so 100 000 / `ms` units a second. */
const ramp = (ms: number, slope = true) =>
  patch<Part, Pose>(ms, (phase) => ({ x: 100 * phase }), {
    writes: ['x'],
    ...(slope && { velocity: () => ({ x: (100 * 1000) / ms }) }),
  });

describe('mix.velocity', () => {
  it('sums the tagged voices on a subject, takes none out, and is what replaces carries', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const one = m.cue({ patch: flung(400), subjects: [a], tags: ['k'] });
    const two = m.cue({ patch: flung(-150), subjects: [a], tags: ['k'] });
    m.cue({ patch: flung(90), subjects: [a], tags: ['j'] });
    frame(m, 0, a);
    frame(m, 20, a);
    const read = m.velocity(a, { tag: 'k' });
    expect(read).toBeCloseTo(
      (one.read(a)?.velocity as number) + (two.read(a)?.velocity as number),
      9,
    );
    expect([one.state, two.state]).toEqual(['live', 'live']);
    expect(m.velocity(a, { tag: 'k' })).toBe(read);
    const next = m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 0 }),
      subjects: [a],
      replaces: 'k',
    });
    frame(m, 36, a);
    expect(next.read(a, 0)?.velocity).toBeCloseTo(read as number, 9);
  });

  it('answers undefined for a tag no voice carries, one no voice of lends on, and a subject none aims at', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const b = { id: 'b' };
    m.cue({ patch: flung(400), subjects: [a], tags: ['k'] });
    m.cue({
      patch: keys<Part, Pose>(1000, [
        { at: 0, delta: { x: 0 } },
        { at: 1, delta: { x: 100 } },
      ]),
      subjects: [a],
      tags: ['keyed'],
    });
    m.cue({ patch: ramp(1000, false), subjects: [a], tags: ['bare'] });
    frame(m, 0, a, b);
    frame(m, 16, a, b);
    expect(m.velocity(a, { tag: 'none' })).toBeUndefined();
    expect(m.velocity(a, { tag: 'keyed' })).toBeUndefined();
    expect(m.velocity(a, { tag: 'bare' })).toBeUndefined();
    expect(m.velocity(b, { tag: 'k' })).toBeUndefined();
  });

  it('reads one channel of a tag moving several, and asks for it to be named', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const across = m.cue({ patch: flung(400, 'x'), subjects: [a], tags: ['k'] });
    const up = m.cue({ patch: flung(-250, 'y'), subjects: [a], tags: ['k'] });
    frame(m, 0, a);
    frame(m, 16, a);
    expect(() => m.velocity(a, { tag: 'k' })).toThrow(/name the channel/);
    expect(m.velocity(a, { tag: 'k', channel: 'x' })).toBe(across.read(a)?.velocity);
    expect(m.velocity(a, { tag: 'k', channel: 'y' })).toBe(up.read(a)?.velocity);
    expect(m.velocity(a, { tag: 'k', channel: 'p' })).toBeUndefined();
  });

  it('goes by the voices that lend at this frame to find the channel', () => {
    const a = { id: 'a' };
    const others: Record<string, (m: Mix<Part, Pose>) => unknown> = {
      'waiting to start': (m) => m.cue({ patch: flung(9, 'y'), tags: ['k'], start: 1000 }),
      'inside its stagger': (m) =>
        m.cue({ patch: flung(9, 'y'), subjects: [a], tags: ['k'], stagger: () => 1000 }),
      'faded out of': (m) => {
        const h = m.cue({ patch: flung(9, 'y'), subjects: [a, { id: 'b' }], tags: ['k'] });
        h.fade({ over: 0, subject: a });
      },
    };
    for (const [name, other] of Object.entries(others)) {
      const m = mix<Part, Pose>(K);
      m.sync(0);
      const h = m.cue({ patch: flung(400), subjects: [a], tags: ['k'] });
      other(m);
      frame(m, 0, a);
      frame(m, 50, a);
      expect(m.velocity(a, { tag: 'k' }), name).toBe(h.read(a)?.velocity);
      expect(m.velocity(a, { tag: 'k', channel: 'y' }), name).toBeUndefined();
      // Cued and not yet read, it lends none either.
      m.cue({ patch: flung(9, 'y'), subjects: [a], tags: ['k'] });
      expect(m.velocity(a, { tag: 'k' }), name).toBe(h.read(a)?.velocity);
      m.probe(a);
      expect(() => m.velocity(a, { tag: 'k' }), name).toThrow('name the channel to read');
    }
  });

  it('asks a function patch for its speed once to find its channel and sum it', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    let asked = 0;
    const p = patch<Part, Pose>(100, (u) => ({ x: u }), {
      writes: ['x'],
      velocity: () => ({ x: ++asked }),
    });
    m.cue({ patch: p, subjects: [a], tags: ['k'] });
    frame(m, 0, a);
    expect(m.velocity(a, { tag: 'k' })).toBe(1);
  });

  it('answers a vec channel axis by axis', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const fling = (v: number[]) =>
      spring<Part, Pose, number[]>('p', { from: [0, 0], to: [50, -50], velocity: v });
    const one = m.cue({ patch: fling([300, 10]), subjects: [a], tags: ['k'] });
    const two = m.cue({ patch: fling([-20, 200]), subjects: [a], tags: ['k'] });
    frame(m, 0, a);
    frame(m, 16, a);
    const v1 = one.read(a)?.velocity as number[];
    const v2 = two.read(a)?.velocity as number[];
    const got = m.velocity(a, { tag: 'k' }) as number[];
    expect(got).toHaveLength(2);
    expect(got[0]).toBeCloseTo((v1[0] as number) + (v2[0] as number), 9);
    expect(got[1]).toBeCloseTo((v1[1] as number) + (v2[1] as number), 9);
  });

  it('counts nothing for a subject still inside its stagger, then its velocity once it starts', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    m.cue({ patch: ramp(1000), subjects: [a], tags: ['k'], stagger: () => 50 });
    frame(m, 0, a);
    frame(m, 30, a);
    expect(m.velocity(a, { tag: 'k' })).toBeUndefined();
    frame(m, 80, a);
    expect(m.velocity(a, { tag: 'k' })).toBeCloseTo(100, 9);
  });

  it('counts nothing for a voice past its end, and 0 for one frozen there', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const gone = m.cue({ patch: ramp(100), subjects: [a], tags: ['gone'] });
    const kept = m.cue({ patch: ramp(100), subjects: [a], tags: ['kept'], freeze: 'after' });
    frame(m, 0, a);
    frame(m, 50, a);
    expect(m.velocity(a, { tag: 'gone' })).toBeCloseTo(1000, 9);
    frame(m, 150, a);
    expect(gone.state).toBe('done');
    expect(m.velocity(a, { tag: 'gone' })).toBeUndefined();
    expect(kept.state).toBe('frozen');
    expect(m.velocity(a, { tag: 'kept' })).toBe(0);
    expect(kept.read(a)?.value).toBe(100);
  });

  it('reads each voice at the speed its clock runs in mix time: its rate, and its owners', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const b = { id: 'b' };
    const c = { id: 'c' };
    const d = { id: 'd' };
    m.cue({ patch: ramp(1000), subjects: [a], tags: ['k'], rate: 2 });
    m.cue({ patch: ramp(1000), subjects: [b], tags: ['k'], rate: -1 });
    const paused = m.cue({ patch: ramp(1000), subjects: [c], tags: ['k'] });
    const o = m.owns({ rate: 2 });
    m.cue({ patch: ramp(1000), subjects: [d], tags: ['k'], rate: 1.5, owner: o });
    frame(m, 0, a, b, c, d);
    frame(m, 100, a, b, c, d);
    paused.rate = 0;
    frame(m, 200, a, b, c, d);
    expect(m.velocity(a, { tag: 'k' })).toBeCloseTo(200, 9);
    expect(m.velocity(b, { tag: 'k' })).toBeCloseTo(-100, 9);
    expect(m.velocity(c, { tag: 'k' })).toBe(0);
    expect(m.velocity(d, { tag: 'k' })).toBeCloseTo(300, 9);
  });

  it('hands a replacing voice the speed in its own time, by the rate its clock runs at', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    m.cue({ patch: ramp(1000), subjects: [a], tags: ['k'], rate: 2 });
    frame(m, 0, a);
    frame(m, 100, a);
    const next = m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 0 }),
      subjects: [a],
      replaces: 'k',
      rate: 4,
    });
    frame(m, 116, a);
    expect(next.read(a, 0)?.velocity).toBeCloseTo(50, 9);
  });
});

describe('a function patch with a velocity', () => {
  it('reads through its handle, at the latest frame or another time', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const wave = patch<Part, Pose>(1000, (phase) => ({ x: Math.sin(2 * Math.PI * phase) }), {
      writes: ['x'],
      velocity: (phase) => ({ x: 2 * Math.PI * Math.cos(2 * Math.PI * phase) }),
    });
    const h = m.cue({ patch: wave, subjects: [a], tags: ['k'] });
    frame(m, 0, a);
    frame(m, 125, a);
    const read = h.read(a);
    expect(read?.value).toBeCloseTo(Math.SQRT1_2, 12);
    expect(read?.velocity).toBeCloseTo(2 * Math.PI * Math.SQRT1_2, 12);
    expect(h.read(a, 500)?.velocity).toBeCloseTo(-2 * Math.PI, 12);
    expect(m.velocity(a, { tag: 'k' })).toBe(read?.velocity);
  });

  it('reads nothing through its handle without one', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const h = m.cue({ patch: ramp(1000, false), subjects: [a] });
    frame(m, 0, a);
    frame(m, 100, a);
    expect(h.read(a)).toBeUndefined();
  });

  it('reads its velocity on any channel it writes, the handle its first', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const both = patch<Part, Pose>(1000, (phase) => ({ x: phase, p: [phase, -phase] }), {
      writes: ['x', 'p'],
      velocity: () => ({ x: 1, p: [1, -1] }),
    });
    const h = m.cue({ patch: both, subjects: [a], tags: ['k'] });
    frame(m, 0, a);
    frame(m, 100, a);
    expect(h.read(a)?.velocity).toBe(1);
    expect(m.velocity(a, { tag: 'k', channel: 'p' })).toEqual([1, -1]);
    expect(() => m.velocity(a, { tag: 'k' })).toThrow(/name the channel/);
  });

  it('lends replaces its velocity', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const old = m.cue({ patch: ramp(400), subjects: [a], tags: ['k'] });
    frame(m, 0, a);
    frame(m, 100, a);
    const next = m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 0 }),
      subjects: [a],
      replaces: 'k',
    });
    expect(old.state).toBe('done');
    frame(m, 116, a);
    expect(next.read(a, 0)?.velocity).toBeCloseTo(250, 9);
  });

  it('looped, reads its own slope at the seam, not the jump back', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const h = m.cue({ patch: ramp(200), subjects: [a], tags: ['k'], loop: true });
    frame(m, 0, a);
    frame(m, 199, a);
    expect(h.read(a)?.velocity).toBeCloseTo(500, 9);
    frame(m, 200, a);
    expect(h.read(a)?.value).toBe(0);
    expect(h.read(a)?.velocity).toBeCloseTo(500, 9);
    expect(m.velocity(a, { tag: 'k' })).toBeCloseTo(500, 9);
  });

  it('runs at the speed a remap plays it', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const h = m.cue({ patch: ramp(100), subjects: [a], remap: { length: 400 } });
    frame(m, 0, a);
    frame(m, 200, a);
    expect(h.read(a)?.value).toBeCloseTo(50, 9);
    expect(h.read(a)?.velocity).toBeCloseTo(250, 9);
  });

  it('is asked with the subject state, and its read changes nothing', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const counted = patch<Part, Pose, { n: number }>(
      1000,
      (_, __, s) => {
        s.send('at');
        return { x: s.state.n };
      },
      {
        writes: ['x'],
        state: () => ({ n: 0 }),
        step: (s) => {
          s.n++;
        },
        velocity: (_, __, s) => ({ x: s.state.n * 10 }),
      },
    );
    const h = m.cue({ patch: counted, subjects: [a] });
    frame(m, 0, a);
    frame(m, 16, a);
    frame(m, 32, a);
    expect(m.drain().length).toBeGreaterThan(0);
    const read = h.read(a);
    expect(read?.velocity).toBe((read?.value as number) * 10);
    expect(m.drain()).toEqual([]);
    expect(h.read(a)).toEqual(read);
  });
});

it('reads the frozen start of a function patch at negative voice time', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'frozen-first' };
  const h = m.cue({ patch: ramp(1000), start: 100, subjects: [a], freeze: 'before' });
  frame(m, 0, a);
  expect(h.read(a, -50)).toEqual({ value: 0, velocity: 0 });
});

it('stops reporting velocity exactly where a function patch freezes after its pass', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'frozen-last' };
  const h = m.cue({ patch: ramp(1000), subjects: [a], freeze: 'after' });
  frame(m, 0, a);
  frame(m, 1000, a);
  expect(h.read(a)).toEqual({ value: 100, velocity: 0 });
  expect(h.read(a, 999)).toEqual({ value: 99.9, velocity: 100 });
});

it('reports velocity where remap source time advances beyond the patch duration', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'past-source-phase' };
  const moving = patch<Part, Pose>(100, (_u, _s, setting) => ({ x: setting.elapsed }), {
    writes: ['x'],
    velocity: () => ({ x: 1000 }),
  });
  const h = m.cue({ patch: moving, subjects: [a], remap: { window: [50, 150] } });
  frame(m, 0, a);
  frame(m, 75, a);
  expect(h.read(a)).toEqual({ value: 125, velocity: 1000 });
});

it('shares new keep entries with the velocity callback in the same explicit read', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'shared-read-state' };
  const key = {};
  let made = 0;
  const init = () => {
    made++;
    return { derivative: 0 };
  };
  const moving = patch<Part, Pose>(
    100,
    (u, _s, setting) => {
      setting.keep(key, init).derivative = 4;
      return { x: 4 * u };
    },
    {
      writes: ['x'],
      velocity: (_u, _s, setting) => ({ x: setting.keep(key, init).derivative }),
    },
  );
  const h = m.cue({ patch: moving, subjects: [a] });
  m.sync(0);
  expect(h.read(a, 50)).toEqual({ value: 2, velocity: 4 });
  expect(h.read(a, 25)).toEqual({ value: 1, velocity: 4 });
  expect(made).toBe(2);
});

it('calls a function patch’s velocity method with the patch as receiver', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'receiver' };
  const base = ramp(500);
  const h = m.cue({
    patch: {
      ...base,
      velocity() {
        return { x: 1000 / this.duration };
      },
    },
    subjects: [a],
  });
  frame(m, 0, a);
  expect(h.read(a)?.velocity).toBe(2);
});

it('reads the latest frame of a backward loop without a first pass', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'backward-loop' };
  const h = m.cue({ patch: ramp(100), subjects: [a], loop: true, rate: -1 });
  frame(m, 0, a);
  frame(m, 25, a);
  expect(h.elapsed).toBeLessThan(0);
  expect(h.read(a)).toEqual(h.read(a, h.elapsed));
  expect(h.read(a)?.value).toBeCloseTo(75);
});

it('does not report a spike just before a stepped remap changes value', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'stepped-remap' };
  const h = m.cue({ patch: ramp(1000), subjects: [a], remap: { curve: { steps: 2 } } });
  frame(m, 0, a);
  expect(h.read(a, 499.9995)).toEqual({ value: 0, velocity: 0 });
  expect(h.read(a, 500)).toEqual({ value: 50, velocity: 0 });
});

it('skips excluded and uninitialized subjects in an explicit function read', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'included' };
  const b = { id: 'excluded' };
  let calls = 0;
  const stateful = patch<Part, Pose, { value: number }>(
    100,
    (_phase, _subject, { state }) => {
      calls++;
      return { x: state.value };
    },
    {
      writes: ['x'],
      state: () => ({ value: 2 }),
      velocity: () => ({ x: 1 }),
    },
  );
  const stateless = m.cue({ patch: ramp(100), subjects: [a] });
  const h = m.cue({ patch: stateful, subjects: [a] });
  m.sync(0);
  expect(stateless.read(b, 50)).toBeUndefined();
  expect(h.read(b, 50)).toBeUndefined();
  expect(h.read(a, 50)).toBeUndefined();
  expect(calls).toBe(0);
  m.probe(a);
  expect(h.read(a, 50)).toEqual({ value: 2, velocity: 1 });
});

it('can report a stationary phase while the remap source clock continues', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const p = patch<Part, Pose>(100, (phase) => ({ x: 100 * phase }), {
    writes: ['x'],
    velocity: (_phase, _subject, { elapsed }) => ({ x: elapsed > 100 ? 0 : 1000 }),
  });
  m.sync(0);
  const h = m.cue({ patch: p, subjects: [a], remap: { window: [0, 200] } });
  expect(h.read(a, 50)).toEqual({ value: 50, velocity: 1000 });
  expect(h.read(a, 150)).toEqual({ value: 100, velocity: 0 });
});

it('leaves a current-frame motion read uninitialized until the first probe', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const a = { id: 'a' };
  let initializations = 0;
  m.sync(0);
  const h = m.cue({
    patch: spring<Part, Pose>('x', { from: () => ++initializations, to: 2 }),
  });
  expect(h.read(a)).toBeUndefined();
  expect(initializations).toBe(0);
  expect(m.probe(a).x).toBe(1);
  expect(h.read(a)?.value).toBe(1);
  expect(initializations).toBe(1);
});

it('shares a private keep entry across a function read’s callbacks', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const owner = {};
  const init = () => ({ n: 0 });
  const h = m.cue({
    patch: patch<Part, Pose>(
      100,
      (_t, _s, setting) => ({
        x: ++setting.keep(owner, init).n,
      }),
      {
        writes: ['x'],
        velocity: (_t, _s, setting) => ({ x: setting.keep(owner, init).n }),
      },
    ),
  });
  m.sync(0);
  expect(m.probe(a).x).toBe(1);
  expect(h.read(a)).toEqual({ value: 2, velocity: 2 });
  expect(h.read(a)).toEqual({ value: 2, velocity: 2 });
  m.sync(16);
  expect(m.probe(a).x).toBe(2);
});

it('reads only sampled subjects of a sharing function patch without an explicit time', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const b = { id: 'b' };
  const h = m.cue({ patch: ramp(1000), tags: ['ramp'] });
  m.sync(0);
  expect(h.read(a)).toBeUndefined();
  m.probe(a);
  expect(h.read(a)).toEqual({ value: 0, velocity: 100 });
  expect(m.velocity(a, { tag: 'ramp' })).toBe(100);
  expect(h.read(b)).toBeUndefined();
});

it('excludes motion before the first probe from public velocity while preserving replacements', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  m.sync(0);
  m.cue({ patch: flung(400), subjects: [a], tags: ['k'] });
  expect(m.velocity(a, { tag: 'k' })).toBeUndefined();
  const next = m.cue({ patch: flung(0), subjects: [a], replaces: 'k' });
  m.probe(a);
  expect(next.read(a, 0)?.velocity).toBe(400);
});

describe('beside a corner or a jump of a linear easing', () => {
  const jump = {
    linear: [
      [0, 0, 0.5],
      [1, 0.5, 1],
    ],
  } as const;
  const corner = { linear: [0, [0.25, 0.5], 1] } as const;
  const from0 = (ease: Easing) => tween<Part, Pose>('x', { from: 0, to: 100, ms: 1000, ease });

  it('reads a tween at the slope of its own line', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const flat = m.cue({ patch: from0(jump as never), subjects: [a] });
    const bent = m.cue({ patch: from0(corner as never), subjects: [a] });
    frame(m, 0, a);
    expect([0, 499.95, 500, 500.05].map((t) => flat.read(a, t)?.velocity)).toEqual([0, 0, 0, 0]);
    const at = (t: number) => bent.read(a, t)?.velocity;
    expect(at(499.95)).toBeCloseTo(50, 9);
    expect(at(500)).toBeCloseTo(150, 9);
    bent.rate = -1;
    expect(at(500)).toBeCloseTo(50, 9);
    expect(at(500.05)).toBeCloseTo(150, 9);
  });

  it('reads a remapped function patch at the slope of its own line', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const flat = m.cue({ patch: ramp(1000), subjects: [a], remap: { curve: jump as never } });
    const remap = { curve: corner as never };
    const bent = m.cue({ patch: ramp(1000), subjects: [a], loop: true, remap });
    frame(m, 0, a);
    expect(flat.read(a, 499.9995)).toEqual({ value: 0, velocity: 0 });
    expect(flat.read(a, 500)).toEqual({ value: 100, velocity: 0 });
    const at = (t: number) => bent.read(a, t)?.velocity;
    expect(at(499.9995)).toBeCloseTo(50, 9);
    expect(at(500)).toBeCloseTo(150, 9);
    expect(at(1000)).toBeCloseTo(50, 9);
    bent.rate = -1;
    expect(at(500)).toBeCloseTo(50, 9);
    // Back over the seam, into the end of the pass before.
    expect(at(1000)).toBeCloseTo(150, 9);
  });

  it('reads a tween at its very end by the way its clock runs', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const cases: [Easing, number][] = [
      ['linear', 100],
      [{ bezier: [0.5, 0.25, 0.5, 0.75] }, 50],
      [corner as never, 150],
      [{ steps: 2 }, 0],
    ];
    for (const [ease, back] of cases) {
      const h = m.cue({ patch: from0(ease), subjects: [a] });
      frame(m, 0, a);
      expect(h.read(a, 1000)).toEqual({ value: 100, velocity: 0 });
      h.rate = -1;
      expect(h.read(a, 1000)?.value).toBe(100);
      expect(h.read(a, 1000)?.velocity).toBeCloseTo(back, 9);
      expect(h.read(a, 1001)?.velocity).toBeCloseTo(0, 9);
    }
    const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 1000, ease: 'linear' });
    const n = mix<Part, Pose>(K);
    const h = n.cue({ patch: p, subjects: [a] });
    frame(n, 0, a);
    frame(n, 250, a);
    p.to(a, 100);
    frame(n, 300, a);
    h.rate = -1;
    expect(h.read(a, 1250)).toEqual({ value: 100, velocity: 100 });
  });

  it('reads a function easing as its linear twin, in a tween and in a remap', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const bent = m.cue({ patch: from0((u) => Math.max(0, 2 * u - 1)), subjects: [a] });
    const steps = (u: number) => (u === 1 ? 1 : u >= 0.5 ? 0.5 : 0);
    const held = m.cue({ patch: ramp(1000), subjects: [a], remap: { curve: steps } });
    frame(m, 0, a);
    expect(bent.read(a, 500)?.velocity).toBeCloseTo(200, 6);
    expect(held.read(a, 500)).toEqual({ value: 50, velocity: 0 });
    bent.rate = -1;
    held.rate = -1;
    expect(bent.read(a, 500)?.velocity).toBe(0);
    expect(held.read(a, 500)).toEqual({ value: 50, velocity: 0 });
  });

  it('lends a child none while its owner’s stepped clock stands still, from its start on', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const o = m.owns({ start: 0, remap: { window: [0, 1000], curve: { steps: 2 } } });
    m.cue({ patch: ramp(1000), subjects: [a], tags: ['k'], owner: o, start: 0 });
    frame(m, 0, a);
    expect(m.velocity(a, { tag: 'k' })).toBe(0);
    frame(m, 1, a);
    expect(m.velocity(a, { tag: 'k' })).toBe(0);
  });
});

it('keeps the value read apart from a velocity written into the same array', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const scratch = [0, 0];
  const fill = (x: number, y: number) => {
    scratch[0] = x;
    scratch[1] = y;
    return { p: scratch };
  };
  const h = m.cue({
    patch: patch<Part, Pose>(100, () => fill(3, 4), { writes: ['p'], velocity: () => fill(1, 2) }),
    subjects: [a],
  });
  frame(m, 0, a);
  expect(h.read(a)).toEqual({ value: [3, 4], velocity: [1, 2] });
});

it.each([undefined, {}])('lends none from a subject past its passes with remap %j', (remap) => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const b = { id: 'b' };
  const h = m.cue({
    patch: patch<Part, Pose>(1000, (u) => ({ x: 1000 * u }), {
      writes: ['x'],
      velocity: () => ({ x: 1000 }),
    }),
    subjects: [a, b],
    stagger: (s) => (s === a ? 0 : 500),
    tags: ['k'],
    ...(remap === undefined ? {} : { remap }),
  });
  frame(m, 0, a, b);
  frame(m, 1100, a, b);
  expect(h.read(a)).toEqual({ value: 1000, velocity: 0 });
  expect(h.read(b)).toEqual({ value: 600, velocity: 1000 });
  expect(m.velocity(a, { tag: 'k' })).toBe(0);
  const next = m.cue({ patch: flung(0), subjects: [a], replaces: 'k' });
  frame(m, 1100, a);
  expect(next.read(a, 0)?.velocity).toBeCloseTo(0, 9);
});

it('hands a replacing voice what a function patch cued the same moment starts at', () => {
  const linear = (
    slope: Patch<Part, Pose, { n: number }>['velocity'],
    state?: () => { n: number },
  ) =>
    patch<Part, Pose, { n: number }>(400, (u) => ({ x: 100 * u }), {
      writes: ['x'],
      state: state ?? (() => ({ n: 0 })),
      velocity: slope,
    });
  const a = { id: 'a' };
  const lent = (cue: (m: Mix<Part, Pose>) => unknown) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    cue(m);
    expect(m.velocity(a, { tag: 'k' })).toBeUndefined();
    const next = m.cue({ patch: flung(0), subjects: [a], replaces: 'k' });
    m.probe(a);
    return next.read(a, 0)?.velocity;
  };
  const tagged = { subjects: [a], tags: ['k'] };
  expect(lent((m) => m.cue({ patch: ramp(400), ...tagged }))).toBe(250);
  // At the time a seek puts it at, not at 0.
  const speeding = linear((u) => ({ x: 1000 * u }));
  expect(lent((m) => m.cue({ patch: speeding, ...tagged, seek: 100 } as never))).toBe(250);
  let made = 0;
  const stateful = linear(
    (_u, _s, { state }) => ({ x: state.n }),
    () => ({ n: 70 + made++ }),
  );
  expect(lent((m) => m.cue({ patch: stateful, ...tagged }))).toBe(70);
});

describe('a read before the first probe', () => {
  const weighed = patch<Part, Pose>(1000, (_u, _s, { weight }) => ({ x: weight }), {
    writes: ['x'],
    velocity: () => ({ x: 0 }),
  });
  const a = { id: 'a' };
  const cues: Record<string, (m: Mix<Part, Pose>) => Handle<Part>> = {
    'one subject': (m) => m.cue({ patch: weighed, subjects: [a], weight: 0.5 }),
    'every subject': (m) => m.cue({ patch: weighed, weight: 0.5 }),
    'a fade in': (m) => m.cue({ patch: weighed, subjects: [a], fade: { in: 200 } }),
    'a signal': (m) =>
      m.cue({
        patch: weighed,
        subjects: [a],
        weight: (_s, { elapsed, dt }) => (elapsed + dt) / 400,
      }),
    'a signal over every subject': (m) =>
      m.cue({ patch: weighed, weight: (_s, { elapsed }) => elapsed / 400 }),
    'an owner': (m) => {
      const owner = m.owns({ weight: (_s, { elapsed }) => elapsed / 200, fade: { in: 200 } });
      return m.cue({ patch: weighed, subjects: [a], owner, weight: 0.5 });
    },
    'a blend': (m) =>
      m.blend([ramp(1000), weighed], (_s, { elapsed }) => elapsed / 400)[1] as Handle<Part>,
    'no weight at all': (m) => m.cue({ patch: weighed, subjects: [a], weight: () => 0 }),
  };
  for (const [name, cue] of Object.entries(cues))
    for (const history of [false, true])
      it(`gives its patch the weight a probe would, with ${name}${history ? ', under history' : ''}`, () => {
        const m = mix<Part, Pose>(K, history ? { history: { ms: 1000 } } : {});
        m.sync(0);
        const h = cue(m);
        m.sync(100);
        const early = h.read(a, 0);
        expect(h.weightOf(a)).toBe(0);
        m.probe(a);
        expect(early?.value).toBeCloseTo(h.weightOf(a), 12);
        expect(h.read(a, 0)).toEqual(early);
        if (name !== 'no weight at all') expect(early?.value).toBeGreaterThan(0);
      });

  it('leaves nothing behind: no state its signal keeps, and nothing sent', () => {
    const m = mix<Part, Pose>(K);
    const owner = {};
    const h = m.cue({
      patch: weighed,
      subjects: [a],
      weight: (_s, { keep, send }) => {
        send('read');
        return ++keep(owner, () => ({ n: 0 })).n / 10;
      },
    });
    m.sync(0);
    expect(h.read(a, 0)?.value).toBe(0.1);
    expect(h.read(a, 0)?.value).toBe(0.1);
    expect(m.drain()).toEqual([]);
    m.probe(a);
    expect(h.weightOf(a)).toBe(0.1);
  });
});

describe('a motion replaced in the moment it was cued', () => {
  const a = { id: 'a' };
  const motions: Record<string, () => Patch<Part, Pose>> = {
    'a linear tween': () => tween<Part, Pose>('x', { from: 0, to: 100, ms: 1000, ease: 'linear' }),
    'an eased tween': () =>
      tween<Part, Pose>('x', { from: 0, to: 100, ms: 1000, ease: { bezier: [0.5, 1, 0.5, 1] } }),
    'a spring': () => flung(400),
  };
  for (const [name, make] of Object.entries(motions))
    for (const seek of [undefined, 100])
      it(`lends what it would once probed: ${name}${seek ? ', sought' : ''}`, () => {
        const lent = (probed: boolean, known: boolean) => {
          const m = mix<Part, Pose>(K);
          m.sync(0);
          const p = make();
          if (known) {
            m.cue({ patch: p, subjects: [a] });
            m.probe(a);
          }
          m.cue({ patch: p, subjects: [a], tags: ['k'], seek });
          expect(m.velocity(a, { tag: 'k' })).toBeUndefined();
          if (probed) m.probe(a);
          const next = m.cue({ patch: flung(0), subjects: [a], replaces: 'k' });
          m.probe(a);
          return next.read(a, 0)?.velocity as number;
        };
        const want = lent(true, false);
        expect(Math.abs(want)).toBeGreaterThan(10);
        expect(lent(false, false)).toBe(want);
        expect(lent(false, true)).toBe(want);
      });
});

it('hands on a replacement’s speed in a projection as in play, its retarget counted', () => {
  const a = { id: 'a' };
  const m = mix<Part, Pose>(K, { history: { ms: 1e4, every: 50, tape: createHistory } });
  const thrown = flung(400);
  const first = flung(0);
  const played: number[] = [];
  for (let t = 0; t <= 400; t += 10) {
    m.sync(t);
    if (t === 0) m.cue({ patch: thrown, subjects: [a], tags: ['k'] });
    if (t === 100) m.cue({ patch: first, subjects: [a], tags: ['j'], replaces: 'k' });
    if (t === 60) thrown.to(a, 300);
    if (t === 200) first.to(a, -500);
    if (t === 300) m.cue({ patch: flung(0), subjects: [a], replaces: 'j' });
    played.push(m.probe(a).x);
  }
  m.seek(150);
  m.probe(a);
  for (const t of [160, 250, 350, 400])
    expect(m.project(t).probe(a).x, `${t}`).toBeCloseTo(played[t / 10] as number, 9);
  // Cued again in the projection, it starts there with what it takes, and takes its retarget too.
  m.seek(50);
  m.probe(a);
  const ahead = standingAt(m as unknown as Mixer<Part, Pose>, 250) as Mixer<Part, Pose>;
  const next = ahead.cued.find((v) => v.spec.replaces === 'k') as Voice<Part, Pose>;
  const read = readOf(ahead, next, a, 'x', 150);
  expect(read?.value).toBeCloseTo(played[25] as number, 9);
});

describe('a function patch at an edge its clock runs back from', () => {
  const a = { id: 'a' };
  const rising = patch<Part, Pose>(1000, (u) => ({ x: 100 * u * u }), {
    writes: ['x'],
    velocity: (u) => ({ x: 200 * u }),
  });
  /** What a voice at `at` running back reads, as its handle, its tag, and a voice replacing it have it. */
  const speeds = (spec: Record<string, unknown>, at: number) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = m.cue({ patch: rising, subjects: [a], tags: ['k'], rate: -1, seek: at, ...spec });
    m.probe(a);
    const read = h.read(a);
    const tagged = m.velocity(a, { tag: 'k' });
    const next = m.cue({ patch: flung(0), subjects: [a], replaces: 'k' });
    m.probe(a);
    const all = [read?.value, read?.velocity, tagged, next.read(a, 0)?.velocity] as number[];
    return all.map((n) => Math.round(n * 1e9) / 1e9);
  };
  const straight = { remap: { window: [0, 1000] } };
  it.each([
    ['its end, remapped', straight, 1000, 100],
    ['its end, freezing after', { freeze: 'after' }, 1000, 100],
    ['a loop’s seam', { loop: true }, 2000, 0],
    ['a loop’s seam, remapped', { loop: true, ...straight }, 2000, 0],
    ['a counted loop’s seam', { loop: 3 }, 1000, 0],
    ['0 in an endless loop', { loop: true }, 0, 0],
  ])('leaves %s at the speed it has inside', (_, spec, at, value) => {
    expect(speeds(spec, at)).toEqual([value, 200, -200, -200]);
  });

  it('is asked for its velocity in the pass it goes into, and its value in the one it shows', () => {
    const seen: unknown[] = [];
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const patched = patch<Part, Pose>(
      100,
      (u, _s, { pass, elapsed }) => {
        seen.push(['at', u, pass, elapsed]);
        return { x: u };
      },
      {
        writes: ['x'],
        velocity: (u, _s, { pass, elapsed }) => {
          seen.push(['velocity', u, pass, elapsed]);
          return { x: 1 };
        },
      },
    );
    const remap = { window: [20, 60] } as const;
    const h = m.cue({ patch: patched, subjects: [a], loop: true, rate: -1, seek: 80, remap });
    m.probe(a);
    seen.length = 0;
    h.read(a);
    expect(seen).toEqual([
      ['at', 0.2, 2, 20],
      ['at', 0.6, 1, 60],
      ['velocity', 0.6, 1, 60],
    ]);
  });

  it('lends none once back at its start, held on its first frame', () => {
    const m = mix<Part, Pose>(K);
    const b = { id: 'b' };
    const h = m.cue({
      patch: ramp(1000),
      subjects: [a, b],
      stagger: (s) => (s === a ? 100 : 0),
      freeze: 'before',
    });
    frame(m, 0, a, b);
    frame(m, 200, a, b);
    h.rate = -1;
    frame(m, 300, a, b);
    expect(h.read(a)).toEqual({ value: 0, velocity: 0 });
    expect(h.read(b)?.velocity).toBe(100);
    frame(m, 301, a, b);
    expect(h.read(a)).toEqual({ value: 0, velocity: 0 });
  });
});

it('prepares the entering pass’s keep entries at a backward loop seam', () => {
  const key = {};
  const subject = { id: 'seam' };
  const m = mix<Part, Pose>(K);
  const moving = patch<Part, Pose>(
    1000,
    (u, _s, { keep }) => {
      keep(key, () => ({ rate: 0 })).rate = 200 * u;
      return { x: 100 * u * u };
    },
    {
      writes: ['x'],
      velocity: (_u, _s, { keep }) => ({ x: keep(key, () => ({ rate: 0 })).rate }),
    },
  );
  m.sync(0);
  const h = m.cue({ patch: moving, loop: true, rate: -1, seek: 1000 });
  m.probe(subject);
  expect(h.read(subject)).toEqual({ value: 0, velocity: 200 });
});

it('expresses the entering quaternion velocity at the rotation shown at a backward seam', () => {
  type Rotation = { q: number[] };
  const m = mix<Part, Rotation>(kit<Rotation>({ q: quat() as never }));
  const subject = { id: 'spin' };
  const halfTurn = Math.PI / 2;
  const moving = patch<Part, Rotation>(
    1000,
    (u) => ({
      q: [Math.sin(halfTurn * u), 0, 0, Math.cos(halfTurn * u)],
    }),
    {
      writes: ['q'],
      velocity: (u) => ({
        q: [halfTurn * Math.cos(halfTurn * u), 0, 0, -halfTurn * Math.sin(halfTurn * u)],
      }),
    },
  );
  m.sync(0);
  const h = m.cue({ patch: moving, loop: true, rate: -1, seek: 1000, tags: ['spin'] });
  m.probe(subject);
  const reading = h.read(subject);
  expect(reading?.value).toEqual([0, 0, 0, 1]);
  expect((reading?.velocity as number[] | undefined)?.[0]).toBeCloseTo(halfTurn);
  const rate = m.velocity(subject, { channel: 'q', tag: 'spin' }) as number[];
  expect(rate[0]).toBeCloseTo(-halfTurn);
});

it('reads the velocity of the side a backward remap enters at a jump', () => {
  const m = mix<Part, Pose>(K);
  const subject = { id: 'jump' };
  m.sync(0);
  const h = m.cue({
    patch: patch<Part, Pose>(1000, (u) => ({ x: 100 * u * u }), {
      writes: ['x'],
      velocity: (u) => ({ x: 200 * u }),
    }),
    rate: -1,
    seek: 500,
    remap: { curve: { linear: [0, [0.25, 0.5], [0.75, 0.5], 1] } },
  });
  m.probe(subject);
  expect(h.read(subject)).toEqual({ value: 56.25, velocity: 25 });
});

it('reads a frozen first frame in pass zero even before zero', () => {
  const m = mix<Part, Pose>(K);
  const subject = { id: 'first' };
  const h = m.cue({
    patch: patch<Part, Pose>(1000, (u) => ({ x: u }), {
      writes: ['x'],
      velocity: (_u, _s, { pass }) => (pass === 0 ? { x: 1 } : {}),
    }),
    subjects: [subject],
    seek: 500,
    rate: -1,
    freeze: 'before',
  });
  frame(m, 0, subject);
  expect(h.read(subject, -1)).toEqual({ value: 0, velocity: 0 });
});

describe('a read of a function patch with state', () => {
  const a = { id: 'a' };
  const filling = (clone?: (s: { out: number[] }) => { out: number[] }) =>
    patch<Part, Pose, { out: number[] }>(
      1000,
      (u, _s, { state }) => {
        state.out[0] = 100 * u;
        return { p: state.out };
      },
      {
        writes: ['p'],
        state: () => ({ out: [0, 0] }),
        velocity: (_u, _s, { state }) => ({ p: [state.out[0] as number, 1] }),
        ...(clone && { clone }),
      },
    );

  it('fills a copy of it, one for both callbacks, and leaves the live one and its pose alone', () => {
    let copies = 0;
    const own = (s: { out: number[] }) => {
      copies++;
      return { out: [...s.out] };
    };
    for (const clone of [undefined, own]) {
      const m = mix<Part, Pose>(K);
      const h = m.cue({ patch: filling(clone), subjects: [a], tags: ['k'] });
      frame(m, 0, a);
      m.sync(100);
      const pose = m.probe(a).p;
      expect(h.read(a, 300)).toEqual({ value: [30, 0], velocity: [30, 1] });
      expect(pose).toEqual([10, 0]);
      expect(m.probe(a).p).toEqual([10, 0]);
      expect(h.read(a)).toEqual({ value: [10, 0], velocity: [10, 1] });
      expect(m.velocity(a, { tag: 'k' })).toEqual([10, 1]);
      expect(m.probe(a).p).toEqual([10, 0]);
    }
    expect(copies).toBe(3);
  });

  it('copies none a callback does not ask for', () => {
    const m = mix<Part, Pose>(K);
    const h = m.cue({
      patch: patch<Part, Pose, { f: () => void }>(1000, (u) => ({ x: 100 * u }), {
        writes: ['x'],
        state: () => ({ f: () => {} }),
        velocity: () => ({ x: 100 }),
      }),
      subjects: [a],
    });
    frame(m, 0, a);
    expect(h.read(a, 500)).toEqual({ value: 50, velocity: 100 });
  });
});

it.each([undefined, 10])('reads a fresh first-probe weight on the step grid %s', (stepMs) => {
  const a = { id: 'a' };
  const m = mix<Part, Pose>(K, { lanes: false, stepMs });
  m.sync(0);
  const h = m.cue({
    patch: patch<Part, Pose>(1000, (_u, _subject, setting) => ({ x: setting.weight }), {
      writes: ['x'],
      step: () => {},
      velocity: () => ({ x: 0 }),
    }),
    catchUp: 'fresh',
    weight: (_subject, setting) => Number(setting.dt > 0),
  });
  m.sync(100);
  expect(h.read(a, 0)?.value).toBe(0);
  m.probe(a);
  expect(h.weightOf(a)).toBe(0);
});

it('reads live tagged velocity without a projected push', () => {
  const m = mix<Part, Pose>(K, { lanes: false, history: { ms: 1000, tape: createHistory } });
  const a = { id: 'a' };
  const spring = m.cue({ patch: flung(0), subjects: [a], tags: ['move'] });
  m.cue({
    patch: patch<Part, Pose>(
      500,
      () => ({
        y: m.velocity(a, { tag: 'move', channel: 'x' }) as number,
      }),
      { writes: ['y'] },
    ),
  });
  frame(m, 0, a);
  frame(m, 50, a);
  frame(m, 100, a);
  spring.push(a, 500, 0);
  m.sync(150);
  m.seek(50);
  m.probe(a);
  const live = m.velocity(a, { tag: 'move', channel: 'x' });
  expect(m.project(150).probe(a).y).toBe(live);
});

it.each(['move', 'other'])('refuses recursive velocity through %s and releases the read', (tag) => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const a = { id: 'a' };
  let recurse = false;
  const asks = (tag: string) =>
    patch<Part, Pose>(
      100,
      (phase) => {
        if (recurse) m.velocity(a, { tag, channel: 'x' });
        return { x: phase };
      },
      { writes: ['x'], velocity: () => ({ x: 1 }) },
    );
  m.cue({ patch: asks(tag), tags: ['move'] });
  m.cue({ patch: asks('move'), tags: ['other'] });
  frame(m, 0, a);
  frame(m, 20, a);
  recurse = true;
  expect(() => m.velocity(a, { tag: 'move', channel: 'x' })).toThrow(
    'blits: recursive velocity read',
  );
  recurse = false;
  expect(m.velocity(a, { tag: 'move', channel: 'x' })).toBe(1);
});
