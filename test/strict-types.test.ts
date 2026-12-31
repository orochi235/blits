import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  type ArcSpec,
  affine,
  bind,
  type Channel,
  type Columns,
  color,
  ink,
  type KeyFace,
  type KeyLerps,
  type Kit,
  keys,
  kit,
  last,
  type Mix,
  mean,
  mix,
  multiply,
  type NumberChannel,
  type OrderedRule,
  overlay,
  type Patch,
  patch,
  quat,
  type Resting,
  sum,
  vec,
} from '../src/index.js';
import type { Kind } from '../src/show.js';
import { setting } from '../src/testing.js';

interface Pose {
  x: number;
}
interface Animal {
  name: string;
}
interface Dog extends Animal {
  bark: number;
}

const K = kit<Pose>({ x: sum() });
const dog: Dog = { name: 'rex', bark: 3 };
const cat: Animal = { name: 'tom' };
const isDog = (a: Animal): a is Dog => 'bark' in a;
const barks = patch<Dog, Pose>(100, (_p, d) => ({ x: d.bark }), { writes: ['x'] });
const named = patch<Animal, Pose>(100, (_p, a) => ({ x: a.name.length }), { writes: ['x'] });
const still = patch<unknown, Pose>(100, () => ({ x: 1 }), { writes: ['x'] });
/** Type checks on calls that would throw or do nothing useful if made. */
const unmade = (_check: () => void): void => {};

describe('a kit', () => {
  it('takes an ordered blend mode only through color or ink', () => {
    expectTypeOf(overlay()).toEqualTypeOf<OrderedRule>();
    expectTypeOf(overlay()).not.toExtend<Channel<number>>();
    expectTypeOf(color).toBeCallableWith(overlay());
    expectTypeOf(ink).toBeCallableWith(overlay({ layers: 2 }));
    // The five that fold numbers are channels of them.
    expectTypeOf(multiply()).toEqualTypeOf<Resting<number>>();
    expect(kit<Pose>({ x: multiply() }).x.kind).toBe('multiply');
  });

  it('refuses a channel narrower than the values its pose holds', () => {
    // @ts-expect-error: a sum cannot add the string.
    kit<{ v: number | string }>({ v: sum() });
    // @ts-expect-error: nor where the pose may leave the channel out.
    kit<{ v?: number | string }>({ v: sum() });
    // @ts-expect-error: a kit written out by hand is held to the same.
    const byHand: Kit<{ v: number | string }> = { v: sum() };
    expect(byHand.v.merge(1, 2)).toBe(3);
  });

  it('takes a channel as wide as the pose, or wider', () => {
    const any: Channel<unknown> = { merge: (_a, b) => b, lerp: (_a, b) => b };
    kit<{ v?: number | string }>({ v: last() });
    kit<{ v?: string }>({ v: last() });
    kit<{ v: 'a' | 'b' | undefined }>({ v: last<'a' | 'b'>() as Channel<'a' | 'b'> });
    expectTypeOf(any.merge).toBeFunction();
  });

  it('refuses a channel with no rest where the pose always holds the field', () => {
    const bare: Channel<number> = { merge: (_a, b) => b, lerp: (_a, b) => b };
    const rested: Resting<number> = { ...bare, rest: 0, scale: (v, w) => v * w };
    unmade(() => {
      // @ts-expect-error: a channel typed with no rest may leave the field out.
      kit<{ v: number }>({ v: bare });
      // @ts-expect-error: so may one written inline.
      kit<{ v: number }>({ v: { merge: (_a, b) => b, lerp: (_a, b) => b } });
      // @ts-expect-error: a replacing color has no rest.
      kit<{ v: number[] }>({ v: color(last()) });
      // @ts-expect-error: nor has a replacing ink.
      kit<{ v: number[] }>({ v: ink(last()) });
      // @ts-expect-error: a vec has a rest only where every member has one.
      kit<{ v: number[] }>({ v: vec([sum(), bare]) });
      // @ts-expect-error: and only where the one it repeats has.
      kit<{ v: number[] }>({ v: vec(2, bare) });
    });
    kit<{ v: number }>({ v: rested });
    kit<{ v: number[]; w: number[] }>({ v: vec([sum(), rested]), w: vec(2, rested) });
    kit<{ v: number[]; w: number[] }>({ v: color(), w: ink(overlay()) });
    kit<{ v: number[]; w: number[] }>({ v: vec([sum(), quat()]), w: affine() });
    kit<{ v?: number; w: number | undefined }>({ v: bare, w: last() });
    kit<{ v?: number[] }>({ v: color(last()) });
  });

  it('takes a vector of a set width for a pose of number[]', () => {
    kit<{ p: number[] }>({ p: vec(3, sum()) });
    kit<{ p: readonly number[] }>({ p: vec(3, sum()) });
  });

  it('types an inline channel by its pose', () => {
    kit<{ v: number }>({
      v: {
        rest: 0,
        merge: (a, b) => a + b,
        scale: (v, w) => v * w,
        lerp: (a, b, u) => a + (b - a) * u,
      },
    });
  });

  it('leaves a patch free to write fewer values than its channel takes', () => {
    const m = mix<Animal, Pose>(K);
    const bit: Patch<Animal, { x: 1 | 2 }> = patch<Animal, { x: 1 | 2 }>(100, () => ({ x: 1 }), {
      writes: ['x'],
    });
    unmade(() => m.cue({ patch: bit }));
  });
});

describe('a patch for some of the subjects', () => {
  const made = () => mix<Animal, Pose>(K);

  it('is refused on a voice that reaches them all', () => {
    const m = made();
    unmade(() => {
      // @ts-expect-error: a cat has no bark.
      m.cue({ patch: barks });
      // @ts-expect-error: nor is a cat among the subjects it was written for.
      m.cue({ patch: barks, subjects: [cat] });
      // @ts-expect-error: a plain predicate does not say which type it lets through.
      m.cue({ patch: barks, target: (a) => a.name === 'rex' });
      // @ts-expect-error: a blend's members reach them all too.
      m.blend([barks, still], () => 0);
      // @ts-expect-error: a member given as an object is held to the same.
      m.blend([{ patch: barks }, still], () => 0);
      // @ts-expect-error: a subject bound as an animal may not be a dog.
      bind(m, cat).cue({ patch: barks });
    });
  });

  it('plays where the voice is limited to them', () => {
    const m = made();
    m.cue({ patch: barks, subjects: [dog], weight: (d) => (d.bark > 0 ? 1 : 0) });
    m.cue({ patch: barks, target: isDog });
    m.blend([barks, barks], () => 0, { subjects: [dog] });
    bind(m, dog).cue({ patch: barks });
    m.sync(0);
    expect(m.probe(dog).x).toBe(12);
    expect(m.probe(cat).x).toBe(0);
  });

  it('plays under an owner of the whole mix', () => {
    const m = made();
    const owner = m.owns({});
    m.cue({ patch: barks, subjects: [dog], owner });
    m.sync(0);
    expect(m.probe(dog).x).toBe(3);
  });

  it('needs subjects or a target in an arc part and from a kind', () => {
    // @ts-expect-error: the part reaches every animal.
    const open: ArcSpec<Animal, Pose> = { enter: { patch: barks } };
    // @ts-expect-error: nor is it let in beside a patch that plays for every animal.
    const beside: ArcSpec<Animal, Pose> = { enter: [{ patch: barks }, { patch: still }] };
    // @ts-expect-error: a kind's list is held to the same.
    const listed: Kind<Animal, Pose> = () => [{ patch: barks }, { patch: still }];
    const limited: ArcSpec<Animal, Pose> = {
      enter: [{ patch: barks, subjects: [dog] }, { patch: named }],
      active: { patch: barks, target: isDog },
    };
    // @ts-expect-error: so does a kind's bare patch.
    const bare: Kind<Animal, Pose> = () => barks;
    const kind: Kind<Animal, Pose> = () => ({ patch: barks, target: isDog });
    expect([open, beside, listed, limited, bare, kind]).toHaveLength(6);
  });

  it('is no bar to a patch for more subjects than the mix has', () => {
    const m = mix<Dog, Pose>(K);
    m.cue({ patch: named });
    m.cue({ patch: still });
    m.cue({ patch: patch(100, (_p, d) => ({ x: d.bark }), { writes: ['x'] }) });
    m.sync(0);
    expect(m.probe(dog).x).toBe(7);
  });

  it("reads a spec's type off `cue` as the plain one", () => {
    type Spec = Parameters<Mix<Animal, Pose>['cue']>[0];
    const spec: Spec = { patch: named };
    expect(spec.patch).toBe(named);
  });
});

describe('setting()', () => {
  it('asks for the state and host its type promises', () => {
    unmade(() => {
      // @ts-expect-error: nothing gave the state.
      setting<{ n: number }>({ elapsed: 5 });
      // @ts-expect-error: nor with no fields at all.
      setting<{ n: number }>();
      // @ts-expect-error: nothing gave the host.
      setting<void, { level: number }>({ elapsed: 5 });
    });
    expect(setting<{ n: number }>({ state: { n: 2 } }).state.n).toBe(2);
    expect(setting<void, { level: number }>({ host: { level: 4 } }).host.level).toBe(4);
    expect(setting({ host: { level: 4 } }).host.level).toBe(4);
    expect(setting<{ n: number } | undefined>({}).state).toBeUndefined();
    expect(setting().weight).toBe(1);
  });
});

describe("a keys stop's handles", () => {
  type P = { p: number[]; q: number[] };
  const stops = [
    { at: 0, delta: { p: [0, 0], q: [0, 0] }, handles: { p: { out: [1, 0] } } },
    { at: 1, delta: { p: [1, 1], q: [1, 1] } },
  ];
  const by = (_a: number[], b: number[]) => b;

  it('are refused on a channel lerpBy interpolates', () => {
    expect(() => keys<unknown, P>(100, stops, { lerpBy: () => by })).toThrow(
      'blits: keys stops give handles for "p", which `lerpBy` interpolates; drop one of them',
    );
  });

  it('are taken where lerpBy names another channel, or none', () => {
    expect(() =>
      keys<unknown, P>(100, stops, { lerpBy: (c) => (c === 'q' ? by : undefined) }),
    ).not.toThrow();
    expect(() => keys<unknown, P>(100, stops, { pace: 'path' })).not.toThrow();
  });

  it('leave pace free to pass over a channel lerpBy interpolates', () => {
    const plain = stops.map(({ at, delta }) => ({ at, delta }));
    expect(() => keys<unknown, P>(100, plain, { pace: 'path', lerpBy: () => by })).not.toThrow();
  });
});

describe('a keys lerpBy', () => {
  type P = { x: number; label: string; 0: number };
  const stops = [
    { at: 0, delta: { x: 0, label: 'a', 0: 0 } },
    { at: 1, delta: { x: 10, label: 'b', 0: 10 } },
  ];

  it('gives each channel a value of its own type, from a table where they differ', () => {
    const lerps: KeyLerps<P> = {
      x: (a, b, u) => a + (b - a) * u * u,
      label: (a) => a,
      0: (_a, b) => b,
    };
    const p = keys<unknown, P>(100, stops, { lerpBy: (channel) => lerps[channel] });
    expect(p.at(0.5, undefined, undefined as never)).toEqual({ x: 2.5, label: 'a', 0: 10 });
    keys<unknown, P>(100, stops, { lerpBy: () => undefined });
    type Same = { x: number; y: number };
    keys<unknown, Same>(100, [], {
      lerpBy: (c) => (c === 'x' ? (a: number, _b: number) => a : undefined),
    });
    keys<unknown, { any: unknown }>(100, [], { lerpBy: () => (a: number, _b: number) => a });
  });

  it('refuses a value of another type', () => {
    // @ts-expect-error: x holds a number.
    const text: KeyLerps<P> = { x: () => '10' };
    // @ts-expect-error: and label a string.
    const number: KeyLerps<P> = { label: (_a: string, _b: string) => 1 };
    // @ts-expect-error: a numbered channel too.
    const numbered: KeyLerps<P> = { 0: () => 'a' };
    // @ts-expect-error: one lerp cannot do for channels of two types.
    keys<unknown, P>(100, stops, { lerpBy: () => (a: number) => a });
    const p = keys<unknown, P>(100, stops);
    // @ts-expect-error: a copy's is held to the same.
    const copy: typeof p = { ...p, lerpBy: () => () => '10' };
    expect([text, number, numbered, copy]).toHaveLength(4);
  });
});

it('a face turns only a channel that can hold any number, along an array of them', () => {
  type P = { p?: number[]; q: readonly [number, number]; r: number; on: 0 | 1; label: string };
  const stops = [{ at: 0, delta: { p: [0, 0] } }];
  const faced = (face: KeyFace<P>) => () => keys<unknown, P>(100, stops, { face });
  const p = faced({ channel: 'r', along: 'p' })();
  faced({ channel: 'r', along: 'q' });
  // @ts-expect-error: a string channel cannot take an angle.
  faced({ channel: 'label', along: 'p' });
  // @ts-expect-error: nor can one of two numbers.
  faced({ channel: 'on', along: 'p' });
  // @ts-expect-error: and a number has no direction.
  faced({ channel: 'r', along: 'on' });
  const loose: KeyFace<{ a: unknown; 0: unknown }> = { channel: 'a', along: '0' };
  // A patch still fits a mix with more channels, and one typed loosely.
  const wider: Patch<unknown, P & { more: number }> = p;
  // biome-ignore lint/suspicious/noExplicitAny: the loosest patch
  const any: Patch<any, any, any> = p;
  expect([loose, wider, any]).toHaveLength(3);
});

it('traces only a channel that can hold a number', () => {
  interface Mixed {
    x: number;
    maybe?: number | null;
    step: 1 | 2;
    mixed: number | string;
    unknown: unknown;
    // biome-ignore lint/suspicious/noExplicitAny: a channel typed any may hold a number.
    loose: any;
    label: string;
    nothing: null;
    absent?: undefined;
    none: never;
  }
  expectTypeOf<NumberChannel<Mixed>>().toEqualTypeOf<
    'x' | 'maybe' | 'step' | 'loose' | 'mixed' | 'unknown'
  >();
});

it('pulls only channels with a single numeric layout', () => {
  interface Mixed {
    x: number;
    maybe?: number;
    pair: [number, number];
    list?: number[];
    varies?: number | [number, number];
    clears: number | null;
    clearsList?: number[] | null;
    nothing: null;
    absent?: undefined;
    none: never;
    label: string;
  }
  const buffer = { x: new Float64Array(1), clears: new Float64Array(1) };
  // @ts-expect-error A reusable buffer cannot carry a nullable channel.
  expectTypeOf(buffer).toExtend<Columns<Mixed>>();
  // @ts-expect-error A union pose cannot give the same key scalar and vector layouts.
  expectTypeOf<{ value: Float64Array }>().toExtend<
    Columns<{ value?: number } | { value?: [number, number] }>
  >();
  // @ts-expect-error Distinct tuple widths cannot share a column.
  expectTypeOf<{ point: Float64Array }>().toExtend<
    Columns<{ point: [number, number] | [number, number, number] }>
  >();
  expectTypeOf<Pick<Columns<Mixed>, 'x' | 'maybe' | 'pair' | 'list'>>().toEqualTypeOf<{
    x?: Float64Array;
    maybe?: Float64Array;
    pair?: Float64Array;
    list?: Float64Array;
  }>();
  expectTypeOf<Columns<{ x?: number | null }>>().toEqualTypeOf<Record<PropertyKey, never>>();
  // biome-ignore lint/suspicious/noExplicitAny: This is the explicitly untyped channel case.
  expectTypeOf<Columns<{ loose: any }>>().toEqualTypeOf<{ loose?: Float64Array }>();
});

it('requires interpolation for nonnumeric means and optional fields for omissible channels', () => {
  expect(mean({})).toBeDefined();
  // @ts-expect-error A nonnumeric mean requires interpolation.
  expectTypeOf(() => mean<string>({}));
  // @ts-expect-error Undefined does not supply the required callback.
  expectTypeOf(() => mean<string>({ lerp: undefined }));
  // @ts-expect-error An unwritten mean is omitted.
  expectTypeOf(() => kit<{ v: number }>({ v: mean() }));
  // @ts-expect-error A vector of means is omitted too.
  expectTypeOf(() => kit<{ v: number[] }>({ v: vec(2, mean()) }));
  // @ts-expect-error A vector of last channels is omitted too.
  expectTypeOf(() => kit<{ v: number[] }>({ v: vec([last<number>(), last<number>()]) }));
  expectTypeOf(kit<{ v?: number[] }>({ v: vec([vec(1, mean()), vec(1, mean())]) }));
});

it('distinguishes touching every subject from touching an undefined subject', () => {
  function touchKnown(m: Mix<string, Pose>, subject?: string) {
    m.touch();
    // @ts-expect-error An optional lookup result is not a string subject.
    m.touch(subject);
  }
  function touchOptional(m: Mix<string | undefined, Pose>) {
    m.touch(undefined);
  }
  expect([touchKnown, touchOptional]).toHaveLength(2);
});

it('traces numbers and NaN from a replacement channel', () => {
  type Reading = { v?: number | string };
  const m = mix<Animal, Reading>(kit<Reading>({ v: last() }));
  m.cue({
    patch: patch(100, (phase) => ({ v: phase < 0.5 ? 2 : 'label' }), { writes: ['v'] }),
  });
  m.sync(0);
  const run = m.trace(0, 75, { grid: 25 }).of(dog, 'v');
  expect(run.value[0]).toBe(2);
  expect(run.value.at(-1)).toBeNaN();
  m.close();
});

it('checks the patch host through cues, blends and limited arc parts', () => {
  type Host = { a: number };
  type RichHost = Host & { b: number };
  const m = mix<Animal, Pose, Host>(K, { host: { a: 1 } });
  const needsBoth = patch<Animal, Pose, void, RichHost>(
    100,
    (_p, _s, st) => ({ x: st.host.a + st.host.b }),
    { writes: ['x'], reads: ['a', 'b'] },
  );
  unmade(() => {
    // @ts-expect-error: the mix's host has no b.
    m.cue({ patch: needsBoth });
    // @ts-expect-error: the blend's host has no b either.
    m.blend([needsBoth, still], () => 0);
    // @ts-expect-error: subject limits do not change the host.
    const limited: ArcSpec<Animal, Pose, Host> = { enter: { patch: needsBoth, subjects: [dog] } };
    expect(limited).toBeDefined();
    // @ts-expect-error: an unknown host cannot provide a and b.
    mix<Animal, Pose>(K).cue({ patch: needsBoth });
    m.cue({
      patch: patch(100, (_p, subject, st) => ({ x: subject.name.length + st.host.a }), {
        writes: ['x'],
        reads: ['a'],
      }),
    });
  });
});

it('checks the subject of each patch callback', () => {
  const m = mix<Animal, Pose>(K);
  const state = { ...still, state: (subject: Dog) => subject.bark };
  const step = {
    ...still,
    step: (_state: unknown, _dt: number, subject: Dog) => void subject.bark,
  };
  const velocity = { ...still, velocity: (_p: number, subject: Dog) => ({ x: subject.bark }) };
  unmade(() => {
    // @ts-expect-error: a cat has no bark for state.
    m.cue({ patch: state });
    // @ts-expect-error: a cat has no bark for step.
    m.cue({ patch: step });
    // @ts-expect-error: a cat has no bark for velocity.
    m.cue({ patch: velocity });
    m.cue({ patch: state, subjects: [dog] });
  });
});
