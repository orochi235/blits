import { describe, expect, it } from 'vitest';
import { kit, mul, sum, vec } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { tween } from '../../../src/values/motion/motion.js';
import { patch } from '../../../src/values/motion/patch.js';

// A subject numbered after the lanes qualify is marked from the voices off lanes that name it, and
// only those (`markSubject`, `core.lanes.subjects` D5 D6): one named folds that voice, one not named
// reads from the lanes alone, and both read as a mix with lanes off reads them.

interface Pose {
  gain: number;
  position: number[];
}
const K = kit<Pose>({ gain: mul(), position: vec(2, sum()) });
type Part = { id: number };

/** A fn keeping state, which no lane runs, on `gain`. */
const stateful = () =>
  patch<Part, Pose, { last: number }>(
    1e6,
    (ph, _s, c) => {
      c.state.last = 0.5 * c.state.last + ph;
      return { gain: 1 - c.state.last };
    },
    { writes: ['gain'], state: () => ({ last: 0 }) },
  );

function scene(lanes: boolean) {
  const parts: Part[] = Array.from({ length: 40 }, (_, id) => ({ id }));
  const m = mix<Part, Pose>(K, { lanes, name: 'mark-subject' });
  for (const p of parts)
    m.cue({
      patch: tween('position', { from: [0, 0], to: [p.id, 1], ms: 1e6 }),
      subjects: [p],
    });
  // Off lanes, naming two parts that nothing probes before the lanes qualify.
  const named = [parts[30] as Part, parts[31] as Part];
  m.cue({ patch: stateful(), subjects: named });
  return { m, parts, named };
}

describe('a subject numbered after the lanes qualify', () => {
  it('folds the voice off lanes naming it, and reads the lanes alone where none names it', () => {
    const runs = [scene(true), scene(false)].map(({ m, parts, named }) => {
      const seen: number[][] = [];
      for (let f = 1; f <= 6; f++) {
        m.sync(f * 16);
        // The first parts from the first frame; the named ones, and one named by nothing, from the third.
        const probed =
          f < 3 ? parts.slice(0, 10) : [...parts.slice(0, 10), ...named, parts[35] as Part];
        seen.push(
          probed.flatMap((p) => {
            const pose = m.probe(p);
            return [pose.gain, ...pose.position];
          }),
        );
      }
      return seen;
    });
    expect(runs[0]).toEqual(runs[1]);
    // The named parts took the stateful voice's gain; the one named by nothing kept its rest.
    const last = runs[0]?.at(-1) as number[];
    expect(last[30]).not.toBe(1);
    expect(last[33]).not.toBe(1);
    expect(last[36]).toBe(1);
  });
});
