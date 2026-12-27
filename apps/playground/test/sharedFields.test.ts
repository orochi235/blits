import { sharedConfig, writtenShared } from '@pg/app/SpecFields';
import type { Voice } from '@pg/blits/composition';
import { describe, expect, it } from 'vitest';
import { comp, editOf, group, scoreOf, subjects, voice } from './helpers';

const patch: Voice['patch'] = { kind: 'keys', period: 1000, stops: [] };

describe("the shared rows' start", () => {
  it('reads as placed by a start or in anchor, which blits lets override the start', () => {
    expect(sharedConfig(voice({ id: 'a', patch })).anchored).toBe(false);
    expect(sharedConfig(voice({ id: 'a', patch, anchor: { end: 900 } })).anchored).toBe(false);
    expect(
      sharedConfig(voice({ id: 'a', patch, anchor: { start: { after: 'b' } } })).anchored,
    ).toBe(true);
    expect(sharedConfig(group({ id: 'g', anchor: { in: 400 } })).anchored).toBe(true);
  });

  it('takes a time before the mix began, which the score draws and leaves alone where it is not moved', () => {
    const v = writtenShared(voice({ id: 'a', patch }), 'start', -500);
    expect(v?.start).toBe(-500);
    expect(writtenShared(group({ id: 'g' }), 'start', -500)?.start).toBe(-500);
    const c = comp([v as Voice]);
    expect(scoreOf(c, subjects).clips[0]?.start).toBe(-500);
    expect(editOf(c, { clip: 'a', kind: 'move', start: -500 })).toBe(c);
  });
});

describe("the shared rows' fade in", () => {
  it('shows an unset fade in as unset, not 0, since a rise reads them apart', () => {
    expect(sharedConfig(voice({ id: 'a', patch, fade: { out: 600 } })).fadeIn).toBeUndefined();
    expect(sharedConfig(voice({ id: 'a', patch, fade: { in: 0 } })).fadeIn).toBe(0);
  });

  it('unsets the fade in when emptied, on a voice and a group', () => {
    for (const x of [
      voice({ id: 'a', patch, fade: { in: 100, out: 600 } }),
      group({ id: 'g', fade: { in: 100, out: 600 } }),
    ]) {
      const next = writtenShared(x, 'fadeIn', undefined);
      expect(next?.fade).toEqual({ out: 600 });
      expect(writtenShared(x, 'fadeIn', -5)?.fade.in).toBe(0);
    }
  });
});
