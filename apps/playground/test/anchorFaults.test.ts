import {
  anchorsFault,
  cuedIn,
  heldEnd,
  heldVoiceEnd,
  placementAnswer,
  settledMarks,
  waitsOnSelf,
} from '@pg/blits/anchorFaults';
import { tryBlend, tryVoice, withVoice } from '@pg/blits/blend';
import { close, compile } from '@pg/blits/compile';
import type { Composition, Voice } from '@pg/blits/composition';
import { joinGroup } from '@pg/blits/groupEdits';
import { liveMarkQuery, queryPicking } from '@pg/blits/pickQuery';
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

it('offers only marks a sibling reaches, including a finite anchored loop end', () => {
  const asker = v('asker');
  const open = v('open', { loop: true });
  const infinite = comp([open, asker]);
  const start = { start: { with: 'open' } };
  const end = { start: { after: 'open' } };
  const coast = { start: { of: 'open', mark: 'coast' } } as const;
  expect(placementAnswer(infinite, asker, start, start)).toBe('answered');
  expect(placementAnswer(infinite, asker, end, end)).toBe('never');
  expect(placementAnswer(infinite, asker, coast, coast)).toBe('never');
  expect(placementAnswer(comp([{ ...open, anchor: { end: 900 } }, asker]), asker, end, end)).toBe(
    'answered',
  );
});

it('picks an authored beat ahead of a namesake cue and identifies a live beat', () => {
  const asker = v('asker');
  const beat = { name: 'beat', at: 3000 };
  const namesake = v('beat');
  const authored = { ...comp([namesake, asker]), announced: [beat] };
  expect(queryPicking(authored, asker, beat)).toEqual({ name: 'beat', resolver: 'first' });
  expect(liveMarkQuery(comp([namesake, asker]), asker, 'beat')).toBeUndefined();
  const live = comp([asker]);
  const placement = { start: { with: 'beat' } };
  expect(liveMarkQuery(live, asker, 'beat')).toBe('beat');
  expect(placementAnswer(live, asker, placement, placement)).toBe('live');
});

it('keeps an end that another loop can follow after playback resolves it', () => {
  const a = v('a', { loop: true, anchor: { end: { any: [{ with: 'stop' }, { after: 'open' }] } } });
  const c = comp([
    a,
    v('b', { loop: true, anchor: { end: { after: 'a' } } }),
    v('stop', { start: 500 }),
    v('open', { loop: true }),
  ]);
  expect(tryVoice(c, { ...a, anchor: undefined }).refused).toBe(
    '“b” would lose what its anchor waits on',
  );
});

it('lets a known answer move beyond the score while another branch waits forever', () => {
  const stop = v('stop', { start: 500 });
  const c = {
    ...comp([
      stop,
      v('open', { loop: true }),
      v('a', { anchor: { start: { any: [{ with: 'stop' }, { after: 'open' }] } } }),
      v('b', { anchor: { start: { with: 'a' } } }),
    ]),
    length: 1000,
  };
  expect(tryVoice(c, { ...stop, start: 2000 }).refused).toBeNull();
});

it('keeps a speculative host beat from answering an unrelated tag query', () => {
  const x = v('x', { tags: ['lead'] });
  const c = comp([
    x,
    v('y', { anchor: { start: { with: { tag: 'lead', resolver: 'first' } } } }),
    v('z', { anchor: { start: { with: { name: 'beat', tag: 'lead' } } } }),
  ]);
  expect(waitsOnSelf(c, x, { start: { with: 'y' } })).toBe(true);
});

it.each([200, -200])('keeps the signed offset of a speculative before anchor (%s)', (by) => {
  const c = comp([v('clip', { anchor: { start: { before: 'beat', by } } })]);
  expect(settledMarks(c).get('clip')?.start).toBe(-by);
});

it('keeps a blend with divergent saved anchors out of the checker', () => {
  const c = {
    ...comp([
      v('a', { role: 'tone', anchor: { start: { with: 'intro' } } }),
      v('b', { role: 'tone', anchor: { start: { with: 'beat' } } }),
    ]),
    blends: { tone: BY },
  };
  expect(cuedIn(c)).toEqual([]);
});

it('gives a live beat a chance when its namesake failed to compile', () => {
  const asker = v('asker');
  const c = comp([
    v('beat', { name: 'beat', patch: { kind: 'fn', period: 400, writes: ['glow'], at: '=>' } }),
    asker,
  ]);
  const change = { start: { with: 'beat' } };
  expect(placementAnswer(c, asker, change, change)).toBe('live');
});

it('probes a blend passes edit with every member still cued', () => {
  const owner = group({
    id: 'g',
    anchor: { end: { of: { name: 'stop', score: 'Demo' }, mark: 'end' } },
    score: 'Demo',
  });
  const lead = v('lead', { role: 'tone', owner: 'g', score: 'Demo' });
  const c = {
    ...comp(
      [
        lead,
        v('other', { role: 'tone', owner: 'g', score: 'Demo' }),
        v('stop', {
          owner: 'g',
          score: 'Demo',
          anchor: { start: { with: 'lead' } },
          patch: { ...patch, period: 500 },
        }),
      ],
      [owner],
    ),
    blends: { tone: BY },
  };
  expect(heldEnd(c, owner, { voice: lead, edit: 'passes' })).toBe(500);
});

it('settles joins before using a cut or the marks it places', () => {
  const end = { any: [{ with: 'stop' }, { after: 'open' }] };
  const clip = v('clip', { patch: { ...patch, period: 2000 }, anchor: { end } });
  const c = comp([
    clip,
    v('stop', { start: 500 }),
    v('open', { loop: true }),
    v('follow', { anchor: { start: { after: 'clip' } } }),
  ]);
  expect(heldVoiceEnd(c, clip, end)).toBe(500);
  expect(settledMarks(c).get('follow')?.start).toBe(500);
});

it('gives both ends of a clip the same speculative beat', () => {
  const clip = v('clip', { anchor: { start: { with: 'beat' } } });
  const follower = v('follow', { anchor: { start: { of: 'clip', mark: 'coast' } } });
  const c = comp([clip, follower]);
  const edited = comp([
    { ...clip, anchor: { ...clip.anchor, end: { with: 'beat', by: 100 } } },
    follower,
  ]);
  expect(anchorsFault(c, edited)).toContain('would lose');
});

it('keeps the first scanned of two tied announcements', () => {
  const asker = v('asker');
  const mark = { name: 'beat', at: 100 };
  const c = { ...comp([asker]), announced: [{ name: 'beat', at: 300 }, mark, { ...mark }] };
  expect(queryPicking(c, asker, mark)).toEqual({ name: 'beat', resolver: 'earliest' });
});

it('plays a join through the lower bound of its before branch', () => {
  const c = comp([
    v('loop', {
      loop: true,
      anchor: {
        out: {
          any: [
            { after: 'stop', by: 200 },
            { before: 'pending', by: 200 },
          ],
        },
      },
    }),
    v('stop', { patch: { ...patch, period: 500 } }),
    v('pending', { anchor: { start: { after: 'endless' } } }),
    v('endless', { loop: true }),
  ]);
  expect(settledMarks(c).get('loop')?.out).toBe(700);
});
