import { createHistory as tape } from '@weasel-js/history';
import { expect, it, vi } from 'vitest';
import { kit, last, sum, vec } from '../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { refit } from '../../../src/engine/time/spans.js';
import { VoiceHandle } from '../../../src/engine/voice/handle.js';
import { angle } from '../../../src/values/geometry/rotation.js';
import { tween } from '../../../src/values/motion/motion.js';
import { patch } from '../../../src/values/motion/patch.js';

it('folds a custom patch that declares a numeric channel key', () => {
  const m = mix<string, { 0: number }>(kit({ 0: sum() }));
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    m.cue({
      patch: { ...patch<string, { 0: number }>(0, () => ({ 0: 7 }), { writes: [0] }), writes: [0] },
    });
    m.sync(0);
    expect(m.probe('subject')[0]).toBe(7);
    expect(warn).not.toHaveBeenCalled();
  } finally {
    warn.mockRestore();
    m.close();
  }
});

it('reads a numeric velocity channel by its declared key and by inference', () => {
  const K = kit<{ 0: number }>({ 0: sum() });
  const m = mix<string, { 0: number }>(K);
  m.cue({
    patch: patch<string, { 0: number }>(100, () => ({ 0: 7 }), {
      kit: K,
      velocity: () => ({ 0: 1 }),
    }),
    tags: ['test'],
  });
  m.sync(0);
  m.probe('subject');
  expect(m.velocity('subject', { tag: 'test' })).toBe(1);
  expect(m.velocity('subject', { tag: 'test', channel: 0 })).toBe(1);
});

type Pose = { x: number };
const K = kit<Pose>({ x: sum() });
const hold = patch<string, Pose>(200, () => ({ x: 1 }), { writes: ['x'] });
const history = { ms: 2000, tape };

it('restores an unskipped span child when seeking back before a fit skipped it', () => {
  const m = mix<string, Pose>(K, { history });
  let skip = false;
  m.sync(0);
  const span = m.span({
    duration: 1000,
    fit: (_span, kids, plan) => ({ ...plan, skip: kids.map((_child, i) => skip && i === 1) }),
  });
  m.cue({ owner: span, patch: hold });
  const child = m.cue({ owner: span, patch: hold }) as VoiceHandle<string, Pose>;
  const spanVoice = VoiceHandle.voiceOf(span as unknown as VoiceHandle<string, Pose>);
  const childVoice = VoiceHandle.voiceOf(child);
  if (!spanVoice || !childVoice) throw new Error('missing span or child');
  m.sync(50);
  const frame = (m as Mixer<string, Pose>).seq;
  m.sync(75);
  skip = true;
  refit(m as Mixer<string, Pose>, spanVoice);
  m.sync(100);
  expect(childVoice.skipped).toBe(true);
  m.seek({ frame });
  expect(childVoice.skipped).toBe(false);
  m.close();
});

it('discards subject departures when a seek parks a later cue', () => {
  const m = mix<string, Pose>(K, { history });
  m.sync(0);
  const frame = (m as Mixer<string, Pose>).seq;
  m.sync(20);
  const h = m.cue({ patch: hold, subjects: ['a', 'b'] }) as VoiceHandle<string, Pose>;
  m.probe('a');
  h.fade({ subject: 'a', over: 0 });
  m.sync(40);
  const voice = VoiceHandle.voiceOf(h);
  expect(voice?.left?.of('a')).toHaveLength(1);
  m.seek({ frame });
  expect(voice?.parked).toBe(true);
  expect(voice?.left).toBeNull();
  m.close();
});

it('wraps a motion on an angle axis when the vector has no rest', () => {
  const m = mix<string, { p?: [number, number] }>(
    kit<{ p?: [number, number] }>({ p: vec([angle(), last<number>()]) }),
  );
  m.sync(0);
  const h = m.cue({
    patch: tween<string, { p?: [number, number] }, [number, number]>('p', {
      from: [350, 0],
      to: [10, 1],
      ms: 100,
      ease: 'linear',
    }),
  });
  m.probe('a');
  expect((h.read('a', 50)?.value as number[] | undefined)?.[0]).toBeCloseTo(360);
  m.close();
});

it('starts a backward owner’s zero-start child again on tape replay', () => {
  const m = mix<string, Pose>(kit({ x: sum() }), { history: { ms: 5000, tape } });
  m.sync(0);
  m.sync(20);
  const owner = m.owns({ rate: -1 });
  const child = m.cue({
    owner,
    start: 0,
    seek: 50,
    patch: patch<string, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }),
  });
  expect(child.state).toBe('live');
  m.sync(30);
  expect(m.probe('a').x).toBe(1);
  m.seek(0);
  m.sync(60);
  expect(m.probe('a').x).toBe(1);
  m.close();
});

it('wakes an untimed cue that was parked before its first waking frame', () => {
  const m = mix<string, Pose>(kit({ x: sum() }), { history: { ms: 5000, tape } });
  m.sync(0);
  m.sync(20);
  expect(m.inert).toBe(true);
  const h = m.cue({ patch: patch<string, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }) });
  expect(h.state).toBe('pending');
  m.seek(0);
  m.sync(60);
  m.sync(80);
  expect(m.probe('a').x).toBe(1);
  m.close();
});

it('retries a failed sample with the original frame gap and one step', () => {
  const m = mix<number, { x: number }>(kit({ x: sum() }), { lanes: false });
  const steps: number[] = [];
  const gaps: number[] = [];
  let fail = false;
  m.sync(0);
  m.cue({
    weight: (_subject, setting) => {
      gaps.push(setting.dt);
      return 1;
    },
    patch: patch<number, { x: number }, object>(
      1000,
      (_p, _subject, setting) => {
        if (fail) {
          fail = false;
          throw new Error('sample');
        }
        return { x: setting.dt };
      },
      {
        writes: ['x'],
        state: () => ({}),
        step: (_state, dt) => {
          steps.push(dt);
        },
      },
    ),
  });
  m.probe(0);
  m.sync(16);
  fail = true;
  expect(() => m.probe(0)).toThrow('sample');
  expect(m.probe(0).x).toBe(16);
  expect(gaps.slice(-2)).toEqual([16, 16]);
  expect(steps.filter((dt) => dt === 16)).toHaveLength(1);
});

it('warns when a patch returns an undeclared enumerable symbol', () => {
  const stray = Symbol('stray');
  const m = mix<string, { x: number }>(kit({ x: sum() }));
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    m.cue({
      patch: patch<string, { x: number }>(100, () => ({ x: 1, [stray]: 2 }), { writes: ['x'] }),
    });
    m.sync(0);
    expect(m.probe('subject').x).toBe(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Symbol(stray)'));
  } finally {
    warn.mockRestore();
    m.close();
  }
});

it.each([false, true])(
  'dates the retry gap to the original read (new paused frame: %s)',
  (paused) => {
    const m = mix<number, { x: number }>(kit({ x: sum() }), { lanes: false, stepMs: 10 });
    const steps: number[] = [];
    let fail = false;
    m.sync(0);
    m.cue({
      patch: patch<number, { x: number }, object>(
        1000,
        (_p, _subject, setting) => {
          if (fail) throw new Error('sample');
          return { x: setting.dt };
        },
        { writes: ['x'], state: () => ({}), step: (_state, dt) => steps.push(dt) },
      ),
    });
    m.probe(0);
    m.sync(15);
    fail = true;
    expect(() => m.probe(0)).toThrow('sample');
    if (paused) {
      m.rate = 0;
      m.sync(30);
    }
    fail = false;
    expect(m.probe(0).x).toBe(paused ? 5 : 15);
    expect(steps).toEqual([10]);
  },
);

it('opens a fresh frame gap when a seek rebuilds the patch state', () => {
  const m = mix<number, { x: number }>(kit({ x: sum() }), { lanes: false, stepMs: 10 });
  m.sync(0);
  const voice = m.cue({
    patch: patch<number, { x: number }, object>(
      1000,
      (_p, _subject, setting) => ({ x: setting.dt }),
      { writes: ['x'], state: () => ({}), step: () => {} },
    ),
  });
  for (const t of [0, 10, 20]) {
    m.sync(t);
    m.probe(0);
  }
  voice.seek(0);
  expect(m.probe(0).x).toBe(0);
});
