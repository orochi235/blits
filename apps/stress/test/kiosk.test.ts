import { scenarios } from '@stress/registry';
import { expect, test, vi } from 'vitest';
import { VoiceHandle } from '../../../src/engine/voice/handle.js';

test('three simulated minutes with a nap show no drift, no growth, and a return to rest', async () => {
  const entry = scenarios.kiosk;
  if (!entry) throw new Error('kiosk');
  const s = entry.make({ seed: 1, size: 0.05 });
  const buf = new Float64Array(s.width);
  const frames = entry.framesFor?.(0.05) ?? 0;
  expect(frames).toBe(10_800);
  for (let f = 0; f < frames; f++) {
    s.step(f);
    s.read(buf);
  }
  expect((await s.check()).filter((x) => x.kind === 'fail')).toEqual([]);
  expect(s.stats().live).toBe(0);
  s.close();
}, 60_000);

test('seeds differ', () => {
  const entry = scenarios.kiosk;
  if (!entry) throw new Error('kiosk');
  const read = (seed: number) => {
    const s = entry.make({ seed, size: 0.05 });
    const buf = new Float64Array(s.width);
    for (let f = 0; f < 60; f++) s.step(f);
    s.read(buf);
    s.close();
    return buf;
  };
  const a = read(1);
  const b = read(2);
  expect(a.some((v, k) => !Object.is(v, b[k]))).toBe(true);
});

test('starts the old show fading at the incoming show timestamp', () => {
  const fade = vi.spyOn(VoiceHandle.prototype, 'fade');
  const s = scenarios.kiosk?.make({ seed: 1, size: 1 });
  if (!s) throw new Error('kiosk');
  const frameMs = s.frameMs;
  try {
    for (let f = 0; f <= 18_000; f++) s.step(f);
    expect(fade).toHaveBeenCalledTimes(1);
    expect(fade).toHaveBeenCalledWith({ at: 18_000 * frameMs + 30 * 60_000 - frameMs });
  } finally {
    s.close();
    fade.mockRestore();
  }
});
