import { compile } from '@pg/blits/compile';
import type { Composition } from '@pg/blits/composition';
import { timingOf } from '@pg/blits/timing';
import { describe, expect, it } from 'vitest';
import { comp, group, subjects, voice } from './helpers';

const keys = { kind: 'keys' as const, period: 500, stops: [{ at: 0, delta: { glow: 1 } }] };
const broken = { code: '(s) =>' };

/** `c`'s timing, told which voices and groups failed to compile, as the app tells it. */
const timed = (c: Composition) =>
  timingOf(c, new Set(compile(c, subjects).errors.map((e) => e.voice ?? '')));

describe('timingOf with voices that failed to compile', () => {
  it('chains a queue past a child that was never cued', () => {
    const c = comp(
      [
        voice({ id: 'a', patch: keys, loop: false, owner: 's' }),
        voice({ id: 'b', patch: keys, loop: false, owner: 's', stagger: broken }),
        voice({ id: 'c', patch: keys, loop: false, owner: 's' }),
      ],
      [group({ id: 's', kind: 'span' })],
    );
    expect(timed(c).edges.map((e) => [e.from, e.to])).toEqual([['voice:a', 'voice:c']]);
  });

  it('draws a name from the announcement where the voice of that name was never cued', () => {
    const c: Composition = {
      ...comp([
        voice({ id: 'beat', patch: keys, stagger: broken }),
        voice({ id: 'x', patch: keys, anchor: { start: { with: 'beat' } } }),
      ]),
      announced: [{ name: 'beat', at: 300 }],
    };
    expect(timed(c).edges.find((e) => e.to === 'voice:x')?.from).toBe('mark::beat');
  });
});
