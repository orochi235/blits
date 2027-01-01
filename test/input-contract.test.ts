import { runInNewContext } from 'node:vm';
import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import type { Mixer } from '../src/engine/mix/mixer.js';
import { track } from '../src/fling.js';
import { shaderPatch } from '../src/gpu/shader-patch.js';
import {
  angle,
  curve,
  fold,
  gate,
  glide,
  keys,
  kit,
  lag,
  last,
  level,
  max,
  mean,
  min,
  mix,
  mul,
  norm,
  overlay,
  patch,
  quat,
  remapLength,
  scale,
  slew,
  solveSpring,
  sourceAt,
  spring,
  sum,
  ticker,
  transport,
  tween,
  vec,
  watched,
  wave,
} from '../src/index.js';
import { play } from '../src/show.js';
import type { Anchor, Channel, Kit, Resting } from '../src/types.js';
import { motionOf } from '../src/values/motion/motion.js';
import { memoryStore } from './store.js';

// Numbers are refused where they are given, never each frame (docs/decisions.md, Behavior): one row
// per constructor and option refused, with the message it throws.

type Part = { id: string };
type Pose = { x: number };
const K = kit<Pose>({ x: sum() });
const writes = { writes: ['x'] as const };
const fn = () => ({ x: 1 });
const one = patch<Part, Pose>(100, fn, writes);
const input = () => 0;
const cue = (spec: Record<string, unknown>) => () =>
  mix<Part, Pose>(K).cue({ patch: one, ...spec } as never);

const rows: [string, () => unknown, string][] = [
  [
    'patch duration NaN',
    () => patch(Number.NaN, fn, writes),
    'patch duration must be 0 or more, got NaN',
  ],
  [
    'patch duration below 0',
    () => patch(-1, fn, writes),
    'patch duration must be 0 or more, got -1',
  ],
  ['keys duration below 0', () => keys(-1, []), 'keys duration must be 0 or more, got -1'],
  [
    'keys stop past 1',
    () =>
      keys(100, [
        { at: 0, delta: { x: 0 } },
        { at: 1.5, delta: { x: 1 } },
      ]),
    'keys stops[1].at must be from 0 to 1, got 1.5',
  ],
  [
    'keys stop NaN',
    () => keys(100, [{ at: Number.NaN, delta: { x: 0 } }]),
    'keys stops[0].at must be from 0 to 1, got NaN',
  ],
  [
    'wave duration NaN',
    () => wave(Number.NaN, { depth: { x: 1 } }),
    'wave duration must be 0 or more, got NaN',
  ],
  [
    'wave cycles',
    () => wave(100, { cycles: Number.POSITIVE_INFINITY, depth: { x: 1 } }),
    'wave cycles must be finite, got Infinity',
  ],
  [
    'wave phase',
    () => wave(100, { phase: 2, depth: { x: 1 } }),
    'wave phase must be from 0 to 1, got 2',
  ],
  [
    'wave depth',
    () => wave<Part, Pose>(100, { depth: { x: Number.NaN } }),
    'wave depth.x must be finite, got NaN',
  ],
  ['slew riseMs', () => slew(input, { riseMs: -1 }), 'slew riseMs must be 0 or more, got -1'],
  [
    'slew fallMs',
    () => slew(input, { fallMs: Number.NaN }),
    'slew fallMs must be 0 or more, got NaN',
  ],
  ['slew from', () => slew(input, { from: Number.NaN }), 'slew from must be finite, got NaN'],
  ['lag riseMs', () => lag(input, { riseMs: Number.NaN }), 'lag riseMs must be 0 or more, got NaN'],
  ['lag floor', () => lag(input, { floor: -1 }), 'lag floor must be 0 or more, got -1'],
  [
    'lag from',
    () => lag(input, { from: Number.POSITIVE_INFINITY }),
    'lag from must be finite, got Infinity',
  ],
  ['gate on NaN', () => gate(input, Number.NaN), 'gate band.on must be a number, got NaN'],
  [
    'gate off above on',
    () => gate(input, { on: 0.4, off: 0.6 }),
    'gate band.off must be a number no more than band.on (0.4), got 0.6',
  ],
  ['level initial', () => level(Number.NaN), 'level initial must be finite, got NaN'],
  ['scale from', () => scale(input, Number.NaN, 1), 'scale from must be finite, got NaN'],
  [
    'scale to',
    () => scale(input, 0, Number.POSITIVE_INFINITY),
    'scale to must be finite, got Infinity',
  ],
  [
    'min bounds reversed',
    () => min({ bounds: [1, 0] }),
    'min bounds[1] must be a number no less than bounds[0] (1), got 0',
  ],
  [
    'norm bounds min NaN',
    () => norm({ bounds: [Number.NaN, 1] }),
    'norm bounds[0] must be a number, got NaN',
  ],
  [
    'sum bounds min NaN',
    () => sum({ bounds: [Number.NaN, 1] }),
    'sum bounds[0] must be a number, got NaN',
  ],
  [
    'mul bounds reversed',
    () => mul({ bounds: [1, 0] }),
    'mul bounds[1] must be a number no less than bounds[0] (1), got 0',
  ],
  [
    'max bounds max NaN',
    () => max({ bounds: [0, Number.NaN] }),
    'max bounds[1] must be a number no less than bounds[0] (0), got NaN',
  ],
  [
    'spring mass',
    () => spring<Part, Pose>('x', { to: 0, mass: 0 }),
    'spring mass must be finite and above 0, got 0',
  ],
  [
    'spring stiffness',
    () => spring<Part, Pose>('x', { to: 0, stiffness: -1 }),
    'spring stiffness must be finite and 0 or more, got -1',
  ],
  [
    'spring stiffness NaN',
    () => spring<Part, Pose>('x', { to: 0, stiffness: Number.NaN }),
    'spring stiffness must be finite and 0 or more, got NaN',
  ],
  [
    'spring damping',
    () => spring<Part, Pose>('x', { to: 0, damping: Number.POSITIVE_INFINITY }),
    'spring damping must be finite and 0 or more, got Infinity',
  ],
  [
    'spring settle',
    () => spring<Part, Pose>('x', { to: 0, settle: -1 }),
    'spring settle must be finite and 0 or more, got -1',
  ],
  [
    'solveSpring mass',
    () => solveSpring({ to: [0], mass: 0 }),
    'solveSpring mass must be finite and above 0, got 0',
  ],
  [
    'glide ms',
    () => glide<Part, Pose>('x', { from: 0, ms: 0 }),
    'glide ms must be finite and above 0, got 0',
  ],
  [
    'glide ms NaN',
    () => glide<Part, Pose>('x', { from: 0, ms: Number.NaN }),
    'glide ms must be finite and above 0, got NaN',
  ],
  [
    'glide stiffness',
    () => glide<Part, Pose>('x', { from: 0, stiffness: 0 }),
    'glide stiffness must be finite and above 0, got 0',
  ],
  [
    'glide edge reflect',
    () => glide<Part, Pose>('x', { from: 0, bounds: [0, 1], edge: { reflect: 1.5 } }),
    "glide edge must be 'spring', 'stop' or { reflect: r } with r from 0 to 1, got { reflect: 1.5 }",
  ],
  [
    'tween ms',
    () => tween<Part, Pose>('x', { from: 0, to: 1, ms: Number.POSITIVE_INFINITY }),
    'tween ms must be finite and above 0, got Infinity',
  ],
  [
    'curve steps',
    () => curve({ steps: 2.5 }),
    'curve steps must be a whole number of 1 or more with jump end, got 2.5',
  ],
  [
    'curve steps none',
    () => curve({ steps: 1, jump: 'none' }),
    'curve steps must be a whole number of 2 or more with jump none, got 1',
  ],
  [
    'curve bezier',
    () => curve({ bezier: [1.5, 0, 1, 1] }),
    'curve bezier must be x1 and x2 from 0 to 1 and finite y1 and y2, got [1.5, 0, 1, 1]',
  ],
  [
    'curve linear one point',
    () => curve({ linear: [0] }),
    'curve linear must be two points or more, got [0]',
  ],
  [
    'curve linear point',
    () => curve({ linear: [0, [1, 0.1, 0.2, 0.3] as never] }),
    'curve linear point must be an output and up to two inputs, all finite, got [1,0.1,0.2,0.3]',
  ],
  [
    'cue loop',
    cue({ loop: 1.5 }),
    'cue loop must be true, false or a whole number of passes, got 1.5',
  ],
  ['cue start', cue({ start: Number.NaN }), 'cue start must be a time in ms, got NaN'],
  [
    'cue seek',
    cue({ seek: Number.POSITIVE_INFINITY }),
    'cue seek must be a finite number of ms, got Infinity',
  ],
  [
    'cue stepMs',
    cue({ stepMs: -1 }),
    'cue stepMs must be a finite number of ms, 0 or more, got -1',
  ],
  ['cue rate', cue({ rate: Number.NaN }), "a voice's rate is a finite number, not NaN"],
  [
    'cue weight',
    cue({ weight: Number.POSITIVE_INFINITY }),
    "a voice's weight is a finite number, not Infinity",
  ],
  ['cue fade in', cue({ fade: { in: -1 } }), 'a ramp takes a finite time of 0 or more, not -1'],
  [
    'cue fade out',
    cue({ fade: { out: Number.NaN } }),
    'a ramp takes a finite time of 0 or more, not NaN',
  ],
  [
    'cue anchor',
    cue({ anchor: { start: Number.NaN } }),
    "a placement's start is a time in ms or an anchor, not NaN",
  ],
  ['angle turn', () => angle({ turn: 0 }), 'an angle takes a finite positive turn'],
  [
    'ticker fps',
    () => ticker({ fps: Number.POSITIVE_INFINITY }),
    "a ticker's fps is a finite number above 0, not Infinity",
  ],
  [
    'track ms',
    () => track({ ms: 0 }),
    'a track takes a positive, finite ms and a stop of 0 or more',
  ],
  [
    'remap length 0 over a window that moves',
    cue({ remap: { window: [20, 60], length: 0 } }),
    "a remap's length of 0 is only for a window of one time, which it holds, not [20, 60]",
  ],
  [
    'remap length 0 over a backward window, in sourceAt',
    () => sourceAt({ window: [60, 20], length: 0 }, 0, 100),
    "a remap's length of 0 is only for a window of one time, which it holds, not [60, 20]",
  ],
  [
    'remap length 0 over the whole pass, in remapLength',
    () => remapLength({ length: 0 }, 100),
    "a remap's length of 0 is only for a window of one time, which it holds, not [0, 100]",
  ],
  ['track axes', () => track({ axes: 0 }), 'a track takes a whole number of axes, 1 or more'],
];

function thrown(make: () => unknown): unknown {
  try {
    make();
  } catch (e) {
    return e;
  }
  return undefined;
}

describe('a number out of range is refused where it is given', () => {
  it.each(rows)('%s', (_, make, message) => {
    const e = thrown(make);
    expect(e).toBeInstanceOf(RangeError);
    expect((e as Error).message).toBe(`blits: ${message}`);
  });
});

it('requires kit channels to be own properties without calling inherited getters', () => {
  class Inherited {
    get x(): ReturnType<typeof sum> {
      throw new Error('getter called');
    }
  }
  expect(() => kit<{ x: number }>(new Inherited())).toThrow(/channel "x" must be an own property/);
  expect(() => mix(new Inherited())).toThrow(/channel "x" must be an own property/);
  class Own {
    x = sum();
    helper() {
      return this.x;
    }
  }
  expect(kit<{ x: number }>(new Own()).x).toBeDefined();
  const foreign = runInNewContext('({ x: channel })', { channel: sum() }) as {
    x: ReturnType<typeof sum>;
  };
  expect(kit<{ x: number }>(foreign)).toBe(foreign);
});

it('accepts readable declared fields on a callable host', () => {
  const host = Object.assign(() => 0, { gain: 0.5 });
  const m = mix<Part, Pose, typeof host>(K, { host });
  m.cue({
    patch: patch<Part, Pose, void, typeof host>(
      0,
      (_phase, _subject, setting) => ({ x: setting.host.gain }),
      { writes: ['x'], reads: ['gain'] },
    ),
  });
  m.sync(0);
  expect(m.probe({ id: 'a' }).x).toBe(0.5);
});

it('refuses a shared angle cue that would rewrite existing linear motion runs', () => {
  const line = mix<Part, Pose>(K);
  const turn = mix<Part, Pose>(kit({ x: angle() }));
  const part = { id: 'a' };
  const moving = tween<Part, Pose>('x', { from: 350, to: 10, ms: 100, ease: 'linear' });
  line.cue({ patch: moving });
  line.sync(0);
  expect(line.probe(part).x).toBe(350);
  expect(() => turn.cue({ patch: moving })).toThrow(/different turns or motion space/);
  line.sync(50);
  expect(line.probe(part).x).toBeCloseTo(180);
});

it('refuses a shared motion cue on a channel of other arithmetic while a voice plays it unread', () => {
  const part = { id: 'a' };
  const kits = {
    line: () => K,
    turn: () => kit<Pose>({ x: angle() }),
    bare: () => kit<{ x?: number }>({ x: last<number>() }) as unknown as typeof K,
  };
  const lines = ['line', 'bare'];
  for (const first of ['line', 'turn', 'bare'] as const)
    for (const second of ['line', 'turn', 'bare'] as const) {
      const moving = tween<Part, Pose>('x', { from: 350, to: 10, ms: 100, ease: 'linear' });
      const a = mix<Part, Pose>(kits[first]());
      a.sync(0);
      const h = a.cue({ patch: moving });
      const cue = () => mix<Part, Pose>(kits[second]()).cue({ patch: moving });
      if (first === second || (lines.includes(first) && lines.includes(second)))
        expect(cue).not.toThrow();
      else {
        expect(cue).toThrow(/different turns or motion space/);
        a.probe(part);
        a.sync(50);
        expect(a.probe(part).x).toBeCloseTo(first === 'turn' ? 0 : 180);
        // Once its voice has left and it holds no run, it moves to the other.
        a.drop(part);
        h.fade({ over: 0 });
        a.sync(60);
        const b = mix<Part, Pose>(kits[second]());
        b.sync(0);
        b.cue({ patch: moving });
        b.probe(part);
        b.sync(50);
        expect(b.probe(part).x).toBeCloseTo(second === 'turn' ? 0 : 180);
      }
    }
});

describe('two voices that replace, on one motion patch', () => {
  const a = { id: 'a' };
  const b = { id: 'b' };
  const still = () => spring<Part, Pose>('x', { from: 0, to: 0 });
  const flung = () => glide<Part, Pose>('x', { from: 0, velocity: 300 });
  /** A mix with a glide tagged `k` moving on both subjects. */
  const moving = () => {
    const m = mix<Part, Pose>(K, { history: { ms: 5000, tape: createHistory } });
    m.sync(0);
    m.cue({ patch: flung(), subjects: [a, b], tags: ['k'] });
    m.probe(a);
    m.probe(b);
    return m;
  };
  const told = /give each a patch of its own/;
  const over = (patch: ReturnType<typeof still>, tag: string, s = a) => ({
    patch,
    subjects: [s],
    replaces: tag,
    duration: 100,
  });

  it.each([
    ['k', 'none'],
    ['none', 'k'],
  ])('are refused in one arc on a subject either takes a velocity on: %s, %s', (first, second) => {
    const m = moving();
    const patch = still();
    expect(() => m.arc({ enter: [over(patch, first), over(patch, second)] })).toThrow(told);
    expect([m.voices().length, m.voices('k')[0]?.state]).toEqual([1, 'live']);
    expect(motionOf<Part>(patch)?.loanFor(a)).toBeUndefined();
  });

  it.each([
    ['k', 'none'],
    ['none', 'k'],
  ])('are refused in two cues: %s, %s', (first, second) => {
    const m = moving();
    const patch = still();
    const kept = m.cue(over(patch, first));
    expect(() => m.cue(over(patch, second))).toThrow(told);
    m.probe(a);
    expect(kept.read(a, 0)?.velocity).toBeCloseTo(first === 'k' ? 300 : 0, 6);
  });

  it('are refused on two mixes', () => {
    const patch = still();
    moving().cue(over(patch, 'k'));
    const other = moving();
    expect(() => other.cue(over(patch, 'none'))).toThrow(told);
  });

  it('are taken on two subjects, where neither took a velocity, and where the first has left', () => {
    const m = moving();
    const patch = still();
    const first = m.cue(over(patch, 'k'));
    m.cue(over(patch, 'k', b));
    first.fade({ over: 0 });
    m.sync(16);
    m.cue(over(patch, 'none'));
    const none = still();
    m.cue(over(none, 'none'));
    m.cue(over(none, 'none'));
    const taken = m.voices().length;
    m.sync(32);
    m.seek(0);
    m.sync(48);
    m.sync(64);
    expect(m.voices().length).toBe(taken);
  });
});

it('refuses a channel whose scale could never run, having no rest to fade toward', () => {
  type Loose = { x?: number; v?: number[] };
  const scaled = { ...last<number>(), scale: (v: number, w: number) => v * w };
  const x = /channel x has a scale but no rest to fade toward/;
  const loose = kit<Loose>({ x: scaled, v: last<number[]>() });
  const one = patch<Part, Loose>(0, () => ({ x: 1 }), { writes: ['x'] });
  expect(() => mix<Part, Loose>(loose).cue({ patch: one })).toThrow(x);
  expect(() => fold(loose, [{ x: 1 }], [0.5])).toThrow(x);
  for (const v of [vec(2, scaled), vec([scaled, sum()]), vec([scaled, last<number>()])]) {
    const wide = kit<Loose>({ x: last<number>(), v });
    const make = () => fold(wide, [{ v: [1, 2] }], [0.5]);
    if (v.scale === undefined) expect(make).not.toThrow();
    else expect(make).toThrow(/channel v has a scale but no rest/);
  }
  // Stock channels with no rest have no scale, and a bare color rule says what it is for.
  for (const v of [last<number[]>(), vec(2, last<number>()), vec([sum(), last<number>()])])
    expect(v.scale).toBeUndefined();
  for (const rule of [overlay(), { ...overlay({ layers: 2 }) }]) {
    const refusal = 'overlay() is a rule for color() or ink()';
    // @ts-expect-error: the rule's type keeps it out of a kit as well.
    expect(() => kit<Loose>({ x: rule, v: last<number[]>() })).toThrow(refusal);
    // @ts-expect-error: the rule's type keeps it out of a vec.
    expect(() => vec(2, rule)).toThrow(refusal);
    // @ts-expect-error: the rule cannot be a member of a vec.
    expect(() => vec([sum(), rule])).toThrow(refusal);
  }
});

it('refuses an anchor that lists no anchors, on any side and nested, leaving nothing playing', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  for (const form of ['all', 'any'] as const) {
    const none = { [form]: [] } as unknown as Anchor;
    for (const side of ['start', 'in', 'out', 'end'] as const)
      for (const at of [none, { all: [{ after: 'x' }, none] }])
        expect(() => m.cue({ patch: one, anchor: { [side]: at } })).toThrow(
          `blits: ${side}: an anchor with ${form} lists no anchors`,
        );
    expect(() => m.blend([one, one], () => 0, { anchor: { start: none } })).toThrow(/no anchors/);
    expect(() => m.arc({ active: { patch: one }, anchor: { start: none } })).toThrow(/no anchors/);
    const span = m.span({ duration: 100 });
    expect(() => m.cue({ owner: span, patch: one, earliest: none })).toThrow(
      `blits: earliest: an anchor with ${form} lists no anchors`,
    );
    span.fade({ over: 0 });
    const show = { cues: [{ kind: 'one' }, { kind: 'one', start: none }] };
    expect(() => play(m, show, { one: () => one })).toThrow(/no anchors/);
  }
  expect(m.voices()).toEqual([]);
});

it('refuses a shader helper named as one of its tables', () => {
  const make = (helpers: string, wgsl: string) => () =>
    shaderPatch<unknown, { v: number }, Record<never, never>, 'grid'>(1, {
      wgsl,
      helpers,
      tables: { grid: { width: 1, height: 1 } },
      at: () => ({ v: 0 }),
      writes: ['v'],
    });
  const clash = /helpers declare table_grid, which its table grid takes/;
  expect(make('fn table_grid() -> f32 { return 1.0; }', 'out.v = table_grid();')).toThrow(clash);
  expect(
    make('fn table_grid(x: f32, y: f32) -> f32 { return x + y; }', 'out.v = table_grid(0.0, 0.0);'),
  ).toThrow(clash);
  expect(make('const table_grid = 1.0;', 'out.v = 0.0;')).toThrow(clash);
});

it('refuses handles on a channel whose stops are not one length, naming the stop', () => {
  type P = { p: number[] };
  const curved = [
    { at: 0, delta: { p: [0, 0] }, handles: { p: { out: [0, 5] } } },
    { at: 0.5, delta: { p: [10, 10] } },
    { at: 1, delta: { p: [1, 2, 3] } },
  ];
  const says = 'keys stops give handles for "p", but stops[2] holds no array of 2 numbers there';
  expect(() => keys<Part, P>(100, curved)).toThrow(says);
  const fits = keys<Part, P>(100, curved.slice(0, 2));
  expect(() =>
    mix<Part, P>(kit<P>({ p: vec([sum(), sum()]) })).cue({ patch: { ...fits, keys: curved } }),
  ).toThrow(says);
  expect(() => keys<Part, P>(100, curved.slice(0, 1))).not.toThrow();
  // A pace applies only to the tracks it can.
  const plain = curved.map(({ at, delta }) => ({ at, delta }));
  expect(() => keys<Part, P>(100, plain, { pace: 'path' })).not.toThrow();
});

it('refuses a delay for a face channel other than the one the track it follows has', () => {
  type P = { p: number[]; r: number };
  const stops = [
    { at: 0, delta: { p: [0, 0] } },
    { at: 1, delta: { p: [10, 0] } },
  ];
  const face = { channel: 'r', along: 'p' } as const;
  const faced = (delayBy?: (c: 'p' | 'r') => number) =>
    keys<Part, P>(1000, stops, { face, delayBy });
  const says = 'keys delayBy gives r 800 ms, but face turns it with p, which waits 0';
  expect(() => faced((c) => (c === 'r' ? 800 : 0))).toThrow(says);
  const copy = { ...faced(), delayBy: (c: 'p' | 'r') => (c === 'r' ? 800 : 0) };
  expect(() =>
    mix<Part, P>(kit<P>({ p: vec([sum(), sum()]), r: sum() })).cue({ patch: copy }),
  ).toThrow(says);
  // The same delay for every channel, or none for this one, is the one it takes.
  expect(() => faced(() => 800)).not.toThrow();
  expect(() => faced((c) => (c === 'p' ? 800 : 0))).not.toThrow();
});

it('refuses distinct kit channels after stock arithmetic changes', () => {
  const pairs: [Channel<number>, Channel<number>][] = [
    [Object.assign(sum(), { merge: Math.max }), sum()],
    [Object.assign(sum(), { lerp: Math.max }), sum()],
    [Object.assign(mean(), { lerp: Math.max }), mean()],
    [Object.assign(sum(), { rest: -100 }), sum()],
    [Object.assign(sum(), { equals: () => true }), sum()],
  ];
  const axis = sum();
  const vector = vec(1, axis);
  axis.merge = Math.max;
  const verify = <V>(changed: Channel<V>, stock: Channel<V>) => {
    type P = { v?: V };
    for (const [wanted, here] of [
      [changed, stock],
      [stock, changed],
    ] as const) {
      const authored = patch<Part, P>(0, () => ({}), {
        writes: ['v'],
        kit: { v: wanted as Resting<Exclude<V, undefined>> },
      });
      const m = mix<Part, P>({ v: here } as Kit<P>);
      expect(() => m.cue({ patch: authored })).toThrow(/written for/);
    }
  };
  for (const [changed, stock] of pairs) verify(changed, stock);
  verify(vector, vec(1, sum()));
  const member = sum();
  const packed = vec(2, member);
  member.rest = 2;
  verify(packed, vec(2, sum()));
  const replaced = vec(2, sum());
  replaced.rest = [1, 2];
  verify(replaced, vec(2, sum()));
  const mutated = vec(2, sum());
  if (mutated.rest !== undefined) mutated.rest[1] = 2;
  verify(mutated, vec(2, sum()));
});

it('refuses a replacement whole when removing its span child makes fit throw', () => {
  const m = mix<Part, Pose>(K);
  const subject = { id: 'a' };
  let refuseFit = false;
  const owner = m.span({
    duration: 500,
    order: 'together',
    fit: (_span, _children, plan) => {
      if (refuseFit) throw new Error('cannot fit survivors');
      return plan;
    },
  });
  m.sync(0);
  const donor = m.cue({
    patch: patch<Part, Pose>(500, () => ({ x: 2 }), { writes: ['x'] }),
    owner,
    subjects: [subject],
    tags: ['donor'],
  });
  m.cue({ patch: patch<Part, Pose>(500, () => ({ x: 1 }), { writes: ['x'] }), owner });
  m.sync(50);
  const before = m.voices().length;
  const replacement = spring<Part, Pose>('x', { from: 0, to: 0 });
  refuseFit = true;
  expect(() => m.cue({ patch: replacement, subjects: [subject], replaces: 'donor' })).toThrow(
    /cannot fit survivors/,
  );
  expect(donor.state).toBe('live');
  expect(m.voices().length).toBe(before);
  expect(motionOf<Part>(replacement)?.loanFor(subject)).toBeUndefined();
  m.close();
});

it('refuses new subscriptions on a dropped mix', () => {
  const t = transport();
  const m = mix(kit<{ x: number }>({ x: sum() }), { transport: t });
  const offSeek = m.onSeek(() => {});
  const offWake = m.onWake(() => {});
  t.drop(m);
  expect(() => m.onSeek(() => {})).toThrow(/dropped from its transport/);
  expect(() => m.onWake(() => {})).toThrow(/dropped from its transport/);
  expect(offSeek).not.toThrow();
  expect(offWake).not.toThrow();
});

it('refuses a handle on a stop that does not key its channel', () => {
  expect(() =>
    keys<unknown, { p: number[]; alpha: number }>(100, [
      { at: 0, delta: { p: [0, 0] } },
      { at: 0.5, delta: { alpha: 0.5 }, handles: { p: { out: [0, 5] } } },
      { at: 1, delta: { p: [1, 1] } },
    ]),
  ).toThrow(/stops\[1\].*p/);
});

it('refuses handles on a quaternion channel at cue', () => {
  type Pose = { q: number[] };
  const m = mix<Part, Pose>(kit<Pose>({ q: quat() }));
  const p = keys<Part, Pose>(100, [
    { at: 0, delta: { q: [0, 0, 0, 1] }, handles: { q: { out: [0, 1, 0, 0] } } },
    { at: 1, delta: { q: [0, 0, 1, 0] } },
  ]);
  expect(() => m.cue({ patch: p })).toThrow(/handles for "q".*plain path/);
});

it('refuses a paging store as the history default for independent clocks', () => {
  const registry = watched();
  const history = {
    ms: 100,
    store: {
      page() {},
      cut() {},
      async load() {
        return [];
      },
    },
  };
  try {
    expect(() => Reflect.set(registry, 'history', history)).toThrow(/one clock/);
  } finally {
    registry.history = undefined;
  }
});

it('refuses a direct read of a subject field outside a shader patch’s declarations', () => {
  expect(() =>
    shaderPatch<{ x: number; y: number }, { v: number }>(1, {
      fields: { x: 'f32' },
      wgsl: 'out.v = (subject).y;',
      at: (_phase, subject) => ({ v: subject.y }),
      writes: ['v'],
    }),
  ).toThrow(/subject field y is not declared/);
});

it.each([100, 200])('uses the next cutoff when checking an anchor cycle (mark at %i)', (at) => {
  const m = mix<object, { x: number }>(kit({ x: sum() }), {
    history: { ms: 1000, tape: createHistory },
  });
  const hold = patch<object, { x: number }>(100, () => ({ x: 1 }), { writes: ['x'] });
  m.sync(0);
  m.announce('beat', { at });
  m.sync(150);
  const lead = m.cue({
    patch: hold,
    name: 'lead',
    anchor: { start: { with: { name: 'beat', resolver: 'next' } } },
  });
  const cue = () => m.cue({ patch: hold, name: 'beat', anchor: { start: { with: 'lead' } } });
  if (at < 150) expect(cue).toThrow(/placement waits on itself/);
  else {
    const follower = cue();
    m.sync(210);
    expect([lead.state, follower.state]).toEqual(['live', 'live']);
  }
});

it.each([false, true])(
  'lets a next anchor follow a namesake that left after a start in the past (numeric anchor: %s)',
  (anchored) => {
    const m = mix<object, { x: number }>(kit({ x: sum() }), {
      history: { ms: 5, every: 1, tape: createHistory, store: memoryStore() },
    });
    const hold = patch<object, { x: number }>(10, () => ({ x: 1 }), { writes: ['x'] });
    m.sync(0);
    m.cue({ patch: hold, start: 10, name: 'source' });
    for (const t of [10, 20, 30, 40, 50]) m.sync(t);
    const out = { of: { name: 'source', resolver: 'next' as const }, mark: 'end' as const };
    const cue = (start: number) =>
      m.cue({
        patch: hold,
        loop: true,
        name: 'source',
        ...(anchored ? { anchor: { start, out } } : { start, anchor: { out } }),
      });
    expect(() => cue(25)).toThrow(/placement waits on itself/);
    expect(() => cue(15)).not.toThrow();
  },
);

it('accepts a cycle broken by a next announcement its pending anchor still holds', () => {
  const m = mix<object, { x: number }>(kit({ x: sum() }));
  const hold = patch<object, { x: number }>(100, () => ({ x: 1 }), { writes: ['x'] });
  m.sync(0);
  m.announce('beat', { at: 100 });
  const lead = m.cue({
    patch: hold,
    name: 'lead',
    anchor: { start: { with: { name: 'beat', resolver: 'next' }, by: 100 } },
  });
  m.sync(150);
  const follower = m.cue({ patch: hold, name: 'beat', anchor: { start: { with: 'lead' } } });
  m.sync(210);
  expect([lead.state, follower.state]).toEqual(['live', 'live']);
});

it('refuses a stock min patch on a channel whose arithmetic changed', () => {
  const changed = min();
  changed.merge = Math.max;
  const m = mix(kit({ v: changed }));
  const authored = patch(0, () => ({ v: 0.4 }), { writes: ['v'], kit: kit({ v: min() }) });
  expect(() => m.cue({ patch: authored })).toThrow(/custom channel.*written for min/);
  m.close();
});

it('refuses a replacement on an open arc exit that can play after release', () => {
  const m = mix<string, Pose>(K);
  m.sync(0);
  expect(() =>
    m.arc({
      hold: 'open',
      exit: {
        patch: spring<string, Pose>('x', { to: 1 }),
        subjects: ['subject'],
        replaces: 'donor',
        duration: 100,
      },
    }),
  ).toThrow(/starts at its cue/);
});

it('refuses shared mutable data nested in a mutating channel rest', () => {
  const gain = Object.assign(() => {}, { count: 0 });
  const rest = { gain };
  const channel: Resting<typeof rest> = {
    rest,
    merge: (_a, b) => b,
    scale: (v) => v,
    lerp: (_a, b) => b,
    fold: (into) => {
      into.gain.count++;
      return into;
    },
  };
  const channels = kit({ value: channel });
  const p = patch<Part, { value: typeof rest }>(0, () => ({ value: rest }), { writes: ['value'] });
  expect(() => mix<Part, { value: typeof rest }>(channels).cue({ patch: p })).toThrow(
    /give the channel a copy/,
  );
  expect(() => fold(channels, [])).toThrow(/give the channel a copy/);
  channel.copy = ({ gain: callback }) => ({
    gain: Object.assign(() => callback(), { count: callback.count }),
  });
  expect(() => mix<Part, { value: typeof rest }>(channels).cue({ patch: p })).not.toThrow();
  const code = { gain: () => {} };
  expect(() =>
    fold(
      kit({
        value: {
          rest: code,
          merge: (_a, b) => b,
          scale: (v) => v,
          lerp: (_a, b) => b,
          fold: (v) => v,
        },
      }),
      [],
    ),
  ).not.toThrow();
});

describe('a mutating rest is refused wherever in it the shared value is', () => {
  class Held {
    count = 0;
  }
  const checked = (rest: unknown) => () =>
    fold(
      kit<{ value: unknown }>({
        value: { rest, merge: (_a, b) => b, scale: (v) => v, lerp: (_a, b) => b, fold: (v) => v },
      }),
      [],
    );
  const at = Symbol('at');
  it.each<[string, unknown]>([
    ['after primitives in an object', { a: 1, b: 'x', held: new Held() }],
    ['after primitives in an array', [0, 0, new Held()]],
    ['on a field added to an array', Object.assign([0, 0], { held: new Held() })],
    ['under a symbol on an object', { a: 1, [at]: new Held() }],
    ['under a symbol on an array', Object.assign([0, 0], { [at]: new Held() })],
    ['in a list two deep', { a: 1, list: [0, { held: new Held() }] }],
    [
      'behind a getter',
      Object.defineProperty({ a: 1 }, 'held', { get: () => new Held(), enumerable: true }),
    ],
  ])('refuses one %s', (_, rest) => {
    expect(checked(rest)).toThrow(/give the channel a copy/);
  });
  it.each<[string, unknown]>([
    ['numbers in an array', [0, 0, 0]],
    ['primitives in an object', { a: 1, b: 'x', c: null }],
    ['a primitive under a symbol', { a: 1, [at]: 2 }],
    ['a list two deep', { a: 1, list: [0, { b: 2 }] }],
    ['a typed array', new Float32Array(3)],
    [
      'a field only a non-enumerable key holds',
      Object.defineProperty({ a: 1 }, 'held', { value: new Held() }),
    ],
  ])('takes %s', (_, rest) => {
    expect(checked(rest)).not.toThrow();
  });
});

it('refuses an own hidden handle without a value in a replacement stop list', () => {
  type Pose = { x: number[]; y: number[] };
  const delta = { x: [0, 0] };
  const p = keys<null, Pose>(100, [{ at: 0, delta }]);
  const handles = Object.defineProperty({}, 'y', { value: { out: [0, 1] } });
  const replaced = { ...p, keys: [{ at: 0, delta, handles }] };
  expect(() => replaced.at(0, null, {} as never)).toThrow(/without a value/);
  const m = mix<null, Pose>(kit({ x: vec(2, sum()), y: vec(2, sum()) }));
  expect(() => m.cue({ patch: replaced })).toThrow(/without a value/);
});

it.each(['seek', 'reverse', 'tape'] as const)(
  'refuses a member grid incompatible with a future transport grid after %s',
  (move) => {
    const t = transport(move === 'tape' ? { history: { ms: 10_000, tape: createHistory } } : {});
    t.sync(0);
    t.sync(200);
    t.grid = 100;
    t.sync(250);
    if (move === 'reverse') {
      t.rate = -1;
      t.sync(400);
      t.rate = 1;
    } else t.seek(100);
    expect(t.grid).toBe(0);
    expect(() => mix(K, { transport: t, grid: 50 })).toThrow(/asks for a grid/);
    const member = mix(K, { transport: t, grid: 100 });
    if (move !== 'tape') {
      expect(() => {
        member.grid = 50;
      }).toThrow(/asks for a grid/);
    }
  },
);

it.each(['together', 'queue'] as const)('refuses a cycle through span floors under %s', (order) => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.span({ duration: 1000, order });
  m.cue({ owner, patch: one, name: 'A', earliest: { with: 'B' } });
  expect(() => m.cue({ owner, patch: one, name: 'B', earliest: { with: 'A' } })).toThrow(/itself/);
});

it.each([false, true])('refuses a cycle through an owner’s opening, nested %s', (nested) => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const top = m.owns({ anchor: { start: { with: { score: 's', name: 'child' } } } });
  const owner = nested ? m.owns({ owner: top, start: 10 }) : top;
  expect(() => m.cue({ owner, score: 's', name: 'child', patch: one, start: 50 })).toThrow(
    /itself/,
  );
});

it('refuses a child waiting for its owner’s coast even with a fixed out', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({ name: 'group', score: 's', anchor: { out: 1000 } });
  expect(() =>
    m.cue({
      owner,
      patch: one,
      anchor: { start: { of: { name: 'group', score: 's' }, mark: 'coast' } },
    }),
  ).toThrow(/itself/);
});

it.each([false, true])('refuses a contradictory in and out placement, swapped %s', (swapped) => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const a = {
    patch: one,
    name: 'A',
    loop: true,
    fade: { in: 100 },
    anchor: { out: { with: 'B', by: -50 } },
  } as const;
  const b = { patch: one, name: 'B', anchor: { start: { of: 'A', mark: 'in' } } } as const;
  m.cue(swapped ? b : a);
  expect(() => m.cue(swapped ? a : b)).toThrow(/itself/);
});

it('refuses a start that keeps pushing the out it needs later', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  m.cue({ patch: one, name: 'A', loop: true, anchor: { start: { with: 'B' }, out: 500 } });
  expect(() =>
    m.cue({ patch: one, name: 'B', anchor: { start: { of: 'A', mark: 'out', by: 50 } } }),
  ).toThrow(/itself/);
});

it('refuses a blend member that closes a cycle through its owner’s start', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({ anchor: { start: { with: { score: 's', name: 'child' } } } });
  expect(() =>
    m.blend([{ patch: one, name: 'child' }, one], () => 0, { owner, score: 's' }),
  ).toThrow(/itself/);
});

it('refuses a child whose rank puts it behind a span floor waiting for it', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.span({ duration: 1000, order: 'queue' });
  m.cue({ owner, patch: one, name: 'A', earliest: { with: 'B' } });
  expect(() => m.cue({ owner, patch: one, name: 'B' })).toThrow(/itself/);
});

it('refuses an out that would cut off the coast its target needs', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  m.cue({ patch: one, name: 'A', freeze: 'after', anchor: { out: { with: 'B' } } });
  expect(() =>
    m.cue({ patch: one, name: 'B', anchor: { start: { of: 'A', mark: 'coast', by: -50 } } }),
  ).toThrow(/itself/);
});

it('refuses an end at an inner mark that determines it', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  m.cue({ patch: one, name: 'A', marks: { hit: 50 }, anchor: { out: { with: 'B' } } });
  expect(() =>
    m.cue({ patch: one, name: 'B', anchor: { start: { of: 'A', mark: 'hit' } } }),
  ).toThrow(/itself/);
});

it('checks a long queue whose voices follow one another without walking every way through', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.span({ duration: 1000, order: 'queue' });
  for (let i = 0; i < 40; i++)
    m.cue({
      owner,
      patch: one,
      name: `v${i}`,
      ...(i > 0 && { earliest: { with: `v${i - 1}` } }),
    });
  expect(() =>
    m.cue({ owner, patch: one, name: 'last', rank: -1, earliest: { with: 'v39' } }),
  ).toThrow(/itself/);
});

it('refuses to tick a mix whose clock belongs to a shared transport', () => {
  const clock = transport();
  const member = mix(kit({ x: sum() }), { transport: clock });
  let requests = 0;
  const loop = ticker({ raf: () => ++requests });
  expect(() => loop.add(member)).toThrow(/add.*transport/);
  expect(requests).toBe(0);
  const off = loop.add(clock);
  expect(requests).toBe(1);
  off();
  loop.close();
});

it('refuses a nested span whose first placed fit throws', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const parent = m.span({ name: 'parent' });
  m.sync(200);
  const before = m.marks(0, 1000);
  const lefts: number[] = [];
  expect(() =>
    m.span({
      name: 'nested',
      owner: parent,
      duration: 500,
      earliest: 100,
      fit: ({ left }, _kids, plan) => {
        lefts.push(left);
        if (left < 500) throw new Error('past fit');
        return plan;
      },
    }),
  ).toThrow('past fit');
  expect(m.marks(0, 1000)).toEqual(before);
  expect(lefts).toEqual([400]);
});

it.each([{ start: { all: [] } }, { fade: { in: 100, ou: 200 } }])(
  'checks nested cue data before calling any kind (%o)',
  (fields) => {
    for (const cue of [
      { kind: 'k', ...fields },
      { active: { kind: 'k' }, ...fields },
    ]) {
      const m = mix<Part, Pose>(K);
      m.sync(0);
      let calls = 0;
      const kind = () => {
        calls++;
        return one;
      };
      expect(() => play(m, { cues: [{ kind: 'k' }, cue] }, { k: kind })).toThrow(/cue 1/);
      expect(calls).toBe(0);
      expect(m.voices()).toHaveLength(0);
    }
  },
);

it.each([0, 1, 2])('refuses a patch end with after freeze %i owners up', (depth) => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const kind = () => one;
  let owner = depth > 0 ? m.owns({ freeze: 'both' }) : undefined;
  if (depth > 1) owner = m.owns({ owner });
  if (owner !== undefined) m.cue({ owner, patch: one });
  const spec = owner === undefined ? { freeze: 'after' as const } : { owner };
  expect(() => play(m, { cues: [{ kind: 'k', end: 50 }] }, { k: kind }, spec)).toThrow(
    /cue 0.*takes no end/,
  );
  expect(() =>
    play(m, { cues: [{ kind: 'k', end: 50, freeze: 'before' }] }, { k: kind }, spec),
  ).not.toThrow();
});

it('places motion ends under inherited freeze and refuses an end on a held patch layer', () => {
  const m = mix<Part, Pose>(K);
  const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 100 });
  m.sync(0);
  const spec = { freeze: 'after' } as const;
  const show = { cues: [{ kind: 'k', end: 50 }] };
  expect(() => play(m, show, { k: () => motion }, spec)).not.toThrow();
  expect(() => play(m, show, { k: () => [{ patch: motion }, { patch: one }] }, spec)).toThrow(
    /cue 0.*takes no end/,
  );
});

it.each([false, true])('refuses a promise-returning recorded call (tape %s)', (taped) => {
  const m = mix(kit<{ x: number }>({ x: sum() }), {
    history: taped ? { ms: 1000, tape: createHistory } : undefined,
  });
  m.sync(0);
  expect(() => {
    // @ts-expect-error A recorded call must finish synchronously.
    m.call('async', async () => {
      throw new Error('rejected');
    });
  }).toThrow(/synchronous/);
  expect(() => m.call('sync', () => 1)).not.toThrow();
  expect(() =>
    m.call('outer', () => {
      // @ts-expect-error A nested recorded call must finish synchronously too.
      m.call('async nested', async () => {});
    }),
  ).toThrow(/synchronous/);
});

it('refuses a cue whole when a rehearsed span fit sees a newly discovered stagger', () => {
  const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
  const s = m.span({
    duration: 2000,
    order: 'together',
    fit: (_span, claims, plan) => {
      if (claims.length === 2 && claims.some((c) => c.natural === 450))
        throw new Error('cannot fit stagger');
      return plan;
    },
  });
  m.sync(0);
  m.cue({ owner: s, patch: one, earliest: { with: 'later' } });
  m.cue({ owner: s, patch: patch(300, fn, writes), stagger: () => 150 });
  m.probe({ id: 'a' });
  const before = m.cued.length;
  expect(() => m.cue({ owner: s, patch: one })).toThrow('cannot fit stagger');
  expect(m.cued).toHaveLength(before);
});
