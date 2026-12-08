import { describe, expect, it } from 'vitest';
import { type Read, runCoast as run } from '../landing.js';
import { rng } from './fuzz/rng.js';

describe("settleOn: 'speed'", () => {
  it('agrees with the coast it stops, at random speeds, time constants, settles and frame rates', () => {
    const r = rng(0x5e771e);
    for (let n = 0; n < 60; n++) {
      const v0 = [(r.f() - 0.5) * 2000, (r.f() - 0.5) * 2000];
      const x0 = [(r.f() - 0.5) * 100, (r.f() - 0.5) * 100];
      const tau = 0.05 + r.f() * 4;
      const settle = 10 ** (-3 + r.f() * 3);
      const settleBy = r.pick(['axis', 'length'] as const);
      const step = 4 + r.i(30);
      const { frames, landedAt } = run(
        x0,
        v0,
        tau,
        settle,
        settleBy,
        step,
        r.pick(['spring', 'glide'] as const),
      );
      const slow = (v: number[]) =>
        settleBy === 'length'
          ? Math.hypot(...v) <= settle
          : v.every((vi) => Math.abs(vi) <= settle);
      // The frame it lands is the first whose coast is that slow.
      const first = frames.find((f) => {
        const e = Math.exp(-f.t / 1000 / tau);
        return slow(v0.map((vi) => vi * e));
      });
      expect(landedAt, `case ${n}`).toBe(first?.t);
      // And it never moves past where it stops, or back.
      const end = (frames[frames.length - 1] as { read: Read }).read.value;
      for (let i = 0; i < 2; i++) {
        const dir = Math.sign(v0[i] as number);
        for (const f of frames)
          expect(((end[i] as number) - (f.read.value[i] as number)) * dir).toBeGreaterThanOrEqual(
            -1e-9,
          );
      }
    }
  });
});
