import { type Channel, kit, last, sum } from '@msb235/blits';
import { describe, expect, it } from 'vitest';
import type { Frame } from './scene';
import { Settle, settled } from './settle';
import { SETTLE } from './settle-ms';

type Pose = { x: number };

const frameOf = <O>(poses: O[], alone: O[] = []): Frame<string, O> => ({
  t: 0,
  now: 0,
  subjects: poses.map((_, i) => `s${i}`),
  poses,
  played: poses,
  past: () => undefined,
  voices: [],
  alone,
  handles: [],
  on: [],
  weights: [],
  history: [],
  hidden: false,
});

describe('settling an explainer frame', () => {
  it("calls a channel's scale on the channel, as the engine does", () => {
    const rested = {
      ...sum(),
      rest: 0,
      scale(this: { rest: number }, v: number, w: number) {
        return this.rest + (v - this.rest) * w;
      },
    } as Channel<number>;
    const f = settled(kit<Pose>({ x: rested }), frameOf([{ x: 1 }]), 0.5);
    expect(f.poses[0]?.x).toBe(0.5);
  });

  it('settles the solo poses the ledger shows with the folded ones', () => {
    const f = settled(kit<Pose>({ x: sum() }), frameOf([{ x: 1 }], [{ x: 1 }, { x: 0.5 }]), 0);
    expect(f.poses).toEqual([{ x: 0 }]);
    expect(f.alone).toEqual([{ x: 0 }, { x: 0 }]);
  });

  it('drops a channel with no scale at rest, as the mix drops a voice faded out', () => {
    type Tagged = { x: number; tag?: string };
    const k = kit<Tagged>({ x: sum(), tag: last<string>() });
    const f = frameOf<Tagged>([{ x: 1, tag: 'a' }], [{ x: 1, tag: 'a' }]);
    expect(settled(k, f, 0.5).poses[0]?.tag).toBe('a');
    expect(settled(k, f, 0).poses[0]?.tag).toBeUndefined();
    expect(settled(k, f, 0).alone[0]?.tag).toBeUndefined();
    expect(settled(k, f, 0.2, 0.25).poses[0]?.tag).toBeUndefined();
  });

  it('shows where a debugger seeks a settle at rest, and plays on from there', () => {
    const s = new Settle('settle-seek', 0);
    s.go(true);
    for (let t = 0; t <= 2 * SETTLE; t += 50) s.at(t);
    expect(s.still).toBe(true);
    expect(s.shown).toBe(0);
    let heard = 0;
    const stop = s.onMoved(() => heard++);
    // Halfway down the fade, which ran from 0 to SETTLE.
    s.mix.seek(SETTLE / 2);
    expect(heard).toBeGreaterThan(0);
    const mid = s.shown;
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    // Long after, the first frame plays on from the seek rather than counting the time between.
    expect(s.at(10 * SETTLE)).toBeCloseTo(mid, 6);
    expect(s.at(10 * SETTLE + 50)).toBeLessThan(mid);
    stop();
    s.close();
  });
});
