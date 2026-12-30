import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, test } from 'vitest';
import { kit, last, sum } from '../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { level } from '../../../src/engine/mix/signals/signals.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

interface S {
  id: string;
}
const a: S = { id: 'a' };

// fold.ts `foldWith` turns a rest-less channel's band off (`unband`) whenever a voice's weight is
// not above 0, delta or no delta. roles.ts `foldRoles` skips that for a voice whose delta is null,
// which is every fn voice at weight 0, so once any role voice is in the mix the band's hysteresis
// survives a frame at weight 0 and a weight back between `off` and `on` finds it still on.
describe('a band switched off by a frame at weight 0 stays off between off and on', () => {
  for (const lanes of [true, false])
    test(`with a role voice elsewhere in the mix, lanes ${lanes}`, () => {
      const m = mix<S, { tag?: string; g: number }>(
        kit<{ tag?: string; g: number }>({ tag: last<string>(), g: sum() }),
        {
          band: { on: 0.5, off: 0.2 },
          lanes,
        },
      );
      const k = level<S>(1);
      m.cue({ patch: patch(0, () => ({ tag: 'on' }), { writes: ['tag'] }), weight: k });
      // Only its presence matters: it sends every fold of the mix down `foldRoles`.
      m.cue({ patch: patch(0, () => ({ g: 1 }), { writes: ['g'] }), role: 'r' });
      const seen: unknown[] = [];
      let t = 0;
      for (const w of [1, 0, 0.3]) {
        k.set(w);
        t += 16;
        m.sync(t);
        seen.push(m.probe(a).tag);
      }
      // Without the role voice this reads ['on', undefined, undefined].
      expect(seen).toEqual(['on', undefined, undefined]);
    });

  // A role's band is reset (`bands.get(name)?.fill(2)`) only when the role forms a group, which
  // needs a member with a delta. A keys member reads at weight 0 and passes; an fn member does not.
  for (const lanes of [true, false])
    test(`an fn role member, lanes ${lanes}`, () => {
      const m = mix<S, { tag?: string }>(kit<{ tag?: string }>({ tag: last<string>() }), {
        band: { on: 0.5, off: 0.2 },
        lanes,
      });
      const k = level<S>(1);
      m.cue({ patch: patch(0, () => ({ tag: 'on' }), { writes: ['tag'] }), weight: k, role: 'r' });
      const seen: unknown[] = [];
      let t = 0;
      for (const w of [1, 0, 0.3]) {
        k.set(w);
        t += 16;
        m.sync(t);
        seen.push(m.probe(a).tag);
      }
      // The same voice as a keys patch reads ['on', undefined, undefined].
      expect(seen).toEqual(['on', undefined, undefined]);
    });
});

// contribution.ts reads a keys voice in a role at weight 0 "having a delta makes it a member, and
// the role folds at its first member's place". An fn member at weight 0 is not read, so the role
// folds at a later member's place instead, and on an order-sensitive channel the pose depends on
// the members' patch form.
describe('a role folds at its first member’s place whatever the members’ form', () => {
  for (const lanes of [true, false])
    test(`lanes ${lanes}`, () => {
      const read = (form: 'fn' | 'keys') => {
        const m = mix<S, { t?: string }>(kit<{ t?: string }>({ t: last<string>() }), { lanes });
        const w = (v: string) =>
          form === 'fn'
            ? patch<S, { t?: string }>(0, () => ({ t: v }), { writes: ['t'] })
            : keys<S, { t?: string }>(1000, [{ at: 0, delta: { t: v } }]);
        m.cue({ patch: w('A'), role: 'r', weight: 0, loop: true });
        m.cue({ patch: w('B'), loop: true });
        m.cue({ patch: w('C'), role: 'r', loop: true });
        m.sync(16);
        return m.probe(a).t;
      };
      // keys: the role folds at A's place, before B, and B wins. fn: at C's, after B, and C wins.
      expect(read('fn')).toBe(read('keys'));
    });
});

test('a role ignores a NaN weight when folding its healthy member', () => {
  const m = mix<S, { x: number }>(kit({ x: sum() }), { lanes: false });
  const constant = patch<S, { x: number }>(0, () => ({ x: 10 }), { writes: ['x'] });
  m.cue({ patch: constant, role: 'r', weight: () => Number.NaN });
  m.cue({ patch: constant, role: 'r' });
  m.sync(0);
  expect(m.probe(a).x).toBe(10);
});

test('a role unlatches an omitted channel even when another channel still contributes', () => {
  type Pose = { x: number; tag?: string };
  const m = mix<S, Pose>(kit<Pose>({ x: sum(), tag: last() }), {
    lanes: false,
    band: { on: 0.7, off: 0.3 },
  });
  let present = true;
  let weight = 0.8;
  m.cue({
    patch: patch<S, Pose>(0, () => ({ x: 1, ...(present ? { tag: 'on' } : {}) }), {
      writes: ['x', 'tag'],
    }),
    role: 'r',
    weight: () => weight,
  });
  m.sync(0);
  expect(m.probe(a).tag).toBe('on');
  present = false;
  m.sync(16);
  const sparse = m.probe(a);
  expect(sparse.x).toBeCloseTo(0.8);
  expect(sparse.tag).toBeUndefined();
  present = true;
  weight = 0.5;
  m.sync(32);
  expect(m.probe(a).tag).toBeUndefined();
});

test('a bounded member fading at rest keeps its place ahead of an outside override', () => {
  type Pose = { tag?: string };
  const m = mix<S, Pose>(kit<Pose>({ tag: last() }), { lanes: false });
  const b = { id: 'b' };
  m.plot([a, b], Float64Array.of(0, 0, 1, 0));
  let inside = true;
  const tag = (text: string) => patch<S, Pose>(0, () => ({ tag: text }), { writes: ['tag'] });
  const first = m.cue({
    patch: tag('A'),
    role: 'r',
    weight: () => 1,
    within: {
      find(out) {
        out[0] = inside ? 0 : 1;
        out[1] = 1;
        return inside ? 2 : 1;
      },
    },
  });
  m.cue({ patch: tag('B') });
  m.cue({ patch: tag('C'), role: 'r' });
  m.sync(0);
  expect(m.probe(a).tag).toBe('B');
  m.probe(b);
  first.fade({ at: 'rest' });
  inside = false;
  m.sync(16);
  expect(m.probe(a).tag).toBe('B');
});

test('reads a role without evaluating unrelated patches or publishing live weights', () => {
  const m = mix<string, { x: number }>(kit({ x: sum() }), { lanes: false });
  const playing = m.cue({
    patch: patch<string, { x: number }>(0, () => ({ x: 3 }), { writes: ['x'] }),
    role: 'edge',
    subjects: ['x'],
  });
  m.cue({
    patch: patch<string, { x: number }>(
      0,
      () => {
        throw new Error('unrelated');
      },
      { writes: ['x'] },
    ),
    role: 'other',
    subjects: ['x'],
  });
  m.sync(0);
  const weights = new Map<number, number>();
  expect(m.probe('x', undefined, { role: 'edge', roleWeights: weights })).toEqual({ x: 3 });
  expect(weights.get(playing.id)).toBe(1);
  expect(playing.weightOf('x')).toBe(0);
});

test.each([false, true])('resets a band on a dry zero-weight read (role %s)', (role) => {
  type Pose = { tag?: string; g: number };
  for (const keyed of [false, true]) {
    const m = mix<S, Pose>(kit<Pose>({ tag: last<string>(), g: sum() }), {
      band: { on: 0.6, off: 0.4 },
      lanes: false,
    });
    const weight = level<S>(0.7);
    m.cue({
      patch: keyed
        ? keys<S, Pose>(100, [{ at: 0, delta: { tag: 'on' } }])
        : patch<S, Pose>(100, () => ({ tag: 'on' }), { writes: ['tag'] }),
      weight,
    });
    if (role) m.cue({ patch: patch<S, Pose>(100, () => ({ g: 0 }), { writes: ['g'] }), role: 'r' });
    m.sync(0);
    expect(m.probe(a).tag).toBe('on');
    weight.set(0);
    expect(m.atRest(a)).toBe(true);
    weight.set(0.5);
    expect(m.probe(a).tag).toBeUndefined();
  }
});

test('seeks back to a role band that switched on before a later channel threw', () => {
  type Pose = { tag?: string; x: number };
  let fail = false;
  const x = sum();
  x.fold = (into, value, weight) => {
    if (fail) throw new Error('channel');
    return into + value * weight;
  };
  const m = mix<S, Pose>(kit<Pose>({ tag: last(), x }), {
    lanes: false,
    band: { on: 0.6, off: 0.4 },
    history: { ms: 1000, tape },
  });
  const weight = level<S>(0.5);
  m.sync(0);
  m.cue({
    patch: patch<S, Pose>(1000, () => ({ tag: 'on', x: 1 }), { writes: ['tag', 'x'] }),
    weight,
    role: 'r',
  });
  expect(m.probe(a).tag).toBeUndefined();
  m.sync(16);
  weight.set(0.7);
  fail = true;
  expect(() => m.probe(a)).toThrow('channel');
  fail = false;
  weight.set(0.5);
  m.sync(32);
  expect(m.probe(a).tag).toBe('on');
  m.seek(16);
  expect(m.probe(a).tag).toBe('on');
});

test('seeks back to a frame that switched off a role with no showing members', () => {
  type Pose = { tag?: string };
  const m = mix<S, Pose>(kit<Pose>({ tag: last() }), {
    lanes: false,
    band: { on: 0.6, off: 0.4 },
    history: { ms: 1000, tape },
  });
  const weight = level<S>(0.8);
  m.sync(0);
  const h = m.cue({
    patch: patch<S, Pose>(1000, () => ({ tag: 'on' }), { writes: ['tag'] }),
    stagger: () => 15,
    weight,
    role: 'r',
  });
  m.sync(20);
  expect(m.probe(a).tag).toBe('on');
  h.rate = -1;
  m.sync(30);
  h.rate = 1;
  expect(m.probe(a).tag).toBeUndefined();
  const mark = (m as Mixer<S, Pose>).chain(a).bandLog?.at(-1);
  expect(mark?.at).toBe(30);
  expect(mark?.role?.[0]).toBe(2);
  m.sync(50);
  m.seek(30);
  h.rate = 1;
  weight.set(0.5);
  m.sync(60);
  expect(m.probe(a).tag).toBeUndefined();
});

test('keeps the recorded role band on a member that did not lead the switch', () => {
  type Pose = { tag?: string };
  const m = mix<S, Pose>(kit<Pose>({ tag: last() }), {
    lanes: false,
    band: { on: 0.6, off: 0.4 },
    history: { ms: 1000, tape },
  });
  m.sync(0);
  const first = m.cue({
    role: 'r',
    stagger: () => 30,
    weight: 0,
    patch: patch<S, Pose>(1000, () => ({ tag: 'first' }), { writes: ['tag'] }),
  });
  const weight = level<S>(0.8);
  m.cue({
    role: 'r',
    weight,
    patch: patch<S, Pose>(1000, () => ({ tag: 'second' }), { writes: ['tag'] }),
  });
  m.sync(16);
  expect(m.probe(a).tag).toBe('second');
  m.sync(40);
  weight.set(0.2);
  expect(m.probe(a).tag).toBeUndefined();
  const head = (m as Mixer<S, Pose>).chain(a);
  expect(head.next?.bandLog?.at(-1)?.role?.[0]).toBe(2);
  first.rate = -1;
  m.sync(56);
  weight.set(0.5);
  m.sync(72);
  expect(m.project(72).probe(a).tag).toBeUndefined();
  expect(m.probe(a).tag).toBeUndefined();
});
