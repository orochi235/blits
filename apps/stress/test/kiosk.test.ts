import { scenarios } from '@stress/registry';
import { expect, test } from 'vitest';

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
