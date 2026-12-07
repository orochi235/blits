import type { Composition } from '@pg/blits/composition';
import { markId, markOf, timingOf } from '@pg/blits/timing';
import { describe, expect, it } from 'vitest';
import { comp, voice } from './helpers';

const keys = { kind: 'keys' as const, period: 500, stops: [{ at: 0, delta: { glow: 1 } }] };

describe('mark nodes', () => {
  it('keeps a mark on the empty score apart from one on no score, as blits does', () => {
    const c: Composition = {
      ...comp([
        voice({ id: 'a', patch: keys, anchor: { start: { with: 'beat' } } }),
        voice({ id: 'b', patch: keys, anchor: { start: { with: { name: 'beat', score: '' } } } }),
      ]),
      announced: [
        { name: 'beat', at: 100 },
        { name: 'beat', at: 1000, score: '' },
      ],
    };
    const from = (id: string) => timingOf(c).edges.find((e) => e.to === `voice:${id}`)?.from;
    expect(from('a')).not.toBe(from('b'));
    expect(markOf(from('a') ?? '')).toEqual({ name: 'beat' });
    expect(markOf(from('b') ?? '')).toEqual({ score: '', name: 'beat' });
  });

  it('reads back any score from its node', () => {
    for (const score of ['s', 'a:b', '%', '%3A', '50% off'])
      expect(markOf(markId(score, 'x:y'))).toEqual({ score, name: 'x:y' });
  });
});
