import { scenarios } from '@stress/registry';
import { expect, test } from 'vitest';

const play = async (name: string, size: number, frames: number, seed = 1, lanes?: boolean) => {
  const entry = scenarios[name];
  if (!entry) throw new Error(name);
  const s = entry.make({ seed, size, lanes });
  const buf = new Float64Array(s.width);
  const trace: number[][] = [];
  for (let f = 0; f < frames; f++) {
    s.step(f);
    s.read(buf);
    s.verify?.(f);
    trace.push(Array.from(buf));
    await null;
  }
  return { s, trace };
};

test('sampled stops of the presenter, and frames mid-build, read as a fresh deck sought straight there', async () => {
  const { s } = await play('deck', 0.25, 900);
  const found = await s.check();
  expect(found.filter((f) => f.kind === 'fail')).toEqual([]);
  const stats = s.stats();
  expect(stats.checked).toBeGreaterThan(5);
  // Every mid-build slot is filled, however many settled frames were offered.
  expect(stats.checkedMid).toBe(20);
  expect(stats.backs).toBeGreaterThan(0);
  expect(stats.mids).toBeGreaterThan(0);
  expect(stats.resolutions).toBeGreaterThan(0);
  s.close();
});

test('a run that ends before the first press still checks the opening entrance', async () => {
  const { s } = await play('deck', 0.05, 20);
  try {
    expect(await s.check()).toEqual([]);
    expect(s.stats()).toMatchObject({ checked: 20, checkedMid: 20, seeks: 0, superseded: 0 });
  } finally {
    s.close();
  }
});

test('the same seed plays the same bits, lanes on or off', async () => {
  const a = await play('deck', 0.25, 400, 5);
  const b = await play('deck', 0.25, 400, 5, false);
  expect(a.trace.every((row, f) => row.every((v, k) => Object.is(v, b.trace[f]?.[k])))).toBe(true);
  a.s.close();
  b.s.close();
});

test('settled and anytime samples check each frame once, even on repeated checks', async () => {
  const { s } = await play('deck', 0.05, 80, 0);
  try {
    expect(await s.check()).toEqual([]);
    expect(s.stats().checked).toBe(40);
    const stats = s.stats();
    expect(await s.check()).toEqual([]);
    expect(s.stats()).toEqual(stats);
  } finally {
    s.close();
  }
});
