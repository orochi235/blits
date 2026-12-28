import { waitsOnSelf } from '@pg/blits/anchorFaults';
import { tryBlend, tryVoice, withVoice } from '@pg/blits/blend';
import { close, compile } from '@pg/blits/compile';
import type { Composition, Voice } from '@pg/blits/composition';
import { joinGroup } from '@pg/blits/groupEdits';
import { type Placed, placedOf } from '@pg/blits/placed';
import { wired } from '@pg/blits/wire';
import { describe, expect, it } from 'vitest';
import { comp, editOf, group, subjects, voice } from './helpers';

const patch: Voice['patch'] = { kind: 'keys', period: 400, stops: [{ at: 0, delta: { glow: 1 } }] };
const v = (id: string, over: Partial<Voice> = {}) => voice({ id, patch, loop: false, ...over });
const BY = { code: '() => 0.5' };
const get = (c: Composition, id: string) => c.voices.find((x) => x.id === id) as Voice;

/** Where blits puts `id`'s start in `c`. */
function startIn(c: Composition, id: string): number | undefined {
  const built = compile(c, subjects, { listed: false });
  try {
    return (placedOf(built).get(id) as Placed | undefined)?.start;
  } finally {
    close(built);
  }
}

describe('an edit that would lose what an anchor waits on', () => {
  it('counts no voice left out of the mix as the target', () => {
    const broken: Voice['patch'] = { kind: 'fn', period: 400, writes: ['glow'], at: '=>' };
    const c = comp(
      [
        v('lead', { tags: ['lead'], marks: { peak: 100 } }),
        v('out', { tags: ['lead'], patch: broken }),
        v('follow', { anchor: { start: { of: { tag: 'lead' }, mark: 'peak' } } }),
      ],
      [group({ id: 'g' })],
    );
    expect(startIn(c, 'follow')).toBe(100);
    expect(joinGroup(c, 'lead', 'g')).toBe(c);
  });

  it('refuses a blend that would leave a followed member without an end', () => {
    const c = comp([
      v('lead', { role: 'tone', loop: true }),
      v('accent', { role: 'tone' }),
      v('follow', { anchor: { start: { after: 'accent' } } }),
    ]);
    expect(startIn(c, 'follow')).toBe(400);
    const lost = '“follow” would lose what its anchor waits on';
    expect(tryBlend(c, 'tone', BY).refused).toBe(lost);
  });

  it.each(['coast', 'out', 'end'])(
    'refuses to loop a blend for good under a wait on %s',
    (mark) => {
      const c: Composition = {
        ...comp([
          v('a', { role: 'tone' }),
          v('b', { role: 'tone' }),
          v('follow', { anchor: { start: { of: 'b', mark } } }),
        ]),
        blends: { tone: BY },
      };
      expect(startIn(c, 'follow')).toBe(400);
      expect(withVoice(c, { ...get(c, 'a'), loop: true })).toBe(c);
      expect(withVoice(c, { ...get(c, 'a'), loop: 3 })).not.toBe(c);
    },
  );

  it('refuses to rename a voice another waits on, and no other', () => {
    const c = comp([
      v('intro'),
      v('spare'),
      v('follow', { anchor: { start: { after: 'intro' } } }),
    ]);
    expect(withVoice(c, { ...get(c, 'intro'), name: 'opening' })).toBe(c);
    expect(get(withVoice(c, { ...get(c, 'spare'), name: 'opening' }), 'spare').name).toBe(
      'opening',
    );
    expect(get(withVoice(c, { ...get(c, 'follow'), name: 'reply' }), 'follow').name).toBe('reply');
  });

  it('takes an edit whose code fails to compile, which its own field reports', () => {
    const c = comp([
      v('intro'),
      v('follow', { anchor: { start: { after: 'intro' } } }),
      v('last', { anchor: { start: { after: 'follow' } } }),
    ]);
    const broken = { ...get(c, 'intro'), weight: { code: '(s) => (' } };
    expect(tryVoice(c, broken).refused).toBeNull();
    expect(tryVoice(c, { ...broken, name: 'opening' }).refused).not.toBeNull();
  });

  it('takes a wait on a mark the host has yet to announce, on a voice others follow', () => {
    const c = comp([
      v('intro'),
      v('follow', { anchor: { start: { after: 'intro' } } }),
      v('last', { anchor: { start: { after: 'follow' } } }),
    ]);
    for (const anchor of [{ start: { with: 'beat' } }, { end: { with: 'beat' } }])
      expect(tryVoice(c, { ...get(c, 'intro'), anchor }).refused).toBeNull();
  });

  it('guards a loop dragged out on the score', () => {
    const c = comp([v('intro'), v('follow', { anchor: { start: { after: 'intro' } } })]);
    const edit = { clip: 'intro', kind: 'passes' as const, passes: Number.POSITIVE_INFINITY };
    expect(editOf(c, edit)).toBe(c);
  });
});

describe('an edit that would make a voice wait on itself', () => {
  it("follows an owner's coast to its last child, whatever end is set", () => {
    const c: Composition = {
      ...comp(
        [
          v('a', { role: 'tone', owner: 'g', score: 'A' }),
          v('b', { role: 'tone', owner: 'g', score: 'A' }),
        ],
        [group({ id: 'g', score: 'A', anchor: { end: 5000 } })],
      ),
      blends: { tone: BY },
    };
    const anchor = { start: { of: { name: 'g', score: 'A' }, mark: 'coast' } };
    const edited = { ...c, voices: c.voices.map((x) => ({ ...x, anchor })) };
    expect(startIn(edited, 'a')).toBeUndefined();
    expect(tryVoice(c, { ...get(c, 'a'), anchor }).refused).toBe('“a” would wait on its own mark');
  });

  it('counts no candidate that lacks the mark as an answer', () => {
    const lead = { tags: ['lead'] };
    const c = comp([
      v('free', lead),
      v('intro', {
        role: 'tone',
        anchor: { start: { of: { tag: 'lead', resolver: 'earliest' }, mark: 'peak' } },
      }),
      v('accent', { role: 'tone' }),
      v('pulse', { ...lead, marks: { peak: 100 }, anchor: { start: { with: 'accent' } } }),
    ]);
    expect(startIn(c, 'intro')).toBe(100);
    expect(tryBlend(c, 'tone', BY).refused).toMatch(/would wait on its own mark/);
  });

  it("refuses an owner's start wired to its own child's", () => {
    const c = comp(
      [v('child', { owner: 'g', score: 'A', start: 200 })],
      [group({ id: 'g', score: 'A' })],
    );
    const port = (node: string) => ({ node, port: 'w' });
    expect(wired(c, new Map(), port('voice:child'), port('group:g'))).toBeNull();
    const [g] = c.groups ?? [];
    if (g === undefined) throw new Error('no group');
    expect(waitsOnSelf(c, g, { start: { with: { name: 'child', score: 'A' } } })).toBe(true);
  });
});
