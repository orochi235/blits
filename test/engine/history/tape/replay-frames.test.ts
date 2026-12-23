import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import { patch } from '../../../../src/values/motion/patch.js';

// A replayed frame moves the mixes the sync it plays again moved, and in the same order.

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const history = { ms: 10_000, tape };
const dot = { id: 'dot' };
const one = patch<object, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] });

describe('a replayed frame', () => {
  it('places an anchor against a start another mix repins in that frame', () => {
    const t = transport({ history });
    const a = mix<object, Pose>(K, { transport: t, name: 'a' });
    const b = mix<object, Pose>(K, { transport: t, name: 'b' });
    t.sync(0);
    b.cue({ patch: one, name: 'src', score: 'show', start: 50, loop: false });
    const f = a.cue({
      patch: one,
      loop: false,
      anchor: { start: { with: { score: 'show', name: 'src' } } },
    });
    t.sync(10);
    t.rate = 0.5;
    t.sync(50);
    const states: string[] = [];
    b.call('read', () => states.push(f.state));
    const live = a.probe(dot).x;
    t.seek(0);
    expect(t.project(30).of(a).probe(dot).x).toBe(live);
    t.seek(30);
    expect([live, ...states]).toEqual([1, 'live', 'live']);
  });

  it('leaves a gridded mix alone where the sync kept its sample', () => {
    const t = transport({ history });
    let asked = 0;
    const a = mix<object, Pose>(K, {
      transport: t,
      name: 'a',
      grid: 100,
      reduce: () => {
        asked++;
        return false;
      },
    });
    const b = mix<object, Pose>(K, { transport: t, name: 'b' });
    const at: number[] = [];
    t.sync(0);
    a.cue({ patch: one });
    t.sync(100);
    t.sync(130);
    b.call('ask', () => at.push(asked));
    t.sync(160);
    const live = asked;
    t.seek(100);
    asked = 0;
    t.project(130).of(a).probe(dot);
    const projected = asked;
    asked = at[0] as number;
    t.sync(190);
    expect(at).toEqual([live, live]);
    expect(projected).toBe(0);
  });

  it('lands what waits where a sync at the same host time landed it', () => {
    const m = mix<object, Pose>(K, { history });
    m.sync(0);
    m.sync(100);
    const f = m.cue({ patch: one, anchor: { start: { with: { name: 'src' } } } });
    m.cue({ patch: one, name: 'src', start: -50 });
    const states: string[] = [];
    m.sync(100);
    m.call('read', () => states.push(`${f.state} ${m.probe(dot).x}`));
    m.sync(200);
    m.seek(0);
    expect(m.project(150).probe(dot).x).toBe(2);
    m.seek(150);
    expect(states).toEqual(['live 2', 'live 2']);
  });
});
