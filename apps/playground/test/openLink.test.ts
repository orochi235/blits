// @vitest-environment happy-dom
import { createEdits } from '@pg/app/edits';
import { openAsEdit, openLink, shareUrl } from '@pg/app/useComposition';
import type { Composition } from '@pg/blits/composition';
import { toHash } from '@pg/blits/load';
import { describe, expect, it } from 'vitest';
import { comp, voice } from './helpers';

const c = comp([voice({ id: 'a', patch: { kind: 'keys', period: 1000, stops: [] } })]);

describe('openLink', () => {
  it("opens a shared link's composition through the edit it is given", () => {
    const opened: Composition[] = [];
    expect(openLink(`#${toHash(c)}`, (x) => opened.push(x))).toBe('opened');
    expect(opened).toHaveLength(1);
    expect(opened[0]?.voices.map((v) => v.id)).toEqual(['a']);
  });

  it('refuses a link that loads nothing, and opens nothing in its place', () => {
    const opened: Composition[] = [];
    expect(openLink(`#${toHash(c).slice(0, 12)}`, (x) => opened.push(x))).toBe('refused');
    expect(openLink('#c=', (x) => opened.push(x))).toBe('refused');
    expect(opened).toEqual([]);
  });

  it('opens nothing for an address with no link', () => {
    expect(openLink('', () => {})).toBe('none');
    expect(openLink('#x=1', () => {})).toBe('none');
  });

  it('records the draft on screen before the link replaces it, so undo brings the draft back', () => {
    const start = comp([]);
    const drafted = { ...start, title: 'drafted' };
    const e = createEdits<Composition>(start, () => {});
    e.draft(drafted);
    openLink(`#${toHash(c)}`, openAsEdit(e));
    e.undo();
    expect(e.now()).toBe(drafted);
  });

  it("shares a link that keeps the page's query, so one copied under ?panel opens the debug panel", () => {
    const url = shareUrl({ origin: 'https://x.test', pathname: '/play/', search: '?panel' }, c);
    expect(url.startsWith('https://x.test/play/?panel#')).toBe(true);
    expect(openLink(new URL(url).hash, () => {})).toBe('opened');
  });
});

it.each(['weight', 'bounds', 'fit cap'])(
  'blurs the pending %s before opening the composition',
  (field) => {
    const start = comp([]);
    const draft = { ...start, title: field };
    const e = createEdits<Composition>(start, () => {});
    const control = document.createElement('input');
    document.body.append(control);
    control.focus();
    control.onblur = () => e.draft(draft);
    try {
      openAsEdit(e)(c);
      expect(document.activeElement).not.toBe(control);
      expect(e.now()).toBe(c);
      e.undo();
      expect(e.now()).toBe(draft);
      e.undo();
      expect(e.now()).toBe(start);
    } finally {
      control.remove();
    }
  },
);
