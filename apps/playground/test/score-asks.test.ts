import { compile } from '@pg/blits/compile';
import { applyEdit, clipsOf } from '@pg/blits/score';
import { subjectsOf } from '@pg/blits/stage';
import { describe, expect, it, vi } from 'vitest';
import { comp, group, voice } from './helpers';

const keys = { kind: 'keys' as const, period: 400, stops: [{ at: 0, delta: { scale: 1 } }] };
/** A staggered voice under a group running back, whose move is read from when its subjects play. */
const back = () =>
  comp(
    [
      voice({
        id: 'a',
        patch: keys,
        loop: 2,
        owner: 'g',
        stagger: { code: '(s) => s.col * 20' },
      }),
    ],
    [group({ id: 'g', rate: -1, seek: 1500 })],
  );
const build = (c = back()) => {
  const subjects = subjectsOf(c.stage);
  const built = compile(c, subjects, { listed: false });
  return { c, subjects, built, timing: vi.spyOn(built.mix, 'timing') };
};
const aboutSubjects = (timing: ReturnType<typeof build>['timing']) =>
  timing.mock.calls.filter(([, o]) => (o?.subjects?.length ?? 0) > 0).length;

describe('what a score asks its mix', () => {
  it('reads a move from what the draw asked, asking about no subject again', () => {
    const { c, subjects, built, timing } = build();
    clipsOf(c, subjects, { built });
    timing.mockClear();
    applyEdit(c, { clip: 'a', kind: 'move', start: 260 }, built);
    expect(aboutSubjects(timing)).toBe(0);
  });

  it.each([
    ['a move', { clip: 'a', kind: 'move', start: 260 }],
    ['fewer passes', { clip: 'a', kind: 'passes', passes: 1 }],
  ] as const)('gives %s the same edit with no draw before it', (_, edit) => {
    const drawn = build();
    clipsOf(drawn.c, drawn.subjects, { built: drawn.built });
    const after = applyEdit(drawn.c, edit, drawn.built);
    const fresh = build();
    expect(after).not.toBe(drawn.c);
    expect(applyEdit(fresh.c, edit, fresh.built)).toEqual(after);
  });

  it('asks again where the same build is drawn over other subjects', () => {
    const { c, subjects, built } = build();
    const all = clipsOf(c, subjects, { built });
    const some = clipsOf(c, subjects.slice(0, 1), { built });
    expect(some.clips[0]?.spread).toBe(0);
    expect(all.clips[0]?.spread).toBeGreaterThan(0);
    expect(clipsOf(c, subjects, { built })).toEqual(all);
  });
});
