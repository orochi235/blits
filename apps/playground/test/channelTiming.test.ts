import { toBlits } from '@pg/blits/easing';
import { describe, expect, it } from 'vitest';

describe('explicit linear easing', () => {
  it('is different from an unset easing', () => {
    expect(toBlits('linear')).toBe('linear');
    expect(toBlits(undefined)).toBeUndefined();
  });
});
