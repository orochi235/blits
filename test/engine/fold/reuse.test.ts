import { expect, it } from 'vitest';
import { Reuse, reusesHeld } from '../../../src/engine/fold/channels.js';
import { kit, mix, patch, sum, vec } from '../../../src/index.js';
import type { Channel } from '../../../src/types.js';

it.each(['copy', 'merge', 'scale', 'lerp', 'fold'] as const)(
  'answers afresh as a channel’s %s is replaced and put back',
  (method) => {
    const channel = vec(2, sum()) as unknown as Channel<unknown>;
    const reuse = new Reuse(channel);
    expect(reuse.now).toBe(true);
    const methods = channel as unknown as Record<string, unknown>;
    const stock = methods[method];
    methods[method] = (v: unknown) => v;
    expect(reuse.now).toBe(reusesHeld(channel));
    // A stock array channel is known two ways, so only `copy` and `fold` alone settle it.
    if (method === 'copy' || method === 'fold') expect(reuse.now).toBe(false);
    methods[method] = stock;
    expect(reuse.now).toBe(true);
  },
);

it.each([true, false])(
  'uses a copy installed between two subjects of one frame, lanes %s',
  (lanes) => {
    const p = vec(2, sum());
    const m = mix<string, { p: [number, number] }>(kit({ p }), { lanes });
    m.cue({
      patch: patch(100, () => ({ p: [2, 3] as [number, number] }), { writes: ['p'] }),
      loop: true,
    });
    const a: { p: [number, number] } = { p: [0, 0] };
    const b: { p: [number, number] } = { p: [0, 0] };
    m.sync(0);
    m.probe('a', a);
    m.probe('b', b);
    m.sync(10);
    const was = a.p;
    expect(m.probe('a', a).p).toBe(was);
    const copied = new WeakSet<object>();
    p.copy = (v) => {
      const next: [number, number] = [...v];
      copied.add(next);
      return next;
    };
    expect(copied.has(m.probe('b', b).p)).toBe(true);
    expect(b.p).toEqual([2, 3]);
  },
);
