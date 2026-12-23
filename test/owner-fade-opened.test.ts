import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, type Mix, mix, type OwnerSpec, patch, sum } from '../src/index.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const subject = {};

const openings: Record<string, OwnerSpec<object>> = {
  'by its remap': { start: 100, remap: { window: [50, 150], length: 100 } },
  'by a seek at its cue': { start: 100, seek: 50 },
};

describe('a child whose start its owner opens past fades in from when the owner starts', () => {
  for (const [name, spec] of Object.entries(openings))
    for (const lanes of [true, false])
      for (const nested of [false, true])
        it(`${name}, lanes ${lanes ? 'on' : 'off'}${nested ? ', nested' : ''}`, () => {
          const m: Mix<object, Pose> = mix(K, { lanes, history: { ms: 5000, tape } });
          m.sync(0);
          let owner = m.owns(spec);
          if (nested) owner = m.owns({ owner, start: 0 });
          const flat = patch<object, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] });
          m.cue({ patch: flat, owner, start: 0, fade: { in: 40 } });
          const read = (from: number) =>
            [90, 100, 120, 140, 160].map((t) => {
              m.sync(from + t);
              return m.probe(subject).x;
            });
          expect(read(0)).toEqual([0, 0, 0.5, 1, 1]);
          m.seek(80);
          expect(read(80)).toEqual([0, 0, 0.5, 1, 1]);
        });

  it('but not again for one an owner cued late joins partway', () => {
    const m = mix<object, Pose>(K);
    m.sync(0);
    const outer = m.owns({});
    m.sync(100);
    const owner = m.owns({ owner: outer, start: 0 });
    const flat = patch<object, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] });
    m.cue({ patch: flat, owner, start: 0, fade: { in: 40 } });
    m.sync(110);
    expect(m.probe(subject).x).toBe(1);
  });
});
