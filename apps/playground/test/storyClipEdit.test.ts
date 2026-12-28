import { type Clip, type ClipEdit, hatchOf } from '@pg/widgets/ScoreLanes';
import { clipEdit } from '@pg/widgets/ScoreLanes/story-clip-edit';
import { describe, expect, it } from 'vitest';

const placed = (c: Partial<Clip> = {}): Clip => ({
  id: 'a',
  lane: 0,
  label: 'a',
  hue: 200,
  start: 1000,
  pass: 1000,
  passes: 2,
  fadeIn: 300,
  fadeOut: 100,
  spread: 0,
  freezeBefore: false,
  freezeAfter: false,
  ...c,
});
type Local = Exclude<ClipEdit, { kind: 'link' | 'group' }>;
type Bare<E> = E extends Local ? Omit<E, 'clip'> : never;
const edit = (c: Clip, e: Bare<Local>) => clipEdit(c, { clip: 'a', ...e } as Local);

describe('choosing a clip’s hatch', () => {
  const choose = (c: Partial<Clip>, hatch: 'before' | 'after' | 'both' | null) => {
    const next = edit(placed(c), { kind: 'hatch', hatch });
    return [hatchOf(next), next.freezeBefore, next.freezeAfter, next.inheritedHatch ?? false];
  };
  it('reads back as chosen where the clip names its hatch', () => {
    const before: Partial<Clip> = { hatch: 'before', freezeBefore: true };
    expect(choose(before, 'after')).toEqual(['after', false, true, false]);
    expect(choose(before, null)).toEqual([null, false, false, false]);
  });
  it('keeps the edges of a backward clip swapped', () => {
    let c = placed({ backward: true });
    const shown = (['before', 'both', 'after', null, 'before'] as const).map((hatch) => {
      c = edit(c, { kind: 'hatch', hatch });
      return [hatchOf(c), c.freezeBefore, c.freezeAfter];
    });
    expect(shown).toEqual([
      ['before', false, true],
      ['both', true, true],
      ['after', true, false],
      [null, false, false],
      ['before', false, true],
    ]);
  });
  it('clears to its group’s', () => {
    const own: Partial<Clip> = { freezeBefore: true, groupHatch: 'after' };
    expect(choose(own, null)).toEqual(['after', false, true, true]);
    const inherited: Partial<Clip> = { ...own, inheritedHatch: true };
    expect(choose(inherited, 'both')).toEqual(['both', true, true, false]);
  });
});
