import { type Channel, kit, sum } from '@msb235/blits';
import { describe, expect, it } from 'vitest';
import type { Frame } from './scene';
import { settled } from './settle';

type Pose = { x: number };

const frameOf = (poses: Pose[], alone: Pose[] = []): Frame<string, Pose> => ({
  t: 0,
  now: 0,
  subjects: poses.map((_, i) => `s${i}`),
  poses,
  voices: [],
  alone,
  handles: [],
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
});
