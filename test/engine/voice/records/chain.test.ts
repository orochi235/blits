import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { VoiceHandle } from '../../../../src/engine/voice/handle.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Part {
  enabled?: boolean;
}
interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const one = patch<Part, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] });
const zero = patch<Part, Pose>(1000, () => ({ x: 0 }), { writes: ['x'] });

describe('voice records', () => {
  it('retains the number across a failed first link so drop can release it', () => {
    const m = mix<Part, Pose>(K, { lanes: true }) as Mixer<Part, Pose>;
    const a = {};
    m.cue({
      patch: one,
      target: () => {
        throw new Error('target');
      },
    });
    m.sync(0);
    for (let i = 0; i < 8; i++) expect(() => m.probe(a)).toThrow('target');
    expect(m.lanes?.live).toBe(1);
    m.drop(a);
    expect(m.lanes?.live).toBe(0);
  });

  it.each([true, false])('uses the first target answer on lookups (lanes: %s)', (lanes) => {
    const m = mix<Part, Pose>(K, { lanes }) as Mixer<Part, Pose>;
    const a = { enabled: true };
    const b = { enabled: false };
    let calls = 0;
    const h = m.cue({
      patch: one,
      target: (s) => {
        calls++;
        return s.enabled === true;
      },
    });
    m.sync(0);
    expect(m.probe(a).x).toBe(1);
    expect(m.probe(b).x).toBe(0);
    a.enabled = false;
    b.enabled = true;
    const voice = VoiceHandle.voiceOf(h as VoiceHandle<Part, Pose>);
    expect(voice).toBeDefined();
    if (voice === null) return;
    expect(m.aims(voice, a)).toBe(true);
    expect(m.aims(voice, b)).toBe(false);
    expect(calls).toBe(2);
  });

  it.each([true, false])(
    'restores a target rejection already seen at the cut (lanes: %s)',
    (lanes) => {
      const m = mix<Part, Pose>(K, { lanes, history: { ms: 1000, tape } });
      const a = { enabled: false };
      m.cue({ patch: one, target: (s) => s.enabled === true });
      m.sync(0);
      m.sync(16);
      expect(m.probe(a).x).toBe(0);
      m.sync(32);
      m.probe(a);
      m.sync(48);
      a.enabled = true;
      m.seek(32);
      expect(m.probe(a).x).toBe(0);
      m.seek(0);
      expect(m.probe(a).x).toBe(0);
    },
  );

  it.each([false, true])('refuses a cue inside a target callback (named: %s)', (named) => {
    const m = mix<Part, Pose>(K, { lanes: false });
    const a = {};
    m.sync(0);
    if (!named) for (let i = 0; i < 32; i++) m.cue({ patch: zero });
    m.probe(a);
    if (!named) for (let i = 0; i < 31; i++) m.cue({ patch: zero });
    m.cue({
      patch: one,
      target: () => {
        m.cue(named ? { patch: one, subjects: [a] } : { patch: one });
        return true;
      },
    });
    expect(() => m.probe(a)).toThrow('blits: cannot cue inside a patch, easing or signal');
  });

  it('releases a retired voice from its steps and releases the successor from its record', () => {
    const m = mix<Part, Pose>(K, { lanes: false }) as Mixer<Part, Pose>;
    const a = {};
    const first = m.cue({ patch: patch<Part, Pose>(24, () => ({ x: 1 }), { writes: ['x'] }) });
    m.cue({ patch: one });
    m.sync(0);
    m.sync(16);
    m.probe(a);
    const voice = VoiceHandle.voiceOf(first as VoiceHandle<Part, Pose>);
    const held = voice?.subjects.get(a);
    expect(held?.next).toBeTruthy();
    m.sync(32);
    m.probe(a);
    expect(held?.next).toBeNull();
    expect((m.steps as unknown as { voices: unknown[] }).voices).not.toContain(voice);
  });

  it('keeps one early record through rebuilds and removes it on drop', () => {
    const m = mix<Part, Pose>(K, { lanes: false });
    const a = {};
    const h = m.cue({
      patch: patch<Part, Pose, { n: number }>(1000, (_p, _s, setting) => ({ x: setting.state.n }), {
        state: () => ({ n: 1 }),
        writes: ['x'],
      }),
      stagger: () => 500,
      freeze: 'before',
    });
    m.sync(0);
    m.probe(a);
    h.rate = 0;
    for (let i = 0; i < 8; i++) {
      h.seek(0);
      m.probe(a);
    }
    const voice = VoiceHandle.voiceOf(h as VoiceHandle<Part, Pose>);
    expect(voice?.early?.size).toBe(1);
    m.drop(a);
    expect(voice?.early).toBeNull();
  });
});

it('publishes a subject’s number before a nested probe from its target', () => {
  const m = mix<string, Pose>(K, { lanes: true }) as Mixer<string, Pose>;
  let nested = false;
  const p = patch<string, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] });
  m.cue({
    patch: p,
    target: (subject) => {
      if (!nested) {
        nested = true;
        m.probe(subject);
        nested = false;
      }
      return true;
    },
  });
  m.sync(0);
  for (const subject of ['a', 'b', 'c']) {
    expect(m.probe(subject).x).toBe(1);
    expect(m.chained).toBe(1);
    expect(m.lanes?.live).toBe(1);
    m.drop(subject);
    expect(m.chained).toBe(0);
    expect(m.lanes?.live).toBe(0);
  }
});

it.each([false, true])(
  'keeps the old chain intact after a target fails, force full relink %s',
  (all) => {
    const m = mix<Part, Pose>(K, { lanes: false }) as Mixer<Part, Pose>;
    const a = {};
    m.sync(0);
    const first = m.cue({ patch: one });
    const second = m.cue({ patch: one });
    expect(m.probe(a).x).toBe(2);
    const oldHead = m.chains.get(a);
    const unchanged = oldHead?.next;
    expect(unchanged).toBeTruthy();
    first.fade({ over: 0 });
    m.sync(16);
    let fail = true;
    m.cue({
      patch: one,
      target: () => {
        if (fail) throw new Error('target failed');
        return true;
      },
    });
    if (all) m.steps.push(null, ++m.version);
    expect(() => m.probe(a)).toThrow('target failed');
    expect(oldHead?.next).toBe(unchanged);
    fail = false;
    expect(m.probe(a).x).toBe(2);
    expect(second.weightOf(a)).toBe(1);
  },
);

it.each(['strings', 'objects'])('counts each waiting origin once for %s', (kind) => {
  const m = mix<string | Part, Pose>(K, { lanes: false });
  const near = kind === 'strings' ? 'near' : {};
  const far = kind === 'strings' ? 'far' : {};
  const h = m.cue({
    patch: patch<string | Part, Pose, object>(1000, () => ({ x: 1 }), {
      state: () => ({}),
      writes: ['x'],
    }),
    stagger: (s) => (s === near ? 100 : 10000),
    loop: true,
    freeze: 'before',
  });
  m.sync(0);
  m.probe(near);
  m.probe(far);
  h.seek(0);
  m.probe(far);
  const voice = VoiceHandle.voiceOf(h as VoiceHandle<string | Part, Pose>);
  expect(voice?.early?.size).toBe(2);
  m.drop(far);
  m.sync(110);
  expect(voice?.early).toBeNull();
  m.close();
});

it.each([true, false])('hides a parked chain from a nested target probe (lanes %s)', (lanes) => {
  const m = mix<Part, Pose>(K, { lanes, history: { ms: 1000, tape } });
  const a = {};
  m.sync(0);
  m.sync(100);
  m.cue({ patch: one, freeze: 'before' });
  expect(m.probe(a).x).toBe(1);
  m.sync(120);
  m.seek(0);
  let fail = true;
  m.cue({
    patch: one,
    target: (subject) => {
      const reached = m.probe(subject).x === 0;
      if (fail) {
        fail = false;
        throw new Error('target');
      }
      return reached;
    },
  });
  expect(() => m.probe(a)).toThrow('target');
  expect(m.probe(a).x).toBe(1);
  m.close();
});

it.each([true, false])(
  'keeps both nested and outer state on the same subject (lanes %s)',
  (lanes) => {
    const m = mix<string, Pose>(K, { lanes });
    let nested = false;
    let first = true;
    const outer = {};
    const inner = {};
    m.sync(0);
    m.cue({
      patch: patch<string, Pose>(
        500,
        (_phase, subject, setting) => {
          if (nested) {
            return { x: ++setting.keep(inner, () => ({ n: 0 })).n };
          }
          if (first) {
            first = false;
            nested = true;
            m.probe(subject);
            nested = false;
          }
          return { x: ++setting.keep(outer, () => ({ n: 0 })).n };
        },
        { writes: ['x'] },
      ),
    });
    expect(m.probe('a').x).toBe(1);
    m.sync(20);
    expect(m.probe('a').x).toBe(2);
    m.close();
  },
);

it('keeps a borrowed subject slot stable across a nested pull', () => {
  const m = mix<string, Pose>(kit({ x: { ...sum(), merge: (a, b) => a + b } }), {
    lanes: true,
  }) as Mixer<string, Pose>;
  let nested = false;
  let exercise = false;
  let slot = -1;
  m.sync(0);
  m.cue({
    patch: patch<string, Pose>(
      500,
      (_phase, subject) => {
        if (exercise && !nested && subject === 'a') {
          nested = true;
          m.pull(['a'], { x: new Float64Array(1) });
          nested = false;
          expect(m.chains.get('a')?.slot).toBe(slot);
        }
        return { x: 1 };
      },
      { writes: ['x'] },
    ),
  });
  m.probe('dummy');
  m.probe('a');
  m.probe('b');
  slot = m.chains.get('a')?.slot ?? -1;
  expect(slot).toBeGreaterThan(0);
  m.drop('dummy');
  m.sync(20);
  exercise = true;
  m.probe('a');
  m.close();
});

it('keeps both target answers before first sight, with fresh patch state', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  const a = { enabled: true };
  const b = { enabled: false };
  let calls = 0;
  m.sync(0);
  m.cue({
    target: (subject) => {
      calls++;
      return subject.enabled === true;
    },
    patch: patch<Part, Pose, { count: number }>(
      100,
      (_phase, _subject, setting) => ({ x: ++setting.state.count }),
      { writes: ['x'], state: () => ({ count: 0 }) },
    ),
  });
  m.sync(16);
  m.sync(32);
  expect(m.probe(a).x).toBe(1);
  expect(m.probe(b).x).toBe(0);
  m.sync(48);
  expect(m.probe(a).x).toBe(2);
  a.enabled = false;
  b.enabled = true;
  expect(m.project(16).probe(a).x).toBe(1);
  expect(m.project(16).probe(b).x).toBe(0);
  m.seek(16);
  expect(m.probe(a).x).toBe(1);
  expect(m.probe(b).x).toBe(0);
  expect(calls).toBe(2);
  m.close();
});
