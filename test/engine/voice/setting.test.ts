import { expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { packHeld, unpackHeld } from '../../../src/engine/history/pack.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { VoiceHandle } from '../../../src/engine/voice/handle.js';
import { patch } from '../../../src/values/motion/patch.js';

it('restores nested keeps to the owners that entered their initializers', () => {
  const outer = {};
  const inner = {};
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
  expect(voice.setting.keep(outer, () => ({ x: 0 }))).toEqual({ x: 1 });
  expect(voice.setting.keep(inner, () => ({ y: 0 }))).toEqual({ y: 2 });
  m.close();
});
