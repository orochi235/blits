import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { watched } from '../../../../src/engine/mix/debug/watch.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import type { Mix, Watched, WatchedFrame } from '../../../../src/types.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
interface Part {
  id: string;
}
const a: Part = { id: 'a' };
const b: Part = { id: 'b' };

/** x reads the voice's elapsed ms, for 100 s. */
const clock = patch<Part, Pose>(100_000, (p) => ({ x: p * 100_000 }), { writes: ['x'] });

const entryOf = <I, O>(m: Mix<I, O>) =>
  watched()
    .entries()
    .find((e) => e.mix === (m as unknown)) as Watched<I, O>;

describe('watching', () => {
  it('keeps one watch going when another with the same callback stops', () => {
    const m = mix<Part, Pose>(K);
    m.cue({ patch: clock, start: 0 });
    const e = entryOf(m);
    const nows: number[] = [];
    const fn = (f: WatchedFrame<Part, Pose>) => nows.push(f.now);
    const first = e.watch(fn);
    const second = e.watch(fn);
    second();
    m.sync(0);
    m.probe(a);
    m.sync(100);
    expect(nows).toEqual([0]);
    first();
    m.close();
  });
});
