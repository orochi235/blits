import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, mix, patch, sum, transport } from '../../../src/index.js';
import type { Mix, MixOptions, Transport } from '../../../src/types.js';

type Dot = { id: number };
type Pose = { x: number };
const K = kit<Pose>({ x: sum() });
const dot = { id: 0 };
const history = { ms: 10_000, tape };
/** Writes its voice's elapsed time, so a probe shows the time the mix sampled at. */
const clock = patch<Dot, Pose>(1e9, (_p, _s, setting) => ({ x: setting.elapsed }), {
  writes: ['x'],
});

function on(t: Transport | undefined, opts: MixOptions<unknown, Dot> = {}) {
  const m = mix<Dot, Pose>(K, { transport: t, ...opts });
  m.cue({ patch: clock });
  return m;
}
const x = (m: Mix<Dot, Pose>) => m.probe(dot).x;

describe('grid writes', () => {
  it("keeps a member's grid equal to its transport's, for when the transport's is off", () => {
    const t = transport({ grid: 100, history });
    const a = on(t, { grid: 100 });
    const b = on(t);
    const c = on(t);
    t.sync(0);
    t.sync(130);
    b.grid = 100;
    // The transport's still wins while it is on.
    expect([x(a), x(b), x(c)]).toEqual([100, 100, 100]);
    expect(() => {
      t.grid = 50;
    }).toThrow(/grid/);
    t.sync(200);
    t.grid = 0;
    const reads = () => {
      t.sync(t.timestamp + 270 - t.now);
      return [x(a), x(b), x(c)];
    };
    expect(reads()).toEqual([200, 230, 270]);
    t.seek(150);
    expect([a.grid, b.grid, c.grid]).toEqual([100, 100, 100]);
    expect(reads()).toEqual([200, 230, 270]);
    t.seek(60);
    t.seek(270);
    expect([x(a), x(b), x(c)]).toEqual([200, 230, 270]);
  });
});
