import { createHistory as tape } from '@weasel-js/history';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { VoiceHandle } from '../../../src/engine/voice/handle.js';
import type { Handle } from '../../../src/types.js';
import { spring, tween } from '../../../src/values/motion/motion.js';
import { Motions } from '../../../src/values/motion/motions.js';
import { memoryStore } from '../../store.js';

type P = { x: number };
type M = Mixer<string, P>;
const K = kit({ x: sum() });
const ramp = () => tween<string, P>('x', { from: 0, to: 10, ms: 1000 });
const mixed = (history = false) =>
  mix<string, P>(K, history ? { history: { ms: 1e4, tape } } : {}) as unknown as M;
const motionOf = (h: Handle<string>): Motions<string> => {
  const motion = VoiceHandle.voiceOf(h as unknown as VoiceHandle<string, P>)?.motion;
  if (motion === undefined) throw new Error('a tween plays a motion');
  return motion;
};
const ids = (n: number) => Array.from({ length: n }, (_, i) => `s${i}`);

const dropAll = (m: M, subjects: readonly string[]) => {
  for (const s of subjects) m.drop(s);
};

/** How many motions `run` has asked to let a subject go. */
function releases(run: () => void): number {
  const release = vi.spyOn(Motions.prototype, 'release');
  run();
  const { length } = release.mock.calls;
  release.mockRestore();
  return length;
}

afterEach(() => void vi.restoreAllMocks());

describe.each([false, true])(
  'a drop asks only the motions that may hold its subject, history: %s',
  (history) => {
    const N = 50;
    const scene = () => {
      const m = mixed(history);
      m.sync(0);
      const handles = ids(N).map((s) => m.cue({ patch: ramp(), subjects: [s] }));
      m.sync(10);
      for (const s of ids(N)) m.probe(s);
      return { m, handles, motions: handles.map(motionOf) };
    };

    it('of those playing', () => {
      const { m, motions } = scene();
      expect(releases(() => m.drop('s7'))).toBe(1);
      expect(motions.filter((motion, i) => motion.holds(`s${i}`))).toHaveLength(N - 1);
    });

    it('of those that left', () => {
      const { m, handles, motions } = scene();
      for (const h of handles) h.fade({ over: 0 });
      m.sync(20);
      expect(motions.every((motion, i) => motion.holds(`s${i}`))).toBe(true);
      // Under history the voice that left is found as well as its motion.
      const each = history ? 2 : 1;
      expect(releases(() => dropAll(m, ids(N)))).toBe(N * each);
      expect(motions.some((motion, i) => motion.holds(`s${i}`))).toBe(false);
    });

    it('of those ended and dropped one by one in a frame', () => {
      const { m, handles } = scene();
      const count = releases(() => {
        for (const [i, h] of handles.entries()) {
          h.fade({ over: 0 });
          m.drop(`s${i}`);
        }
      });
      expect(count).toBeLessThanOrEqual(2 * N);
    });

    it('of wide ones, asked no oftener than they have subjects', () => {
      const m = mixed(history);
      m.sync(0);
      const wide = ids(20).map((w) => ids(30).map((s) => `${w}-${s}`));
      const handles = wide.map((subjects) => m.cue({ patch: ramp(), subjects }));
      m.sync(10);
      for (const s of wide.flat()) m.probe(s);
      const motions = handles.map(motionOf);
      for (const h of handles) h.fade({ over: 0 });
      m.sync(20);
      expect(releases(() => dropAll(m, wide.flat()))).toBeLessThanOrEqual(3 * 600);
      for (const [i, motion] of motions.entries())
        for (const s of wide[i] as string[]) expect(motion.holds(s)).toBe(false);
    });
  },
);

describe.each([false, true])('a drop finds a run no voice names, history: %s', (history) => {
  it('left by one of two voices', () => {
    const m = mixed(history);
    const patch = ramp();
    m.sync(0);
    const first = m.cue({ patch, subjects: ['a'] });
    m.cue({ patch, subjects: ['b'] });
    m.sync(10);
    m.probe('a');
    m.probe('b');
    first.fade({ over: 0 });
    m.sync(20);
    m.drop('a');
    expect(patch.read('a', 5)).toBeUndefined();
    expect(patch.read('b', 5)).toBeDefined();
  });

  it('there before its cue', () => {
    const m = mixed(history);
    const patch = ramp();
    patch.set('a', 3);
    m.sync(0);
    m.cue({ patch, subjects: ['b'] });
    m.sync(10);
    m.drop('a');
    expect(patch.read('a', 5)).toBeUndefined();
  });

  it('there from an earlier cue', () => {
    const m = mixed(history);
    const patch = ramp();
    m.sync(0);
    const first = m.cue({ patch, subjects: ['a'] });
    m.sync(10);
    m.probe('a');
    first.fade({ over: 0 });
    m.sync(20);
    m.cue({ patch, subjects: ['b'] });
    m.sync(30);
    m.drop('a');
    expect(patch.read('a', 5)).toBeUndefined();
  });

  it.each(['playing', 'left'])('opened by a host change while it is %s', (when) => {
    const m = mixed(history);
    const patch = ramp();
    m.sync(0);
    const h = m.cue({ patch, subjects: ['b'] });
    m.sync(10);
    if (when === 'left') {
      h.fade({ over: 0 });
      m.sync(20);
    }
    patch.to('a', 30, 0);
    expect(patch.read('a', 5)).toBeDefined();
    m.drop('a');
    expect(patch.read('a', 5)).toBeUndefined();
  });

  it('opened, dropped, and opened again', () => {
    const m = mixed(history);
    const patch = ramp();
    m.sync(0);
    m.cue({ patch, subjects: ['b'] });
    m.sync(10);
    for (let i = 0; i < 40; i++) {
      patch.to('a', 30, 0);
      m.drop('a');
      expect(patch.read('a', 5)).toBeUndefined();
    }
  });

  it('of a voice over every subject that left', () => {
    const m = mixed(history);
    const patch = ramp();
    m.sync(0);
    const h = m.cue({ patch });
    m.sync(10);
    for (const s of ids(30)) m.probe(s);
    h.fade({ over: 0 });
    m.sync(20);
    for (const s of ids(30)) {
      m.drop(s);
      expect(patch.read(s, 5)).toBeUndefined();
    }
  });

  it('made on another mix playing the patch, once this one is the last to play it', () => {
    const other = mixed(history);
    const m = mixed(history);
    const patch = ramp();
    other.sync(0);
    other.cue({ patch, subjects: ['a'] });
    other.sync(10);
    other.probe('a');
    m.sync(0);
    const here = m.cue({ patch, subjects: ['b'] });
    m.sync(10);
    m.probe('b');
    other.drop('a');
    expect(patch.read('a', 5)).toBeDefined();
    here.fade({ over: 0 });
    m.sync(20);
    // The patch is the other mix's again, and its drop reaches what was made on either.
    m.drop('a');
    expect(patch.read('a', 5)).toBeDefined();
    other.drop('a');
    other.drop('b');
    expect(patch.read('a', 5)).toBeUndefined();
    expect(patch.read('b', 5)).toBeUndefined();
  });

  it('dropped on the mix that took the patch over', () => {
    const other = mixed(history);
    const m = mixed(history);
    const patch = ramp();
    other.sync(0);
    other.cue({ patch, subjects: ['a'] });
    other.sync(10);
    other.probe('a');
    m.sync(0);
    m.cue({ patch, subjects: ['b'] });
    m.drop('a');
    expect(patch.read('a', 5)).toBeUndefined();
  });
});

describe('a loan, made for a run that has not begun', () => {
  const lent = () => {
    const m = mixed();
    const make = () => spring<string, P>('x', { from: 0, to: 10, stiffness: 100, damping: 10 });
    m.sync(0);
    m.cue({ patch: make(), subjects: ['a'], tags: ['pos'] });
    m.sync(50);
    m.probe('a');
    const next = m.cue({ patch: make(), subjects: ['a'], tags: ['pos'], replaces: 'pos' });
    return { m, next, motion: motionOf(next) };
  };

  it.each(['playing', 'left'])('is dropped with its subject while the motion is %s', (when) => {
    const { m, next, motion } = lent();
    expect(motion.loanFor('a')).toBeDefined();
    if (when === 'left') {
      next.fade({ over: 0 });
      m.sync(60);
      expect(motion.loanFor('a')).toBeDefined();
    }
    m.drop('a');
    expect(motion.loanFor('a')).toBeUndefined();
  });
});

it.each(['a', undefined])('a first stretch made ahead of its run is dropped, named: %s', (name) => {
  const m = mixed();
  m.sync(0);
  const h = m.cue({ patch: ramp(), ...(name !== undefined && { subjects: [name] }) });
  const motion = motionOf(h);
  motion.freshRun('a');
  h.fade({ over: 0 });
  m.sync(20);
  expect(motion.firsts?.has('a')).toBe(true);
  m.drop('a');
  expect(motion.firsts?.has('a')).toBe(false);
});

describe('across a seek', () => {
  it('drops a run a seek back restored, and again as the drop is replayed', () => {
    const m = mixed(true);
    const patch = ramp();
    m.sync(0);
    const first = m.cue({ patch, subjects: ['a'] });
    m.cue({ patch, subjects: ['b'] });
    m.sync(10);
    m.probe('a');
    m.sync(20);
    first.fade({ over: 0 });
    m.sync(30);
    m.drop('a');
    m.sync(40);
    expect(patch.read('a', 5)).toBeUndefined();
    m.seek(25);
    expect(patch.read('a', 5)).toBeDefined();
    m.seek(40);
    expect(patch.read('a', 5)).toBeUndefined();
    m.seek(25);
    m.drop('a');
    expect(patch.read('a', 5)).toBeUndefined();
  });

  it('drops a run of a voice the seek took back to before its cue', () => {
    const m = mixed(true);
    const patch = ramp();
    m.sync(0);
    m.sync(10);
    m.cue({ patch, subjects: ['a'] });
    m.sync(20);
    m.probe('a');
    m.seek(5);
    m.drop('a');
    expect(patch.read('a', 5)).toBeUndefined();
  });

  it('asks only the one motion once a seek back has put the voices back', () => {
    const m = mixed(true);
    m.sync(0);
    const handles = ids(50).map((s) => m.cue({ patch: ramp(), subjects: [s] }));
    m.sync(10);
    for (const s of ids(50)) m.probe(s);
    m.sync(20);
    for (const h of handles) h.fade({ over: 0 });
    m.sync(30);
    m.seek(15);
    for (const s of ids(50)) m.probe(s);
    expect(releases(() => m.drop('s7'))).toBeLessThanOrEqual(2);
  });
});

it('drops a run a store paged out and a seek brought back', async () => {
  const m = mix<string, P>(K, {
    history: { ms: 100, tape, store: memoryStore(), key: (s: string) => s },
  } as never) as unknown as M;
  m.sync(0);
  const h = m.cue({ patch: ramp(), subjects: ['a'] });
  m.sync(10);
  m.probe('a');
  h.fade({ over: 0 });
  for (let t = 20; t <= 600; t += 20) m.sync(t);
  await m.prepare(5);
  m.seek(5);
  m.probe('a');
  m.drop('a');
  const held = [...m.playedMotions].filter((motion) => motion.holds('a'));
  expect(held).toEqual([]);
});

it('lists no dropped subject, nor the value subjects of motions no longer held', async () => {
  const m = mixed();
  const listed = () =>
    (m.strays as unknown as { bySubject: { countById: number } }).bySubject.countById;
  m.sync(0);
  let t = 0;
  const churn = (from: number, n: number, drop: boolean) => {
    for (let i = from; i < from + n; i++) {
      const h = m.cue({ patch: ramp(), subjects: [`c${i}`] });
      m.sync(++t);
      m.probe(`c${i}`);
      h.fade({ over: 0 });
      m.sync(++t);
      if (drop) m.drop(`c${i}`);
    }
  };
  churn(0, 100, true);
  expect(listed()).toBe(0);
  for (let round = 1; round < 20; round++) {
    churn(round * 100, 100, false);
    await new Promise((done) => setTimeout(done, 0));
    (globalThis as { gc?: () => void }).gc?.();
  }
  expect(listed()).toBeLessThan(1000);
});

it('lets go of wide motions no longer held', async () => {
  const m = mixed();
  const wide = ids(9);
  m.sync(0);
  for (let t = 1; t < 1000; t += 2) {
    const h = m.cue({ patch: ramp(), subjects: wide });
    m.sync(t);
    for (const s of wide) m.probe(s);
    h.fade({ over: 0 });
    m.sync(t + 1);
    if (t % 100 !== 1) continue;
    await new Promise((done) => setTimeout(done, 0));
    (globalThis as { gc?: () => void }).gc?.();
  }
  const { asking } = m.strays as unknown as { asking: unknown[] };
  expect(asking.length).toBeLessThan(400);
});
