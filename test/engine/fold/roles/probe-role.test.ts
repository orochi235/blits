import { describe, expect, it } from 'vitest';
import { kit, last, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const at = (x: number) => patch<object, Pose>(0, () => ({ x }), { writes: ['x'] });

describe.each([true, false])('a probe of one role, lanes %s', (lanes) => {
  it('folds that role alone, at the weights the whole fold gives it', () => {
    const m = mix<object, Pose>(K, { lanes });
    const s = {};
    m.cue({ patch: at(10), role: 'hand', weight: 0.25 });
    m.cue({ patch: at(20), role: 'hand', weight: 0.75 });
    m.cue({ patch: at(100) });
    m.cue({ patch: at(1000), role: 'other' });
    m.sync(0);
    expect(m.probe(s, undefined, { role: 'hand' }).x).toBeCloseTo(17.5, 9);
    expect(m.probe(s).x).toBeCloseTo(1117.5, 9);
    expect(m.probe(s, undefined, { role: 'none' }).x).toBe(0);
    m.sync(16);
    expect(m.probe(s, undefined, { role: 'hand' }).x).toBeCloseTo(17.5, 9);
    expect(m.probe(s).x).toBeCloseTo(1117.5, 9);
  });
});

it.each([false, true])(
  'keeps each field of a role with a reused lerp result (array %s)',
  (array) => {
    type Value = { n: number } | number[];
    type Pose = { a?: Value; b?: Value };
    const scratch: Value = array ? [0] : { n: 0 };
    const read = (v: Value) => (Array.isArray(v) ? (v[0] as number) : v.n);
    const value = (n: number): Value => (array ? [n] : { n });
    const channel = last<Value>({
      lerp(a, b, u) {
        const n = read(a) + (read(b) - read(a)) * u;
        if (Array.isArray(scratch)) scratch[0] = n;
        else scratch.n = n;
        return scratch;
      },
    });
    const m = mix<number, Pose>(kit<Pose>({ a: channel, b: channel }), { lanes: false });
    m.sync(0);
    for (const n of [0, 6, 12]) {
      m.cue({
        role: 'r',
        patch: patch<number, Pose>(
          100,
          () => ({
            a: value(n),
            b: value(n + 10),
          }),
          { writes: ['a', 'b'] },
        ),
      });
    }
    expect(m.probe(0)).toEqual({ a: value(6), b: value(16) });
  },
);
