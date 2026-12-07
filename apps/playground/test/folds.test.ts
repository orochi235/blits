import { foldsIn } from '@pg/app/useScore';
import { describe, expect, it } from 'vitest';
import { comp, group } from './helpers';

describe('the score folds', () => {
  it('keep only the groups the composition still holds', () => {
    const was = new Set(['a', 'gone']);
    expect([...foldsIn(was, comp([], [group({ id: 'a' })]))]).toEqual(['a']);
    expect(foldsIn(was, comp([]))).toEqual(new Set());
  });

  it('stay the same set while every folded group is there', () => {
    const was = new Set(['a']);
    expect(foldsIn(was, comp([], [group({ id: 'a' }), group({ id: 'b' })]))).toBe(was);
  });
});
