import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import type { Handle, Mix } from '../../../../src/types.js';
import { motionOf, spring } from '../../../../src/values/motion/motion.js';
import { memoryStore } from '../../../store.js';

interface P {
  x: number;
}
const K = kit<P>({ x: sum() });

type Scene<S> = (m: Mix<S, P>, t: number, h: Handle<S>) => void;

/**
 * Plays a spring on `subject` through `scene` to 1200 with 100 ms of memory and a store, then seeks
 * back to `t`: what the seek shows, and what play showed then.
 */
async function back<S extends string | number>(
  subject: S,
  scene: Scene<S>,
  t: number,
  opts: { rate?: number } = {},
): Promise<[number, number | undefined]> {
  const m = mix<S, P>(K, {
    history: { ms: 100, every: 50, tape, store: memoryStore() },
    keyOf: (s: S) => s,
  });
  const seen = new Map<number, number>();
  let h: Handle<S> | undefined;
  for (let f = 0; f <= 1200; f += 16) {
    m.sync(f);
    if (f === 0)
      h = m.cue({ patch: spring<S, P>('x', { from: 1, to: 2 }), subjects: [subject], ...opts });
    seen.set(f, m.probe(subject).x);
    scene(m, f, h as Handle<S>);
  }
  await m.prepare(t);
  m.seek(t);
  return [m.probe(subject).x, seen.get(t)];
}

describe('a motion subject sought back past memory', () => {
  it('shows its first stretch where changes of two frames interleave in time', async () => {
    const [shown, played] = await back(
      'a',
      (_m, t, h) => {
        if (t === 16) {
          h.set('a', 5, 100);
          h.set('a', 9, 300);
        }
        if (t === 32) h.set('a', 7, 200);
      },
      80,
    );
    expect(shown).toBe(played);
  });

  it('keeps each push made in one frame at one time', async () => {
    const [shown, played] = await back(
      'a',
      (_m, t, h) => {
        if (t === 16) {
          h.push('a', 10);
          h.push('a', 20);
        }
        if (t === 400) h.set('a', 0);
      },
      208,
    );
    expect(shown).toBe(played);
  });

  it('keeps both lives of a subject dropped twice in one frame', async () => {
    const [shown, played] = await back(
      'a',
      (m, t, h) => {
        if (t === 16) h.set('a', 5);
        if (t === 48) {
          m.drop('a');
          h.set('a', 9);
          m.drop('a');
        }
        if (t === 160) m.drop('a');
      },
      32,
    );
    expect(shown).toBe(played);
  });
});

describe('a motion subject read back within memory', () => {
  it('shows the pose a still voice had before a change queued after its read', () => {
    const m = mix<string, P>(K, { history: { ms: 100, tape }, keyOf: (s: string) => s });
    m.sync(0);
    const h = m.cue({ patch: spring<string, P>('x', { from: 1, to: 2 }), subjects: ['a'] });
    let at100 = Number.NaN;
    for (let t = 10; t <= 200; t += 10) {
      m.sync(t);
      if (t === 50) h.rate = 0;
      const x = m.probe('a').x;
      if (t === 100) {
        at100 = x;
        h.set('a', 8);
      }
    }
    expect(m.project(100).probe('a').x).toBe(at100);
  });

  it('finds a release made under -0 for subject 0', () => {
    const m = mix<number, P>(K, { history: { ms: 10_000, tape } });
    m.sync(0);
    const h = m.cue({ patch: spring<number, P>('x', { from: 1, to: 2 }), subjects: [0] });
    let at80 = Number.NaN;
    for (let t = 16; t <= 320; t += 16) {
      m.sync(t);
      if (t === 32) h.set(0, 5);
      const x = m.probe(0).x;
      if (t === 80) at80 = x;
      if (t === 96) m.drop(-0);
    }
    expect(m.project(80).probe(0).x).toBe(at80);
  });
});

it.each([false, true])('expires motion releases on sync while paused=%s', (paused) => {
  const m = mix<string, P>(K, { history: { ms: 20 } });
  const patch = spring<string, P>('x', { from: 1, to: 2 });
  m.sync(0);
  m.cue({ patch, loop: true });
  if (paused) m.rate = 0;
  m.sync(10);
  m.probe('dropped');
  m.drop('dropped');
  expect(motionOf(patch)?.released).toHaveLength(1);
  for (let t = 20; t <= 500; t += 10) {
    m.sync(t);
    m.probe('kept');
  }
  expect(motionOf(patch)?.released).toHaveLength(0);
});
