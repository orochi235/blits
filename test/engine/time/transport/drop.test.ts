import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Part {
  id: string;
}
const part: Part = { id: 'a' };
const KIT = kit<Pose>({ x: sum() });
const climb = (ms: number) =>
  patch<Part, Pose>(ms, (phase) => ({ x: phase * 10 }), { writes: ['x'] });

describe('a mix dropped from a transport', () => {
  it('wakes its listeners after a seek back past a drop a sync replayed', () => {
    const t = transport({ history: { ms: 100_000, tape } });
    const a = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
    mix<Part, Pose>(KIT, { transport: t, name: 'b' });
    t.sync(0);
    t.sync(100);
    t.drop(a);
    t.sync(200);
    t.seek(50);
    t.sync(300);
    t.seek(50);
    let woke = 0;
    a.onWake(() => woke++);
    a.cue({ patch: climb(100), subjects: [part] });
    expect(woke).toBe(1);
  });
});
