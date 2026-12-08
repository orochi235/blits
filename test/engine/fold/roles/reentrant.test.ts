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
    const m = mix<Part, Pose>(kit({ v: vec(2, sum()), x: sum() }), { lanes: false });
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
  type Pose = { v: [number, number]; tag: string };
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
    kit({
      v: base,
      tag: last({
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
    const m = mix<Part, Pose>(kit({ x: { ...sum() } }), { lanes: true });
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
  const m = mix<Part, { tag: string }>(kit({ tag: last() }), {
    lanes: false,
  }) as Mixer<Part, { tag: string }>;
  const tag = patch<Part, { tag: string }>(0, () => ({ tag: 'on' }), { writes: ['tag'] });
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
