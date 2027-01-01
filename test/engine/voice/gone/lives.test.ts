import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { clockOf } from '../../../../src/engine/history/seek/cut.js';
import { madeBy } from '../../../../src/engine/history/then.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import { unpageRun } from '../../../../src/engine/voice/gone/lives.js';
import type { Handle, Mix } from '../../../../src/types.js';
import { releaseOrder } from '../../../../src/values/motion/laws/chain.js';
import {
  type Change,
  eventOrder,
  madeOnClock,
  stampEvent,
} from '../../../../src/values/motion/laws/stretch.js';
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

it.each([false, true])(
  'preserves clock and wake order in a stored release, wake first=%s',
  (wakeFirst) => {
    const patch = spring<string, P>('x', { from: 1, to: 2 });
    const motion = motionOf(patch);
    if (motion === undefined) throw new Error('missing motion');
    const own = clockOf(transport());
    const foreign = clockOf(transport());
    const wake = { id: 1, elapsed: 20, at: 20, woke: 50, lands: 20 };
    const by: Change = { at: 20, seq: 500, made: 50 };
    const seq = wakeFirst ? 2 : 1000;
    const taped: Change = { at: 20, seq, made: 50 };
    const change: Change = { ...taped, taped, wokeSeq: seq + 1, slept: wake };
    for (const event of [taped, change, ...(wakeFirst ? [wake, by] : [by, wake])])
      stampEvent(event);
    madeOnClock.set(by, own);
    madeOnClock.set(taped, foreign);
    madeOnClock.set(change, foreign);
    const base = { at: 0, ms: 1, x0: [0], v0: [0], to: [1] };
    motion.unpack('live', {
      flags: 0,
      stretches: [{ ...base, change, prior: { by, segment: { ...base, change: taped } } }],
      pending: [change],
    });
    const run = motion.pack('live');
    if (run === undefined) throw new Error('missing run');
    motion.reclaim('stored', 60, 501, structuredClone(run));
    motion.unpack('revived', unpageRun(structuredClone(run)));
    motion.unpack('stretched', { flags: 0, stretches: [{ ...base, at: 40 }], pending: undefined });
    motion.restretch('stretched', [{ at: 60, seq: 501, data: structuredClone(run.stretches) }]);
    const restored = motion.released[0];
    expect(eventOrder(restored?.pending?.[0] as Change)).toBe(eventOrder(change));
    for (const latest of [
      restored?.stretches[0],
      motion.runAt(motion.known('revived') as number).stretches[0],
      motion.runAt(motion.known('stretched') as number).stretches[0],
    ]) {
      const written = latest?.change;
      const previous = latest?.prior;
      if (written === undefined || previous === undefined)
        throw new Error('missing stored changes');
      expect(motion.clockFor(written)).toBe(foreign);
      expect(motion.clockFor(previous.by)).toBe(own);
      expect(motion.clockFor(previous.segment.change as Change)).toBe(foreign);
      expect(motion.clockFor(written.taped as Change)).toBe(foreign);
      expect(madeBy(motion, written, { seq, strict: true, clock: own })).toBe(true);
      expect(madeBy(motion, written, { seq, strict: true, clock: foreign })).toBe(false);
      expect(Math.sign(releaseOrder(20, written, 20, previous.by))).toBe(wakeFirst ? -1 : 1);
    }
  },
);
