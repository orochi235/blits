import { expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { packHeld, unpackHeld } from '../../../src/engine/history/pack.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { VoiceHandle } from '../../../src/engine/voice/handle.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

it('restores nested keeps to the owners that entered their initializers', () => {
  const outer = {};
  const inner = {};
  const later = {};
  const m = mix<string, { x: number }>(kit({ x: sum() }), { lanes: false });
  m.sync(0);
  const h = m.cue({
    patch: patch<string, { x: number }>(
      0,
      (_p, _s, setting) => {
        const a = setting.keep(outer, () => {
          setting.keep(inner, () => ({ y: 2 }));
          return { x: 1 };
        });
        return { x: a.x };
      },
      { writes: ['x'] },
    ),
  }) as VoiceHandle<string, { x: number }>;
  expect(m.probe('part').x).toBe(1);
  const voice = VoiceHandle.voiceOf(h);
  const held = voice?.subjects.get('part');
  if (!voice || !held) throw new Error('missing subject record');
  voice.keepOn = unpackHeld(voice, packHeld(voice, held));
  expect(
    voice.setting.keep(outer, () => {
      expect(voice.setting.keep(inner, () => ({ y: 0 }))).toEqual({ y: 2 });
      return { x: 0 };
    }),
  ).toEqual({ x: 1 });
  expect(voice.setting.keep(later, () => 3)).toBe(3);
  expect(voice.setting.keep(inner, () => ({ y: 0 }))).toEqual({ y: 2 });
  m.close();
});

it('keeps the outer subject and deferred timing across a nested probe', () => {
  const owner = {};
  const m = mix<string, { x: number }>(kit({ x: sum() }), { lanes: false });
  m.sync(0);
  m.cue({
    patch: patch<string, { x: number }, string>(
      100,
      (_p, s, setting) => {
        if (s === 'a') {
          expect(m.probe('b').x).toBe(1);
          expect(setting.state).toBe('a');
          expect(setting.elapsed).toBe(20);
        }
        const count = setting.keep(owner, () => ({ n: 0 }));
        return { x: ++count.n };
      },
      { writes: ['x'], state: (s) => s },
    ),
    stagger: (s) => (s === 'a' ? 0 : 10),
  });
  m.sync(20);
  expect(m.probe('a').x).toBe(1);
  m.close();
});

it('samples each fixed step on the clock that ran at its timestamp', () => {
  const m = mix<string, { x: number }>(kit({ x: sum() }), { stepMs: 25, lanes: false });
  const steps: number[][] = [];
  m.sync(0);
  const h = m.cue({
    patch: patch<string, { x: number }, object>(50, () => ({ x: 1 }), {
      writes: ['x'],
      state: () => ({}),
      step: (_state, _dt, _subject, s) => steps.push([s.timestamp, s.elapsed, s.pass]),
    }),
    loop: true,
  });
  m.probe('a');
  m.sync(50);
  h.rate = 2;
  m.sync(75);
  m.probe('a');
  expect(steps).toEqual([
    [25, 25, 0],
    [50, 50, 1],
    [75, 100, 2],
  ]);
  m.close();
});

it('is made by the first read, not by the cue', () => {
  const m = mix<string, { x: number }>(kit({ x: sum() }));
  m.sync(0);
  const stops = [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: 1 } },
  ];
  const h = m.cue({ patch: keys<string, { x: number }>(100, stops) });
  m.sync(50);
  const voice = VoiceHandle.voiceOf(h as VoiceHandle<string, { x: number }>);
  expect(voice?.settingMade).toBeNull();
  expect(m.probe('part').x).toBe(0.5);
  expect(voice?.settingMade).not.toBeNull();
  m.close();
});

it.each([false, true])('gives its times to a spread, with a step: %s', (steps) => {
  const m = mix<string, { x: number }>(kit({ x: sum() }), { lanes: false });
  const seen: number[][] = [];
  m.sync(0);
  const at = (_p: number, _s: string, setting: object) => {
    const { elapsed, pass, timestamp } = { ...setting } as Record<string, number>;
    seen.push([timestamp as number, elapsed as number, pass as number]);
    return { x: 1 };
  };
  const plain = patch<string, { x: number }>(50, at, { writes: ['x'] });
  const stepping = patch<string, { x: number }, object>(50, at, {
    writes: ['x'],
    state: () => ({}),
    step: () => {},
  });
  m.cue({ patch: steps ? stepping : plain, loop: true });
  for (const t of [20, 70, 120]) {
    m.sync(t);
    m.probe('a');
  }
  expect(seen).toEqual([
    [20, 20, 0],
    [70, 70, 1],
    [120, 120, 2],
  ]);
  m.close();
});

it('rolls back nested keeps when their initializer fails', () => {
  const outer = {};
  const inner = {};
  const fallback = {};
  const m = mix<string, { x: number }>(kit({ x: sum() }), { lanes: false });
  m.sync(0);
  const h = m.cue({
    patch: patch<string, { x: number }>(
      0,
      (_p, _s, setting) => {
        try {
          setting.keep(outer, () => {
            setting.keep(inner, () => 3);
            throw new Error('no optional state');
          });
        } catch {
          return { x: setting.keep(fallback, () => 7) };
        }
        return { x: 0 };
      },
      { writes: ['x'] },
    ),
  }) as VoiceHandle<string, { x: number }>;
  expect(m.probe('part').x).toBe(7);
  const voice = VoiceHandle.voiceOf(h);
  const held = voice?.subjects.get('part');
  if (!voice || !held) throw new Error('missing subject record');
  const packed = packHeld(voice, held);
  expect(packed.kept).toEqual([7]);
  delete packed.keepScope;
  voice.keepOn = unpackHeld(voice, packed);
  expect(voice.setting.keep({}, () => 0)).toBe(7);
  m.close();
});
