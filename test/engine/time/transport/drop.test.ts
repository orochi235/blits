import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { level } from '../../../../src/engine/mix/signals/signals.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';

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

describe("a booker's take that drops its own mix", () => {
  it('leaves the next mix booked in the same sync', () => {
    const t = transport();
    const a = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
    const b = mix<Part, Pose>(KIT, { transport: t, name: 'b' });
    let took = 0;
    a.book({
      clock: () => 0,
      ahead: 100,
      late: 40,
      take: () => {
        t.drop(a);
        return undefined;
      },
    });
    b.book({
      clock: () => 0,
      ahead: 100,
      late: 40,
      take: () => {
        took++;
        return undefined;
      },
    });
    t.sync(0);
    a.announce('go', { at: 50 });
    b.announce('go', { at: 50 });
    t.sync(16);
    expect(took).toBe(1);
  });
});

describe('dropping a mix', () => {
  it('cancels what its bookers booked ahead', () => {
    const t = transport();
    const a = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
    let host = 0;
    let canceled = false;
    a.book({
      clock: () => host,
      ahead: 100,
      late: 40,
      take: () => ({
        cancel: () => {
          canceled = true;
        },
      }),
    });
    t.sync(0);
    a.announce('go', { at: 80 });
    host = 16;
    t.sync(16);
    t.drop(a);
    expect(canceled).toBe(true);
  });

  it('leaves it asleep when the input it waited on changes', () => {
    const t = transport();
    const a = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
    const k = level<Part>(0.5);
    const held = keys<Part, Pose>(100, [
      { at: 0, delta: { x: 10 } },
      { at: 1, delta: { x: 10 } },
    ]);
    a.cue({ patch: held, weight: k, freeze: 'after' });
    t.sync(0);
    t.sync(200);
    expect(t.inert).toBe(true);
    let woke = 0;
    a.onWake(() => woke++);
    t.drop(a);
    k.set(1);
    expect(woke).toBe(0);
  });
});

describe("a dropped mix's announced marks", () => {
  it('leave the list, and a seek back to before the drop finds them again', () => {
    const t = transport({ history: { ms: 100_000, tape } });
    const a = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
    t.sync(100);
    a.announce('m');
    t.sync(116);
    t.drop(a);
    expect(t.marks(100, 100)).toEqual([]);
    t.seek(108);
    expect(t.marks(100, 100).map((m) => m.name)).toEqual(['m']);
  });
});
