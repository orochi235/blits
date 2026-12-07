import { compile } from '@pg/blits/compile';
import type { Composition } from '@pg/blits/composition';
import { clipsOf } from '@pg/blits/score';
import { describe, expect, it } from 'vitest';
import { comp, group, subjects, voice } from './helpers';

const keys = { kind: 'keys' as const, period: 400, stops: [{ at: 0, delta: { glow: 1 } }] };
const laid = (c: Composition) => clipsOf(c, subjects, { built: compile(c, subjects) });

describe('a group header', () => {
  it('runs on past the coast of a member that freezes there', () => {
    const c = comp(
      [voice({ id: 'a', patch: keys, loop: false, owner: 'o', freeze: 'after' })],
      [group({ id: 'o' })],
    );
    const s = laid(c);
    expect(s.headers[0]?.end).toBe(Number.POSITIVE_INFINITY);
    expect(s.clips[0]).not.toHaveProperty('cut');
  });
});
