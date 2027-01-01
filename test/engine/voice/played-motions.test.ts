import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { VoiceHandle } from '../../../src/engine/voice/handle.js';
import { tween } from '../../../src/values/motion/motion.js';

type P = { x: number };
const ramp = (ms: number) => tween<string, P>('x', { from: 0, to: 10, ms });
const mixed = (history: boolean) =>
  mix<string, P>(
    kit({ x: sum() }),
    history ? { history: { ms: 1e4, tape } } : {},
  ) as unknown as Mixer<string, P>;
const cued = (m: ReturnType<typeof mixed>, ms: number) => {
  const patch = ramp(ms);
  const h = m.cue({ patch, subjects: ['a'] });
  const motion = VoiceHandle.voiceOf(h as VoiceHandle<string, P>)?.motion;
  if (motion === undefined) throw new Error('a tween plays a motion');
  return { h, patch, motion };
};

it.each([false, true])(
  'finds a motion once while it plays and after it left, history: %s',
  (history) => {
    const m = mixed(history);
    m.sync(0);
    const { h, patch, motion } = cued(m, 1000);
    m.probe('a');
    expect([...m.playedMotions]).toEqual([motion]);
    h.fade({ over: 0 });
    m.sync(10);
    expect(m.playing.has(motion)).toBe(false);
    expect([...m.playedMotions]).toEqual([motion]);
    m.cue({ patch, subjects: ['a'] });
    expect([...m.playedMotions]).toEqual([motion]);
    m.close();
  },
);

it('finds a motion a seek took back to before its cue, and once after it is cued again', () => {
  const m = mixed(true);
  m.sync(0);
  m.sync(100);
  const { motion } = cued(m, 1000);
  m.sync(200);
  m.probe('a');
  m.seek(50);
  expect(m.playing.has(motion)).toBe(false);
  expect([...m.playedMotions]).toContain(motion);
  m.seek(200);
  expect([...m.playedMotions].filter((p) => p === motion)).toHaveLength(1);
  m.close();
});

it.each(['playing', 'left'])('lets a dropped subject go from a motion that is %s', (when) => {
  const m = mixed(false);
  m.sync(0);
  const { h, motion } = cued(m, 1000);
  m.sync(10);
  m.probe('a');
  expect(motion.holds('a')).toBe(true);
  if (when === 'left') {
    h.fade({ over: 0 });
    m.sync(20);
  }
  m.drop('a');
  expect(motion.holds('a')).toBe(false);
  m.close();
});

it('refuses a read ahead over a drop from a motion still playing', () => {
  const m = mixed(true);
  m.sync(0);
  cued(m, 1000);
  m.sync(10);
  m.probe('a');
  m.sync(100);
  m.drop('a');
  m.sync(200);
  m.seek(50);
  expect(m.probe('a').x).toBeGreaterThan(0);
  expect(() => m.project(150).probe('a')).toThrow('a drop of a subject a motion patch holds');
  m.close();
});

it('lists a motion once however often it left, and lets repeats go as it grows', () => {
  const m = mixed(false);
  m.sync(0);
  const patch = ramp(1000);
  const first = m.cue({ patch, subjects: ['a'] });
  const motion = VoiceHandle.voiceOf(first as VoiceHandle<string, P>)?.motion;
  first.fade({ over: 0 });
  for (let t = 1; t < 500; t++) {
    m.sync(t);
    m.cue({ patch, subjects: ['a'] }).fade({ over: 0 });
  }
  m.sync(500);
  const { left } = m.playedMotions as unknown as { left: unknown[] };
  expect(left.length).toBeLessThan(64);
  expect([...m.playedMotions]).toEqual([motion]);
  m.close();
});
