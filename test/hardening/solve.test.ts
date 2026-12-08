import { describe, expect, it } from 'vitest';
import { kit, sum, vec } from '../../src/engine/fold/channels.js';
import { mix } from '../../src/engine/mix/mixer.js';
import type { Handle } from '../../src/types.js';
import { solveSpring } from '../../src/values/motion/laws/solve.js';
import { spring } from '../../src/values/motion/motion.js';
import { rng } from './fuzz/rng.js';

interface Pose {
  p: number[];
}
const K = kit<Pose>({ p: vec(2, sum()) });
const a = { id: 'a' };

describe('solveSpring', () => {
  it('moves as a spring cued with the same options does, frame by frame, and lands with it', () => {
    const r = rng(0x5017e);
    for (let n = 0; n < 120; n++) {
      const kind = r.pick(['spring', 'critical', 'coast', 'slow', 'drift'] as const);
      const stiffness =
        kind === 'coast' || kind === 'slow' || kind === 'drift' ? 0 : 20 + r.f() * 400;
      const mass = 0.2 + r.f() * 3;
      const damping =
        kind === 'drift'
          ? 0
          : kind === 'critical'
            ? 2 * Math.sqrt(stiffness * mass)
            : 2 + r.f() * 60;
      const from = [(r.f() - 0.5) * 400, (r.f() - 0.5) * 400];
      const opts = {
        from,
        to: kind === 'spring' || kind === 'critical' ? [r.f() * 50, -r.f() * 50] : from,
        velocity: [(r.f() - 0.5) * 3000, (r.f() - 0.5) * 3000],
        stiffness,
        damping,
        mass,
        settle: 10 ** (-4 + r.f() * 3),
        settleBy: r.pick(['axis', 'length'] as const),
        ...(kind === 'slow' && { settleOn: 'speed' as const }),
      };
      const patch = spring<typeof a, Pose, number[]>('p', opts);
      const m = mix<typeof a, Pose>(K);
      const h: Handle<typeof a> = m.cue({ patch });
      const run = solveSpring(opts);
      const x = new Float64Array(2);
      const v = new Float64Array(2);
      // The mix lands at the first frame it finds still; the run at the first time it is still.
      let landed = false;
      for (let t = 0; t <= 20_000; t += 16) {
        m.sync(t);
        m.probe(a);
        const still = run.at(t, x, v);
        if (landed) expect(still).toBe(true);
        landed = still;
        if (!still && !h.landed) {
          const read = patch.read(a, t) as { value: number[]; velocity: number[] };
          for (let i = 0; i < 2; i++) {
            expect(x[i]).toBeCloseTo(read.value[i] as number, 9);
            expect(v[i]).toBeCloseTo(read.velocity[i] as number, 9);
          }
          expect(run.landsIn(t)).toBeGreaterThanOrEqual(h.landsIn * (1 - 1e-9) - 1e-6);
        }
        if (still && h.landed) break;
      }
      const lands = run.landsIn(0);
      if (lands === Number.POSITIVE_INFINITY) continue;
      expect(run.at(lands, x, v)).toBe(true);
      if (lands > 0) expect(run.at(lands * (1 - 1e-6), x, v)).toBe(false);
    }
  });
});
