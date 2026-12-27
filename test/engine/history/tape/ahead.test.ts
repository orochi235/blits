import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, last, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import type { Mix } from '../../../../src/types.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Part {
  id: string;
}
const K = kit<Pose>({ x: sum() });
const L = kit<Pose>({ x: last() });
const a: Part = { id: 'a' };
const flat = (ms: number, x = 10) =>
  patch<Part, Pose>(ms, () => ({ x }), { writes: ['x'], loop: false });

describe('the copies a read ahead or a timing read is made on', () => {
  it('are placed in the order their mixes are, once an earlier mix has dropped', () => {
    const t = transport();
    const temps = [mix<Part, Pose>(K, { transport: t }), mix<Part, Pose>(K, { transport: t })];
    const first = mix<Part, Pose>(K, { transport: t });
    const second = mix<Part, Pose>(K, { transport: t });
    for (const m of temps) t.drop(m);
    t.sync(0);
    first.cue({ patch: flat(300), score: 's', name: 'lead', anchor: { start: { with: 'go' } } });
    const follower = second.cue({
      patch: flat(300),
      score: 's',
      anchor: { start: { with: { name: 'lead', score: 's' } } },
    });
    first.announce('go', { score: 's' });
    const asked = second.timing(follower);
    t.sync(0);
    expect(asked).toEqual(second.timing(follower));
    expect(asked.state).toBe('shows');
  });
});
