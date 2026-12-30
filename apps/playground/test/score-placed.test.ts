import { compile } from '@pg/blits/compile';
import type { Composition, Group, Voice } from '@pg/blits/composition';
import { applyEdit, clipsOf } from '@pg/blits/score';
import { linksOf } from '@pg/blits/scoreLinks';
import { type Clip, hatchOf, markAt } from '@pg/widgets/ScoreLanes';
import { dragEdit, limitEdit } from '@pg/widgets/ScoreLanes/drag';
import {
  bodyStart,
  clipPolygon,
  headerExtent,
  passEnd,
  passLines,
  scaleOf,
  shownEnd,
} from '@pg/widgets/ScoreLanes/geometry';
import { tickTimes } from '@pg/widgets/ScoreLanes/Marks';
import { describe, expect, it } from 'vitest';
import { comp, editOf, group, scoreOf, subjects, voice } from './helpers';

const once = (id: string, over: Partial<Voice> = {}) =>
  voice({
    id,
    patch: { kind: 'keys', period: 400, stops: [{ at: 0, delta: { glow: 1 } }] },
    loop: false,
    ...over,
  });
const drawn = (c: Composition) => {
  const built = compile(c, subjects);
  return {
    built,
    clip: (id: string) => clipsOf(c, subjects, { built }).clips.find((x) => x.id === id),
  };
};

describe('clips placed from a build', () => {
  const owned = comp(
    [
      once('a', { owner: 'o', start: 1500 }),
      once('b', { owner: 'o', anchor: { start: { after: 'a' } } }),
      once('x', { start: 100 }),
      once('y', { anchor: { start: { after: 'x' } } }),
    ],
    [group({ id: 'o', start: 300, rate: 2 })],
  );
  const { built, clip } = drawn(owned);

  it('draws a voice under an owner on the owner’s clock', () => {
    expect(clip('a')).toMatchObject({ start: 300 + 1500 / 2, pass: 200, locked: false });
    const still = comp([once('a', { owner: 'o', start: 1500 })], [group({ id: 'o', start: 300 })]);
    expect(drawn(still).clip('a')?.start).toBe(1800);
  });
  it('draws an anchored voice where its anchor put it, locked', () => {
    expect(clip('b')).toMatchObject({ start: 1050 + 200, locked: true });
    expect(clip('y')).toMatchObject({ start: 500, locked: true });
  });
  it('draws a voice anchored to one cued after it where that one starts', () => {
    const later = comp([
      once('a', { anchor: { start: { with: 'b' } } }),
      once('b', { start: 1000 }),
    ]);
    expect(drawn(later).clip('a')).toMatchObject({ start: 1000, locked: true });
  });
  it('a move lands the clip where the pointer left it, on the owner’s clock', () => {
    const moved = applyEdit(owned, { clip: 'a', kind: 'move', start: 1150 }, built);
    expect(moved.voices[0]?.start).toBe(1700);
    expect(drawn(moved).clip('a')?.start).toBe(1150);
    const top = applyEdit(owned, { clip: 'x', kind: 'move', start: 250 }, built);
    expect(top.voices[2]?.start).toBe(250);
  });
  it('a move to where the clip already is changes nothing, and never goes below 0', () => {
    expect(applyEdit(owned, { clip: 'a', kind: 'move', start: 1050 }, built)).toBe(owned);
    const back = applyEdit(owned, { clip: 'a', kind: 'move', start: 0 }, built);
    expect(back.voices[0]?.start).toBe(0);
  });
  it('refuses a move or a start link on a span’s child', () => {
    const spanned = comp(
      [once('a', { owner: 's' }), once('z')],
      [group({ id: 's', kind: 'span', span: {} })],
    );
    const b = compile(spanned, subjects);
    expect(applyEdit(spanned, { clip: 'a', kind: 'move', start: 500 }, b)).toBe(spanned);
    const link = { from: { clip: 'a', edge: 'start' }, to: { clip: 'z', edge: 'end' } } as const;
    expect(editOf(spanned, { clip: 'a', kind: 'link', link })).toBe(spanned);
  });
});

it('cuts nothing off a voice whose fade reduced motion snaps', () => {
  const c = { ...comp([once('a', { loop: 2, fade: { out: 100 } })]), mix: { reduce: true } };
  const clip = drawn(c).clip('a');
  expect(clip).toMatchObject({ passes: 2, fadeOut: 0 });
  expect(clip?.cut).toBeUndefined();
});

describe('a group that ends', () => {
  const looped = (id: string, owner: string) =>
    voice({ id, owner, patch: { kind: 'keys', period: 800, stops: [{ at: 0, delta: {} }] } });
  const band = group({
    id: 'band',
    start: 300,
    fade: { in: 400, out: 400 },
    anchor: { end: 2800 },
  });
  const c = comp(
    [looped('a', 'band'), looped('b', 'inner')],
    [band, group({ id: 'inner', owner: 'band' })],
  );
  const score = clipsOf(c, subjects, { built: compile(c, subjects) });

  it('cuts its members at its end, with its fade out', () => {
    const cut = { at: 2800, fade: 400 };
    expect(score.clips.find((x) => x.id === 'a')?.cut).toEqual(cut);
    expect(score.clips.find((x) => x.id === 'b')?.cut).toEqual(cut);
  });
  it('gives its header its fades', () => {
    expect(score.headers[0]).toMatchObject({ end: 2800, fadeIn: 400, fadeOut: 400 });
  });
  it('cuts nothing when it never ends', () => {
    const free = comp([looped('a', 'o')], [group({ id: 'o' })]);
    const clips = clipsOf(free, subjects, { built: compile(free, subjects) }).clips;
    expect(clips[0]?.cut).toBeUndefined();
  });
});

describe('a voice whose end is anchored', () => {
  const long = (over: Partial<Voice> = {}) =>
    voice({
      id: 'a',
      patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] },
      loop: false,
      anchor: { end: 300 },
      ...over,
    });

  it('is cut where blits ends it, keeping its pass', () => {
    const { clip } = drawn(comp([long()]));
    expect(clip('a')).toMatchObject({ pass: 1000, cut: { at: 300, fade: 0 } });
  });
  it('keeps its own cut where it comes before its group’s', () => {
    const { clip } = drawn(
      comp([long({ owner: 'o' })], [group({ id: 'o', anchor: { end: 800 } })]),
    );
    expect(clip('a')?.cut?.at).toBe(300);
  });
});

describe('a link to a voice’s in, coast, or out', () => {
  it('meets the time blits put that mark at', () => {
    const c = comp([
      once('a', { fade: { in: 100, out: 200 } }),
      once('b', { anchor: { start: { of: 'a', mark: 'coast' } } }),
      once('d', { anchor: { in: { of: 'a', mark: 'in' } } }),
    ]);
    const score = clipsOf(c, subjects, { built: compile(c, subjects) });
    const a = score.clips.find((x) => x.id === 'a');
    expect(score.links.map((l) => l.to.mark)).toEqual(['coast', 'in']);
    expect(a && markAt(a, 'coast')).toBe(400);
    expect(a && markAt(a, 'in')).toBe(100);
  });
});

it('retains the fitted child’s seek, pass boundaries, hits and end stops', () => {
  const c = comp(
    [once('a', { owner: 's', seek: 300, loop: 2, hits: [{ at: 350, event: 'beat' }] })],
    [group({ id: 's', kind: 'span', span: {} })],
  );
  const { built, clip } = drawn(c);
  const a = clip('a');
  expect(a).toMatchObject({ pass: 400, passes: 1.25, into: 300 });
  expect(a && tickTimes(a, 1000)).toEqual([50, 450]);
  expect(a && passLines(a, 1000)).toEqual([100]);
  expect(applyEdit(c, { clip: 'a', kind: 'passes', passes: 1.25 }, built)).toBe(c);
  expect(applyEdit(c, { clip: 'a', kind: 'passes', passes: 0.25 }, built).voices[0]?.loop).toBe(1);
});

it('says which clips run backward, whether or not they freeze', () => {
  const at = (v: Partial<Voice>) => drawn(comp([once('a', v)])).clip('a')?.backward;
  expect([at({ rate: -1 }), at({ rate: -1, freeze: 'both' }), at({})]).toEqual([
    true,
    true,
    undefined,
  ]);
});

it('draws reverse freeze edges in chronological order', () => {
  expect(
    drawn(comp([once('a', { start: 100, rate: -1, freeze: 'before' })])).clip('a'),
  ).toMatchObject({
    freezeBefore: false,
    freezeAfter: true,
  });
});

it('places a staggered reverse-owned clip where its earliest subject plays', () => {
  const c = comp(
    [once('a', { owner: 'o', start: 100, stagger: { code: '(s) => (s.col ? 100 : 0)' } })],
    [group({ id: 'o', rate: -1, seek: 550 })],
  );
  expect(drawn(c).clip('a')?.start).toBe(0);
});

it('keeps an empty reverse child within its owner', () => {
  const c = comp(
    [once('a', { owner: 'o', start: 1000 })],
    [group({ id: 'o', start: 1000, rate: -1, seek: 500 })],
  );
  expect(drawn(c).clip('a')).toMatchObject({ start: 1000, passes: 0 });
});

it('preserves a reverse child’s engine start mark for links', () => {
  const c = comp(
    [once('a', { owner: 'o', start: 100 })],
    [group({ id: 'o', start: 50, rate: -1, seek: 700 })],
  );
  const clip = drawn(c).clip('a');
  expect(clip?.start).toBe(250);
  expect(clip && markAt(clip, 'start')).toBe(650);
});

it('shows a coincident explicit end as an instant', () => {
  const clip = drawn(comp([once('a', { start: 100, anchor: { end: 100 } })])).clip('a');
  expect(clip?.skipped).toBeUndefined();
  expect(clip?.cut).toEqual({ at: 100, fade: 0 });
});

it('reserves a lane without a bar or hits for a waiting cue', () => {
  const clip = drawn(
    comp([
      once('a', {
        start: 100,
        anchor: { start: { with: 'missing' } },
        hits: [{ at: 50, event: 'hit' }],
      }),
    ]),
  ).clip('a');
  expect(clip?.pending).toBe(true);
  expect(clip?.ticks).toBeUndefined();
});

it('uses the chronological entry of an inner owner under a reverse ancestor', () => {
  const c = comp(
    [
      once('a', {
        owner: 'inner',
        start: 100,
        patch: { kind: 'keys', period: 200, stops: [{ at: 0, delta: {} }] },
      }),
    ],
    [
      group({ id: 'outer', start: 100, rate: -1, seek: 600 }),
      group({ id: 'inner', owner: 'outer', start: 200 }),
    ],
  );
  expect(drawn(c).clip('a')).toMatchObject({ start: 200, passes: 1 });
});

it('says which cuts move with the voice’s start', () => {
  const cutOf = (v: Partial<Voice>, end?: number) => {
    const b = once('b', { owner: 'o', anchor: { start: { with: 'a' } } });
    const c = comp(
      [once('a', { owner: 'o', loop: 3, ...v }), b, once('z', { owner: 'o', start: 200 })],
      [group({ id: 'o', ...(end === undefined ? {} : { anchor: { end } }) })],
    );
    return drawn(c).clip('a')?.cut;
  };
  const own = { at: 400, fade: 0 };
  expect(cutOf({ anchor: { end: 400 } })).toEqual(own);
  expect(cutOf({ anchor: { end: { after: 'z' } } })).toEqual({ at: 600, fade: 0 });
  expect(cutOf({ anchor: { end: { after: 'b' } } })).toEqual({
    ...own,
    moves: { until: Infinity },
  });
  expect(cutOf({ anchor: { end: { after: 'b' } } }, 1000)).toEqual({
    ...own,
    moves: { until: 1000 },
  });
  expect(cutOf({ anchor: { end: { after: 'b' } } }, 400)).toEqual(own);
});

it.each([
  ['all', 800, 800, 900, 1000, 1400],
  ['any', 400, 500, 800, 799, 800],
] as const)(
  'follows the winning %s anchor as its clip moves',
  (join, initial, near, past, limit, final) => {
    const members = [{ after: 'b' }, { after: 'c' }];
    const end = join === 'all' ? { all: members } : { any: members };
    const c = comp([
      once('a', { loop: true, anchor: { end } }),
      once('b', { anchor: { start: { with: 'a' } } }),
      once('c', { start: 400 }),
    ]);
    const { built, clip } = drawn(c);
    const a = clip('a');
    if (!a) throw new Error('missing clip');
    expect(shownEnd(a)).toBe(initial);
    for (const [delta, start, shown] of [
      [100, 100, near],
      [500, 500, past],
      [1000, limit, final],
    ] as const) {
      const edit = dragEdit(a, 'body', delta);
      expect(edit).toMatchObject({ start });
      if (!edit) throw new Error('missing edit');
      const moved = drawn(applyEdit(c, edit, built)).clip('a');
      expect(moved && shownEnd(moved)).toBe(shown);
    }
  },
);

it('holds no member to the end of a group that ends when its members do', () => {
  const c = (over: Partial<Group>[]) =>
    comp(
      [once('a', { owner: 'o' }), once('b', { owner: 'o', loop: 2 })],
      over.map((g, i) =>
        group({ id: 'og'[i] ?? '', ...(i === 0 && over[1] ? { owner: 'g' } : {}), ...g }),
      ),
    );
  const free = drawn(c([{}])).clip('b');
  expect(free?.cut).toEqual({ at: 800, fade: 0, moves: { until: Infinity, grows: true } });
  expect(free && dragEdit(free, 'end', 400)).toMatchObject({ passes: 3 });
  expect(free && dragEdit(free, 'body', 5000)).toMatchObject({ start: 5000 });
  const held = drawn(c([{}, { anchor: { end: 1000 } }])).clip('a');
  expect(held?.cut).toEqual({ at: 800, fade: 0, moves: { until: 1000, grows: true } });
  expect(held && dragEdit(held, 'body', 5000)).toMatchObject({ start: 999 });
});

it('keeps its own earlier fade when ending with its owner', () => {
  const c = comp(
    [once('a', { owner: 'o', fade: { out: 200 }, anchor: { end: 300 } })],
    [group({ id: 'o', anchor: { end: 300 } })],
  );
  expect(drawn(c).clip('a')?.cut).toEqual({ at: 300, fade: 200 });
});

it('links the anchor’s in mark to the successfully compiled name match', () => {
  const c = comp([
    once('a', { name: 'intro', start: 100, target: { code: '(s) =>' } }),
    once('b', { name: 'intro', start: 500 }),
    once('c', { fade: { in: 100 }, anchor: { in: { with: 'intro' } } }),
  ]);
  expect(clipsOf(c, subjects, { built: compile(c, subjects) }).links).toEqual([
    { from: { clip: 'c', edge: 'start', mark: 'in' }, to: { clip: 'b', edge: 'start' } },
  ]);
});

it('moves a clipped reverse clip to its requested position', () => {
  const c = comp(
    [once('a', { owner: 'o', start: 500 })],
    [group({ id: 'o', start: 50, seek: 800, rate: -1 })],
  );
  const moved = applyEdit(c, { clip: 'a', kind: 'move', start: 150 }, compile(c, subjects));
  expect(moved.voices[0]?.start).toBe(300);
  expect(drawn(moved).clip('a')?.start).toBe(150);
});

it('omits a hit its seek passed, which the booker skips', () => {
  const { clip } = drawn(
    comp([once('a', { start: 1000, seek: 200, hits: [{ at: 100, event: 'hit' }] })]),
  );
  const a = clip('a');
  expect(a && tickTimes(a, 2000)).toEqual([]);
});

it('omits broken cue targets from query links', () => {
  const c = comp([
    once('broken', { tags: ['intro'], target: { code: '(s) =>' } }),
    once('good', { tags: ['intro'] }),
    once('next', { anchor: { start: { with: { tag: 'intro' } } } }),
  ]);
  expect(clipsOf(c, subjects, { built: compile(c, subjects) }).links).toEqual([
    { from: { clip: 'next', edge: 'start' }, to: { clip: 'good', edge: 'start' }, join: 'all' },
  ]);
});

it('marks an effective reverse hatch as inherited until the voice overrides it', () => {
  const c = comp([once('a', { owner: 'g', rate: -1 })], [group({ id: 'g', freeze: 'before' })]);
  const inherited = drawn(c).clip('a');
  expect(inherited).toMatchObject({ inheritedHatch: true, freezeAfter: true });
  expect(inherited && hatchOf(inherited)).toBe('before');
  const changed = editOf(c, { clip: 'a', kind: 'hatch', hatch: 'after' });
  expect(drawn(changed).clip('a')?.inheritedHatch).toBeUndefined();
  const cleared = editOf(changed, { clip: 'a', kind: 'hatch', hatch: null });
  expect(drawn(cleared).clip('a')?.inheritedHatch).toBe(true);
});

it('uses the last eligible name in authored cue order before compilation', () => {
  const c = comp([
    once('first', { name: 'intro', start: 100 }),
    once('last', { name: 'intro', start: 500 }),
    once('next', { anchor: { start: { with: 'intro' } } }),
  ]);
  expect(linksOf(c)[0]?.to.clip).toBe('last');
  const built = compile(c, subjects);
  expect(built.handles.has('last')).toBe(false);
  expect(clipsOf(c, subjects, { built }).links[0]?.to.clip).toBe('first');
});

it('draws a durationless patch only after its negative seek reaches zero', () => {
  const { clip } = drawn(
    comp([
      once('a', {
        start: 100,
        seek: -300,
        patch: { kind: 'fn', period: 0, writes: ['glow'], at: '() => ({ glow: 1 })' },
        hits: [{ at: 50, event: 'hit' }],
      }),
    ]),
  );
  const a = clip('a');
  expect(a).toMatchObject({ start: 100, lead: 300, passes: Infinity });
  expect(a && tickTimes(a, 1000)).toEqual([450]);
});

it('does not draw an indefinite hold for a paused finite clip at its exact end', () => {
  expect(drawn(comp([once('a', { rate: 0, seek: 400 })])).clip('a')).toMatchObject({
    pass: 0,
    passes: 0,
  });
});

it('retains the phase of a negative seek in a backward endless clip', () => {
  const a = drawn(
    comp([
      once('a', {
        loop: true,
        rate: -1,
        seek: -250,
        patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] },
      }),
    ]),
  ).clip('a');
  expect(a).toMatchObject({ pass: 1000, passes: Infinity, into: 250 });
});

it('keeps a backward clip open until its negatively delayed subjects finish', () => {
  const a = drawn(comp([once('a', { rate: -1, seek: 100, stagger: { code: '() => -200' } })])).clip(
    'a',
  );
  expect(a).toMatchObject({ pass: 400, passes: 0.75, into: 100, spread: 0 });
});

it('shows a paused child from its reverse owner’s entry on, through its cue', () => {
  const c = comp(
    [once('a', { owner: 'o', start: 100, rate: 0, seek: 200 })],
    [group({ id: 'o', rate: -1, seek: 600 })],
  );
  expect(drawn(c).clip('a')).toMatchObject({ start: 0, pass: 0, passes: Infinity });
  expect(drawn(c).clip('a')?.cut).toBeUndefined();
});

it('draws a moving child after its cue when its reverse-owned pass has time left', () => {
  const c = comp(
    [once('a', { owner: 'o', start: 500, seek: 200 })],
    [group({ id: 'o', rate: -1, seek: 1000 })],
  );
  expect(drawn(c).clip('a')).toMatchObject({ start: 300, pass: 400, passes: 1 });
});

it('draws reverse-owned pass dividers in the first subject’s local time', () => {
  const c = comp(
    [
      once('a', {
        owner: 'o',
        loop: 2,
        stagger: { code: '() => 200' },
        patch: { kind: 'keys', period: 500, stops: [{ at: 0, delta: { glow: 1 } }] },
      }),
    ],
    [group({ id: 'o', rate: -1, seek: 1100 })],
  );
  expect(drawn(c).clip('a')).toMatchObject({ start: 0, pass: 500, into: 100, passes: 1.8 });
});

it('shows the first-to-last entry spread under a reverse owner', () => {
  const c = comp(
    [once('a', { owner: 'o', start: 100, stagger: { code: 's => (s.col ? 100 : 0)' } })],
    [group({ id: 'o', rate: -1, seek: 700 })],
  );
  expect(drawn(c).clip('a')).toMatchObject({ start: 100, spread: 100, passes: 1 });
});

it('resizes a backward staggered clip to the drawn loop stops', () => {
  const c = comp([once('a', { rate: -1, seek: 300, stagger: { code: '() => -200' } })]);
  const { built, clip } = drawn(c);
  expect(clip('a')).toMatchObject({ passes: 1, stops: expect.arrayContaining([1, 1.25]) });
  const edited = applyEdit(c, { clip: 'a', kind: 'passes', passes: 1.25 }, built);
  expect(edited.voices[0]?.loop).toBe(2);
  expect(drawn(edited).clip('a')?.passes).toBe(1.25);
});

it('clips a forward child and a child under two reversed owners to the owner entry', () => {
  const forward = drawn(
    comp(
      [
        once('a', {
          owner: 'o',
          start: 100,
          patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] },
        }),
      ],
      [group({ id: 'o', start: 1000, seek: 500 })],
    ),
  ).clip('a');
  expect(forward).toMatchObject({ start: 1000, passes: 0.6, into: 400, marks: { start: 600 } });

  const backwards = drawn(
    comp(
      [once('a', { owner: 'i' })],
      [
        group({ id: 'o', start: 500, rate: -1, seek: 600 }),
        group({ id: 'i', owner: 'o', start: 100, rate: -1, seek: 700 }),
      ],
    ),
  ).clip('a');
  expect(backwards).toMatchObject({ start: 500, passes: 0.5, into: 200 });
});

it('draws a durationless child until its reverse owner crosses the cue, and a beginless one on', () => {
  const o = group({ id: 'o', rate: -1, seek: 1000 });
  const c = comp(
    [
      once('a', {
        owner: 'o',
        start: 200,
        patch: { kind: 'fn', period: 0, writes: ['glow'], at: '() => ({ glow: 1 })' },
      }),
      once('b', { owner: 'o', start: 200, rate: -1, loop: true }),
    ],
    [o],
  );
  const { clip } = drawn(c);
  const a = clip('a');
  expect(a).toMatchObject({ start: 0, pass: 0 });
  expect(a && shownEnd(a)).toBe(800);
  expect(clip('b')).toMatchObject({ start: 0, pass: 400, passes: Infinity });
});

it('uses a reverse-owned child’s placed end and shortened fade', () => {
  const c = comp(
    [once('a', { owner: 'o', start: 100, fade: { out: 200 }, anchor: { end: 0 } })],
    [group({ id: 'o', rate: -1, seek: 800 })],
  );
  const a = drawn(c).clip('a');
  expect(a?.cut).toEqual({ at: 800, fade: 100 });
  expect(a && shownEnd(a)).toBe(800);
});

it('can link to a compiled duplicate but cannot link to a failed cue', () => {
  const c = comp([
    once('broken', { name: 'intro', target: { code: '(s) =>' } }),
    once('good', { name: 'intro' }),
    once('solo', { name: 'absent', target: { code: '(s) =>' } }),
    once('next'),
  ]);
  const built = compile(c, subjects);
  const edit = (target: string) =>
    ({
      clip: 'next',
      kind: 'link',
      link: {
        from: { clip: 'next', edge: 'start' },
        to: { clip: target, edge: 'end' },
      },
    }) as const;
  expect(applyEdit(c, edit('good'), built).voices.at(-1)?.anchor?.start).toBeDefined();
  expect(applyEdit(c, edit('broken'), built)).toBe(c);
  expect(applyEdit(c, edit('solo'), built)).toBe(c);
});

it('starts fading at the body when a negative seek delays an unfrozen voice', () => {
  const a = drawn(comp([once('a', { start: 1000, seek: -300, fade: { in: 200 } })])).clip('a');
  if (!a) throw new Error('missing clip');
  const s = scaleOf(2000, 2000, 0);
  expect(bodyStart(a)).toBe(1300);
  expect(clipPolygon(a, s, 0, 10, 2000)).toContain('1300,10 1500,0');
});

it('books only the hit a stationary voice and group’s initial seek stands on', () => {
  const hits = [
    { at: 200, event: 'early' },
    { at: 400, event: 'exact' },
    { at: 450, event: 'later' },
  ];
  const c = comp(
    [
      once('v', {
        start: 500,
        rate: 0,
        seek: 400,
        loop: 2,
        hits,
        patch: { kind: 'keys', period: 500, stops: [{ at: 0, delta: { glow: 1 } }] },
      }),
      once('child', { owner: 'o', loop: true }),
    ],
    [group({ id: 'o', start: 500, rate: 0, seek: 400, hits })],
  );
  const { clips, headers } = clipsOf(c, subjects, { built: compile(c, subjects) });
  const a = clips.find((v) => v.id === 'v');
  expect(a && tickTimes(a, 1000)).toEqual([500]);
  expect(headers[0]?.ticks).toEqual([500]);
});

it('draws a reverse-owned header from its chronological entry, preserving the cue mark', () => {
  const c = comp(
    [once('a', { owner: 'i', start: 200 })],
    [
      group({ id: 'o', start: 100, rate: -1, seek: 600 }),
      group({ id: 'i', owner: 'o', start: 200 }),
    ],
  );
  const h = clipsOf(c, subjects, { built: compile(c, subjects) }).headers[1];
  if (!h) throw new Error('missing inner header');
  expect(h).toMatchObject({ start: 500, entry: 100 });
  expect(headerExtent(h, scaleOf(1000, 1000, 0))?.start).toBe(100);
});

it.each([
  { seek: 0, delay: 100, passes: 0 },
  { seek: 300, delay: 200, passes: Infinity },
  // Past its passes as it starts, it leaves before any subject is asked its stagger.
  { seek: 500, delay: 200, passes: 0 },
])('projects a paused stagger at seek $seek and delay $delay', ({ seek, delay, passes }) => {
  const c = comp([once('a', { rate: 0, seek, stagger: { code: `() => ${delay}` } })]);
  const a = drawn(c).clip('a');
  expect(a).toMatchObject({ pass: 0, passes });
  if (passes === 0 && a !== undefined) {
    expect(clipPolygon(a, scaleOf(2000, 1000, 120), 0, 20, 2000)).toBe('');
  }
});

it('does not draw passes for a backward stagger that has no playing subjects', () => {
  const expired = once('late', { rate: -1, stagger: { code: '() => 500' } });
  const unmatched = once('none', {
    rate: -1,
    loop: 2,
    stagger: { code: '() => 100' },
    target: { code: '() => false' },
  });
  const { clip } = drawn(comp([expired, unmatched]));
  const late = clip('late');
  const none = clip('none');
  expect(late).toMatchObject({ passes: 0, empty: true });
  expect(none).toMatchObject({ passes: 0, empty: true, stops: [] });
  for (const a of [late, none]) {
    if (a === undefined) throw new Error('missing clip');
    expect(clipPolygon(a, scaleOf(2000, 1000, 120), 0, 20, 2000)).toBe('');
  }
});

it.each(['before', 'after', 'both'] as const)(
  'tells a target that takes nobody from one whose passes are over, frozen %s',
  (freeze) => {
    const { clip } = drawn(
      comp([
        once('none', { freeze, target: { code: '() => false' } }),
        once('over', { freeze, seek: 500, target: { code: '() => true' } }),
      ]),
    );
    expect(clip('none')).toMatchObject({ empty: true, unmatched: true });
    expect(clip('over')).toMatchObject({ empty: true });
    expect(clip('over')?.unmatched).toBeUndefined();
    expect(clip('none') && hatchOf(clip('none') as Clip)).toBe(freeze);
  },
);

it('ignores an already expired subject when locating a backward stagger', () => {
  const { clip } = drawn(
    comp([once('a', { rate: -1, stagger: { code: 's => s.col === 0 ? 400 : -100' } })]),
  );
  const a = clip('a');
  expect(a).toMatchObject({ pass: 400, passes: 1, lead: 100, spread: 0 });
  expect(a && passEnd(a)).toBe(500);
});

it('starts the forward pass after the first delayed subject enters', () => {
  const { clip } = drawn(comp([once('a', { seek: 200, stagger: { code: '() => 300' } })]));
  const a = clip('a');
  expect(a).toMatchObject({ pass: 400, passes: 1, lead: 100, spreadAt: 100 });
  expect(a && bodyStart(a)).toBe(100);
  expect(a && shownEnd(a)).toBe(500);
  expect(a && passLines(a, 2000)).toEqual([]);
});

it('keeps a forward pass open until the late subject finishes, including when edited', () => {
  const c = comp([once('a', { seek: 200, stagger: { code: 's => s.col === 0 ? 0 : 500' } })]);
  const { built, clip } = drawn(c);
  const a = clip('a');
  expect(a).toMatchObject({ pass: 400, passes: 1.75, into: 200, spread: 300 });
  expect(a && shownEnd(a)).toBe(700);
  const edited = applyEdit(c, { clip: 'a', kind: 'passes', passes: 2.75 }, built);
  expect(edited.voices[0]?.loop).toBe(2);
  expect(drawn(edited).clip('a')?.passes).toBe(2.75);
});

it('keeps hit phase relative to the cue after a reverse owner moves the clip entry', () => {
  const c = comp(
    [
      once('a', {
        owner: 'o',
        rate: -1,
        start: 500,
        seek: 100,
        patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] },
        hits: [{ at: 50, event: 'hit' }],
      }),
    ],
    [group({ id: 'o', rate: -1, seek: 1000 })],
  );
  const a = drawn(c).clip('a');
  expect(a).toMatchObject({ start: 400, marks: { start: 500 } });
  expect(a && tickTimes(a, 2000)).toEqual([450]);
});

it('draws no body for a reverse durationless motion sought before zero', () => {
  const c = comp([
    voice({
      id: 'a',
      patch: { kind: 'tween', channel: 'glow', opts: { from: 0, to: 1, ms: 400 } },
      rate: -1,
      seek: -100,
    }),
  ]);
  expect(scoreOf(c, subjects).clips[0]).toMatchObject({ passes: 0 });
});

it('renders one hit pass at undelayed voice time even when the subjects spread across two', () => {
  const c = comp([
    once('a', {
      hits: [{ at: 100, event: 'hit' }],
      stagger: { code: 's => s.col ? 300 : 100' },
    }),
  ]);
  const a = drawn(c).clip('a');
  expect(a && bodyStart(a)).toBe(100);
  expect(a && tickTimes(a, 2000)).toEqual([100]);
});

it('skips a held child’s hits behind its owner’s seek and hides a child whose stationary owner starts past its end', () => {
  const c = comp(
    [
      once('a', { owner: 'o', hits: [{ at: 100, event: 'hit' }], loop: 2 }),
      once('b', { owner: 'o', start: 100 }),
    ],
    [group({ id: 'o', rate: 0, seek: 600 })],
  );
  const { clip } = drawn(c);
  const a = clip('a');
  expect(a && tickTimes(a, 2000)).toEqual([]);
  expect(clip('b')).toMatchObject({ passes: 0, empty: true });
});

it('draws a beginless staggered function at a negative rate', () => {
  const c = comp([
    once('a', {
      rate: -1,
      patch: { kind: 'fn', period: 0, writes: ['glow'], at: '() => ({ glow: 1 })' },
      stagger: { code: '() => 100' },
    }),
  ]);
  expect(drawn(c).clip('a')).toMatchObject({ passes: Infinity, start: 0 });
});

it('counts the first subject’s own passes across a gap under a reverse owner', () => {
  const c = comp(
    [
      once('a', {
        owner: 'o',
        start: 200,
        patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { glow: 1 } }] },
        stagger: { code: 's => s.col ? 300 : 0' },
      }),
    ],
    [group({ id: 'o', rate: -1, seek: 600 })],
  );
  const a = drawn(c).clip('a');
  expect(a).toMatchObject({ start: 0, pass: 100, passes: 1, spread: 300 });
  expect(a && passLines(a, 1000)).toEqual([]);
});

it('preserves a backward endless child already playing when its forward owner enters', () => {
  const c = comp(
    [once('a', { owner: 'o', rate: -1, loop: true })],
    [group({ id: 'o', start: 1000, seek: 500 })],
  );
  expect(drawn(c).clip('a')).toMatchObject({ start: 1000, passes: Infinity, into: 100 });
});

it('uses the default end seek for hit ticks running forward through two negative rates', () => {
  const c = comp(
    [once('a', { owner: 'o', start: 100, rate: -1, hits: [{ at: 50, event: 'hit' }] })],
    [group({ id: 'o', rate: -1, seek: 1000 })],
  );
  const a = drawn(c).clip('a');
  expect(a).toMatchObject({ start: 500 });
  expect(a && tickTimes(a, 2000)).toEqual([550]);
});

it('draws the placed turn when an outward fade interrupts the voice’s fade in', () => {
  const c = comp([once('a', { loop: true, fade: { in: 1000, out: 400 }, anchor: { out: 400 } })]);
  const a = drawn(c).clip('a');
  expect(a).toMatchObject({ fadeIn: 400, fadePeak: { at: 400, weight: 0.4 } });
});

it.each([
  [
    'its own out',
    comp([once('a', { loop: true, fade: { in: 1000, out: 400 }, anchor: { out: 400 } })]),
  ],
  [
    'its group’s end',
    comp(
      [once('a', { owner: 'o', loop: true, fade: { in: 1000 } })],
      [group({ id: 'o', anchor: { end: 400 } })],
    ),
  ],
])(
  'never shortens a fade in that %s interrupts, but by a drag left from where it is drawn',
  (_, c) => {
    const a = drawn(c).clip('a') as Clip;
    expect(dragEdit(a, 'fadeIn', 100)).toBeNull();
    expect(limitEdit(a, 'fadeIn', true)).toBeNull();
    expect(dragEdit(a, 'fadeIn', -100)).toEqual({ clip: 'a', kind: 'fadeIn', ms: 300 });
  },
);

it('draws a clip by its own fades, as anchors end them, times those of the group that cuts it', () => {
  const s = scaleOf(1000, 1000, 0);
  const shape = (v: Partial<Voice>, g: Partial<Group>) => {
    const c = comp([once('a', { owner: 'o', loop: true, ...v })], [group({ id: 'o', ...g })]);
    const a = drawn(c).clip('a');
    return a && clipPolygon(a, s, 0, 10, 1000);
  };
  const own = { fade: { out: 200 }, anchor: { end: 600 } };
  expect(shape(own, {})).toBe('0,10 0,0 400,0 600,10');
  expect(shape({}, { anchor: { end: 600 }, fade: { out: 200 } })).toBe('0,10 0,0 400,0 600,10');
});

it('uses the opening of a late owner as the fade origin and retains its cue mark', () => {
  const c = comp(
    [
      once('a', {
        owner: 'o',
        start: 100,
        fade: { in: 200 },
        patch: { kind: 'keys', period: 1000, stops: [] },
      }),
    ],
    [group({ id: 'o', start: 1000, seek: 500 })],
  );
  expect(drawn(c).clip('a')).toMatchObject({
    start: 1000,
    entry: 1000,
    fadeIn: 200,
    marks: { start: 600 },
  });
});

it('shows hits after the voice enters but before its first staggered subject', () => {
  const c = comp(
    [
      once('a', {
        owner: 'o',
        start: 100,
        stagger: { code: '() => 600' },
        hits: [{ at: 500, event: 'beat' }],
        patch: { kind: 'keys', period: 1000, stops: [] },
      }),
    ],
    [group({ id: 'o', start: 1000, seek: 500 })],
  );
  const clip = drawn(c).clip('a') as Clip;
  expect(clip.start).toBe(1200);
  expect(tickTimes(clip, 2000)).toContain(1100);
});

it('keeps the weight zero when an anchored fade-out starts at the cue', () => {
  const c = comp([once('a', { start: 100, anchor: { out: 100 }, fade: { in: 400, out: 200 } })]);
  expect(drawn(c).clip('a')).toMatchObject({ fadeIn: 0, fadePeak: { at: 100, weight: 0 } });
});

it.each([{ end: 500 }, { out: 500 }])('keeps an unmatched anchored clip empty', (anchor) => {
  const c = comp([once('a', { anchor, target: { code: '() => false' }, freeze: 'both' })]);
  expect(drawn(c).clip('a')).toMatchObject({
    unmatched: true,
    empty: true,
    passes: 0,
    freezeBefore: true,
    freezeAfter: true,
  });
});

it('does not draw stagger spread for subjects entering beyond the cut', () => {
  const c = comp([
    once('a', {
      anchor: { end: 300 },
      stagger: { code: '(s) => s.index * 500' },
      patch: { kind: 'keys', period: 1000, stops: [] },
    }),
  ]);
  expect(drawn(c).clip('a')?.spread).toBe(0);
});

it.each([0, 100, 200, 300])('multiplies coincident voice and owner fades of %s ms', (fade) => {
  const a = drawn(
    comp(
      [once('a', { owner: 'o', loop: true, fade: { out: 200 }, anchor: { end: 600 } })],
      [group({ id: 'o', anchor: { end: 600 }, fade: { out: fade } })],
    ),
  ).clip('a');
  expect(a?.ownerFades).toEqual(fade ? [{ at: 600, fade }] : []);
  if (!a) throw new Error('missing clip');
  const points = clipPolygon(a, scaleOf(1000, 1000, 0), 0, 12, 1000).split(' ');
  const point =
    fade === 100 ? '550,10.5' : fade === 300 ? '500,10' : fade === 200 ? '500,9' : '600,12';
  expect(points).toContain(point);
});

it('keeps overlapping fades from owners with different anchored ends', () => {
  const a = drawn(
    comp(
      [once('a', { owner: 'inner', loop: true })],
      [
        group({ id: 'outer', anchor: { end: 1000 }, fade: { out: 400 } }),
        group({ id: 'inner', owner: 'outer', anchor: { end: 900 }, fade: { out: 200 } }),
      ],
    ),
  ).clip('a');
  expect(a?.ownerFades).toEqual([
    { at: 1000, fade: 400 },
    { at: 900, fade: 200 },
  ]);
  if (!a) throw new Error('missing clip');
  expect(clipPolygon(a, scaleOf(1000, 1000, 0), 0, 12, 1000).split(' ')).toContain('800,9');
});

it.each([0, 100])('books hits with %s ms of delay on every subject', (delay) => {
  const hits = [{ at: 50, event: 'hit' }];
  const stagger = { code: `() => ${delay}` };
  const stopped = drawn(comp([once('a', { start: 500, rate: 0, seek: 50, hits, stagger })])).clip(
    'a',
  );
  expect(stopped && tickTimes(stopped, 2000)).toEqual([500]);
  const forward = drawn(comp([once('a', { start: 500, hits, stagger })])).clip('a');
  expect(forward && tickTimes(forward, 2000)).toEqual([550]);
  const reversed = drawn(
    comp(
      [once('a', { owner: 'o', start: 100, rate: -1, hits, stagger })],
      [group({ id: 'o', rate: -1, seek: 1000 })],
    ),
  ).clip('a');
  expect(reversed && tickTimes(reversed, 2000)).toEqual([550]);
});

it('starts a fade in at the first staggered subject’s visible entry', () => {
  const a = drawn(comp([once('a', { stagger: { code: '() => 300' }, fade: { in: 200 } })])).clip(
    'a',
  );
  expect(a && clipPolygon(a, scaleOf(1000, 1000, 0), 0, 10, 1000)).toContain('300,10 500,0');
});

it('retains the slope of a voice fade cut halfway through by its owner', () => {
  const a = drawn(
    comp(
      [once('a', { owner: 'o', fade: { out: 400 } })],
      [group({ id: 'o', anchor: { end: 600 } })],
    ),
  ).clip('a');
  expect(a && clipPolygon(a, scaleOf(1000, 1000, 0), 0, 10, 1000)).toContain('400,0 600,5');
});

it('locks a visible clip whose enclosing clock has stopped', () => {
  const c = comp([once('a', { owner: 'o' })], [group({ id: 'o', start: 100, seek: 100, rate: 0 })]);
  const a = drawn(c).clip('a');
  expect(a).toMatchObject({ start: 100, locked: true });
  expect(a && dragEdit(a, 'body', 100)).toBeNull();
});
