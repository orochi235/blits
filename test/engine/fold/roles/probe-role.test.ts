import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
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
