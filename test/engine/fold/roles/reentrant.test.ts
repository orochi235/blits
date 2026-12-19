import { expect, it } from 'vitest';
import { kit, last, sum, vec } from '../../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';

const a = { id: 'a' };
const b = { id: 'b' };
type Part = typeof a;

it.each([false, true])(
  'keeps the gathered keys values through a nested probe, member %s',
  (role) => {
    type Pose = { v: [number, number]; x: number };
    const m = mix<Part, Pose>(kit<Pose>({ v: vec(2, sum()), x: sum() }), { lanes: false });
    m.cue({
      patch: keys<Part, Pose>(1000, [
        { at: 0, delta: { v: [0, 0] } },
        { at: 1, delta: { v: [10, 20] } },
      ]),
      stagger: (subject) => (subject === b ? 100 : 0),
      ...(role ? { role: 'r' } : {}),
    });
    m.cue({
      patch: patch<Part, Pose>(
        0,
        (_p, subject) => {
          if (subject === a) m.probe(b);
          return { x: 1 };
        },
        { writes: ['x'] },
      ),
      role: 'r',
    });
    m.sync(0);
    m.sync(400);
    expect(m.probe(a).v).toEqual([4, 8]);
  },
);

it('clears axis scratch when another role channel throws in the same probe', () => {
  type Pose = { v: [number, number]; tag?: string };
  let whole = 0;
  const base = vec(2, sum());
  const fold = base.fold;
  Object.assign(base, {
    fold: (a: Pose['v'], b: Pose['v'], w: number) => {
      whole++;
      return fold?.(a, b, w) ?? a;
    },
  });
  const m = mix<Part, Pose>(
    kit<Pose>({
      v: base,
      tag: last<string>({
        lerp: () => {
          throw new Error('lerp failed');
        },
      }),
    }),
    { lanes: false },
  );
  const both = patch<Part, Pose>(0, () => ({ v: [1, 2], tag: 'on' }), { writes: ['v', 'tag'] });
  const first = m.cue({ patch: both, role: 'r', axes: { v: [0, 1] } });
  const second = m.cue({ patch: both, role: 'r' });
  m.sync(0);
  expect(() => m.probe(a)).toThrow('lerp failed');
  first.fade({ over: 0 });
  second.fade({ over: 0 });
  m.cue({ patch: patch<Part, Pose>(0, () => ({ v: [1, 2] }), { writes: ['v'] }), role: 'r' });
  m.sync(16);
  expect(m.probe(a).v).toEqual([1, 2]);
  expect(whole).toBe(1);
});

it.each([false, true])(
  'refuses a patch that fades a subject out of an earlier sharer, role %s',
  (role) => {
    type Pose = { x: number };
    // An unregistered sum keeps these sharing voices on the general fold path.
    const m = mix<Part, Pose>(kit<Pose>({ x: { ...sum() } }), { lanes: true });
    const constant = (x: number) => patch<Part, Pose>(0, () => ({ x }), { writes: ['x'] });
    const first = m.cue({ patch: constant(1) });
    m.cue({
      patch: patch<Part, Pose>(
        0,
        () => {
          first.fade({ subject: b, over: 100 });
          return { x: 2 };
        },
        { writes: ['x'] },
      ),
      ...(role ? { role: 'r' } : { subjects: [a] }),
    });
    m.cue({ patch: constant(4) });
    m.sync(0);
    expect(() => m.probe(a)).toThrow('blits: cannot fade inside a patch, easing or signal');
  },
);

it('prunes retired role bands on relink and retains the active role’s band', () => {
  const m = mix<Part, { tag?: string }>(kit<{ tag?: string }>({ tag: last() }), {
    lanes: false,
  }) as Mixer<Part, { tag?: string }>;
  const tag = patch<Part, { tag?: string }>(0, () => ({ tag: 'on' }), { writes: ['tag'] });
  m.cue({ patch: tag, role: 'active' });
  m.sync(0);
  for (let i = 0; i < 10; i++) {
    const retired = m.cue({ patch: tag, role: `retired-${i}` });
    m.probe(a);
    retired.fade({ over: 0 });
    m.sync((i + 1) * 16);
  }
  m.probe(a);
  expect([...(m.chain(a).roles?.keys() ?? [])]).toEqual(['active']);
});

it('refuses fading a later sharer during role gathering', () => {
  type Pose = { x: number };
  const m = mix<Part, Pose>(kit<Pose>({ x: { ...sum() } }), { lanes: true });
  m.cue({
    role: 'r',
    patch: patch<Part, Pose>(
      0,
      () => {
        later.fade({ subject: b, over: 100 });
        return { x: 2 };
      },
      { writes: ['x'] },
    ),
  });
  const later = m.cue({ patch: patch<Part, Pose>(0, () => ({ x: 4 }), { writes: ['x'] }) });
  m.sync(0);
  expect(() => m.probe(a)).toThrow('blits: cannot fade inside a patch, easing or signal');
});

it('places a role after an ordinary writer while the earlier member is staggered', () => {
  type Pose = { tag?: string };
  const m = mix<Part, Pose>(kit<Pose>({ tag: last() }), { lanes: false });
  const text = (value: string) => patch<Part, Pose>(0, () => ({ tag: value }), { writes: ['tag'] });
  m.cue({ patch: text('early'), role: 'r', stagger: () => 100 });
  m.cue({ patch: text('plain') });
  m.cue({ patch: text('later'), role: 'r' });
  m.sync(0);
  expect(m.probe(a).tag).toBe('later');
});

it('clears a role band for a subject’s gap in a mixed lane and general fold', () => {
  type Pose = { x: number; y: number; tag?: string };
  const m = mix<Part, Pose>(kit<Pose>({ x: sum(), y: { ...sum() }, tag: last() }), {
    lanes: true,
    band: { off: 0.4, on: 0.6 },
  });
  const text = (value: string) => patch<Part, Pose>(0, () => ({ tag: value }), { writes: ['tag'] });
  m.cue({ patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 1 } }]), loop: true });
  m.cue({ patch: patch<Part, Pose>(0, () => ({ y: 1 }), { writes: ['y'] }) });
  const first = m.cue({ patch: text('first'), role: 'r', subjects: [a] });
  m.cue({ patch: text('other'), role: 'r', subjects: [b] });
  m.sync(0);
  expect(m.probe(a).tag).toBe('first');
  first.fade({ over: 0 });
  m.sync(16);
  expect(m.probe(a).tag).toBeUndefined();
  m.cue({ patch: text('next'), role: 'r', subjects: [a], weight: 0.5 });
  m.sync(32);
  expect(m.probe(a).tag).toBeUndefined();
});

it('keeps the outer vector delta when an earlier channel merge probes another subject', () => {
  type Pose = { x: number; v: [number, number] };
  let nesting = false;
  let enabled = true;
  const channel = {
    ...sum(),
    merge: (x: number, y: number) => {
      if (enabled && !nesting) {
        nesting = true;
        try {
          expect(m.probe(b).v).toEqual([3, 6]);
        } finally {
          nesting = false;
        }
      }
      return x + y;
    },
  };
  const m = mix<Part, Pose>(kit<Pose>({ x: channel, v: vec(2, sum()) }), { lanes: false });
  m.cue({
    patch: keys<Part, Pose>(1000, [
      { at: 0, delta: { x: 1, v: [0, 0] } },
      { at: 1, delta: { x: 1, v: [10, 20] } },
    ]),
    stagger: (subject) => (subject === b ? 100 : 0),
  });
  m.sync(0);
  m.sync(400);
  expect(m.probe(a).v).toEqual([4, 8]);
  enabled = false;
  expect(m.probe(b).v).toEqual([3, 6]);
});
