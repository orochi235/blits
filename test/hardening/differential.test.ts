import { describe, expect, it } from 'vitest';
import { diverge, type SceneOptions, scene } from './fuzz/scene.js';

interface Sweep {
  name: string;
  options: SceneOptions;
  seeds: number;
  /** Seeds left out, each with why. */
  skip?: Record<number, string>;
}
const SWEEPS: Sweep[] = [
  { name: 'default', options: {}, seeds: 2000 },
  { name: 'many subjects', options: { many: true }, seeds: 1000 },
  { name: 'owners', options: { owners: true }, seeds: 2000 },
  { name: 'pull', options: { pull: true }, seeds: 1500 },
  {
    name: 'history',
    options: { history: true },
    seeds: 1000,
  },
  { name: 'seek', options: { seek: true }, seeds: 2000 },
];

describe('lanes on and off read the same', () => {
  for (const { name, options, seeds, skip = {} } of SWEEPS)
    it(`${name}: seeds 1..${seeds}`, () => {
      const failed: string[] = [];
      for (let seed = 1; seed <= seeds; seed++) {
        if (skip[seed]) continue;
        const d = diverge(scene(seed, options));
        if (d)
          failed.push(
            `seed ${seed}, options ${JSON.stringify(options)}, reading ${d.line}\n  off: ${d.off}\n  on:  ${d.on}`,
          );
      }
      expect(failed.slice(0, 3), 'shrink one with shrink(seed, options) in fuzz/scene.ts').toEqual(
        [],
      );
    }, 180_000);
});
