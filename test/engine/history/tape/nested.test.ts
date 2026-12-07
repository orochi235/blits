import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { reading } from '../../../../src/engine/mix/signals/reading.js';
import type { Projection, TapeMaker } from '../../../../src/types.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const a = { id: 'a' };

describe('a projection probed inside another projection’s read', () => {
  it('hands the outer read its own context back', () => {
    const inner = mix<{ id: string }, Pose>(K, { name: 'inner' });
    inner.sync(0);
    inner.cue({ patch: patch(0, () => ({ x: 1 }), { writes: ['x'] }) });
    const innerAhead = inner.project(500);

    const outer = mix<{ id: string }, Pose>(K, { name: 'outer' });
    outer.sync(0);
    const seen: boolean[] = [];
    let nested: Projection<{ id: string }, Pose> | null = null;
    outer.cue({
      patch: patch(
        0,
        () => {
          nested?.probe(a);
          seen.push(reading.live);
          return { x: 1 };
        },
        { writes: ['x'] },
      ),
    });
    nested = innerAhead;
    outer.project(500).probe(a);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((live) => !live)).toBe(true);
    expect(reading.live).toBe(true);
  });
});

it('keeps the next operation on the outer copy after walking another tape', () => {
  const still = patch<typeof a, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] });
  const inner = mix<typeof a, Pose>(K, { history: { ms: 10_000, tape: createHistory } });
  inner.sync(0);
  inner.sync(100);
  inner.cue({ patch: still });
  inner.sync(200);
  inner.seek(50);

  const tape: TapeMaker = (adapter, options) => {
    const history = createHistory(adapter, options);
    const redo = history.redo.bind(history);
    history.redo = () => {
      expect(inner.project(200).probe(a).x).toBe(1);
      redo();
    };
    return history;
  };
  const outer = mix<typeof a, Pose>(K, { history: { ms: 10_000, tape } });
  outer.sync(0);
  outer.sync(100);
  outer.cue({ patch: still });
  outer.sync(200);
  outer.seek(50);
  expect(outer.project(200).probe(a).x).toBe(1);
  expect(outer.voices()).toHaveLength(0);
});
