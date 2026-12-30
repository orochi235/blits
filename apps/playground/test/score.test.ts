import { compile } from '@pg/blits/compile';
import type { Composition, PatchSource, Voice } from '@pg/blits/composition';
import { applyEdit, clipsOf } from '@pg/blits/score';
import { linksOf } from '@pg/blits/scoreLinks';
import { subjectsOf } from '@pg/blits/stage';
import { type Clip, type ClipEdit, hatchOf } from '@pg/widgets/ScoreLanes';
import { clipEnd } from '@pg/widgets/ScoreLanes/geometry';
import { describe, expect, it } from 'vitest';
import { comp, editOf, group, scoreOf, voice } from './helpers';

const v = (x: Partial<Voice> & Pick<Voice, 'id'>): Voice => ({
  name: x.id,
  hue: 10,
  start: 0,
  rate: 1,
  loop: 2,
  weight: 1,
  fade: { in: 100, out: 50 },
  patch: { kind: 'keys', period: 400, stops: [{ at: 0, delta: { glow: 1 } }] },
  ...x,
});
const c: Composition = {
  version: 1,
  title: 't',
  stage: { kind: 'dots', cols: 4, rows: 1 },
  length: 4000,
  levels: [],
  voices: [
    v({ id: 'a', stagger: { code: '(s) => s.col * 100' }, freeze: 'after', role: 'g' }),
    v({ id: 'b', loop: true, anchor: { start: { after: 'a' } } }),
    v({ id: 'c', patch: { kind: 'spring', channel: 'scale', opts: { to: 2 } }, loop: true }),
    v({ id: 'd', loop: false, fade: {}, anchor: { end: { of: 'c', mark: 'in', by: 20 } } }),
  ],
};
const subjects = subjectsOf(c.stage);
const at = (d: Composition, id: string) => d.voices.find((x) => x.id === id);

/** What a link to `name` writes at the top level, where a host's live mark could take a bare name. */
const first = (name: string) => ({ name, resolver: 'first' });

describe('clipsOf', () => {
  it('maps a voice to a clip', () => {
    const { clips } = scoreOf(c, subjects);
    expect(clips[0]).toMatchObject({
      id: 'a',
      lane: 0,
      label: 'a · keys',
      hue: 10,
      start: 0,
      pass: 400,
      passes: 2.75,
      fadeIn: 100,
      fadeOut: 50,
      spread: 300,
      freezeBefore: false,
      freezeAfter: true,
      group: 'g',
      locked: false,
    });
    expect(clips[1]).toMatchObject({ passes: Number.POSITIVE_INFINITY, locked: true });
    expect(clips[2]).toMatchObject({ pass: 0, label: 'c · spring', spread: 0 });
    expect(clips[3]).toMatchObject({ passes: 1, fadeIn: 0, fadeOut: 0, locked: false });
  });
  it('a spread starts at the smallest stagger', () => {
    const d = { ...c, voices: [v({ id: 'x', stagger: { code: '(s) => 100 + s.col * 50' } })] };
    expect(scoreOf(d, subjects).clips[0]).toMatchObject({ spreadAt: 100, spread: 150 });
    expect(scoreOf(c, subjects).clips[0]).not.toHaveProperty('spreadAt');
  });
  it('an anchor naming its own voice links to another voice of that name, or none', () => {
    const self = v({ id: 'x', name: 'n', anchor: { start: { after: 'n' } } });
    expect(linksOf({ ...c, voices: [self] })).toEqual([]);
    const twin = v({ id: 'y', name: 'n' });
    expect(linksOf({ ...c, voices: [self, twin] })).toEqual([
      { from: { clip: 'x', edge: 'start' }, to: { clip: 'y', edge: 'end' } },
    ]);
  });
  it('a spread covers only the subjects the target reaches', () => {
    const x = v({
      id: 'x',
      target: { code: '(s) => s.col === 0' },
      stagger: { code: '(s) => s.col * 100' },
    });
    expect(scoreOf({ ...c, voices: [x] }, subjects).clips[0]?.spread).toBe(0);
  });
  it('a spread starts where the voice starts from: a seek reaches some delays at the cue', () => {
    const fwd = v({ id: 'x', seek: 200, stagger: { code: '(s) => (s.col ? 300 : 100)' } });
    const clip = scoreOf({ ...c, voices: [fwd] }, subjects).clips[0];
    expect(clip?.spread).toBe(100);
    expect(clip).not.toHaveProperty('spreadAt');
  });
  it('a voice running back starts every delay it has already reached at the cue', () => {
    const back = v({
      id: 'x',
      rate: -1,
      loop: false,
      stagger: { code: '(s) => (s.col ? 100 : 0)' },
    });
    expect(scoreOf({ ...c, voices: [back] }, subjects).clips[0]?.spread).toBe(0);
  });
  it('a stagger answering what is not a number spreads as the mix runs it, from 0', () => {
    const x = v({ id: 'x', stagger: { code: '(s) => (s.col ? Symbol() : 100)' } });
    expect(scoreOf({ ...c, voices: [x] }, subjects).clips[0]).toMatchObject({ spread: 100 });
  });
  it('a stagger reading around spreads as the player reads it, with the pointer centered', () => {
    const code = '(() => { const near = around(3); return (s) => 100 * near(s); })()';
    const d = { ...c, voices: [v({ id: 'x', stagger: { code } })] };
    const clip = clipsOf(d, subjects, { built: compile(d, subjects, { listed: false }) }).clips[0];
    expect(clip?.spread).toBeGreaterThan(0);
  });
  it('hatches the freeze a voice takes from its group, and none on a motion patch', () => {
    const g = group({ id: 'g', freeze: 'both' });
    const spring = v({
      id: 'y',
      owner: 'g',
      freeze: 'both',
      patch: { kind: 'spring', channel: 'scale', opts: { to: 2 } },
    });
    const d = { ...c, groups: [g], voices: [v({ id: 'x', owner: 'g' }), spring] };
    const [x, y] = scoreOf(d, subjects).clips;
    expect(x).toMatchObject({ freezeBefore: true, freezeAfter: true, groupHatch: 'both' });
    expect(y).toMatchObject({ freezeBefore: false, freezeAfter: false });
  });
  it('keeps the nearest group hatch behind a member override', () => {
    const g = group({ id: 'g', freeze: 'before' });
    const inner = group({ id: 'inner', owner: 'g', freeze: 'both' });
    const d = {
      ...c,
      groups: [g, inner],
      voices: [v({ id: 'x', owner: 'inner', freeze: 'after' })],
    };
    expect(scoreOf(d, subjects).clips[0]).toMatchObject({
      freezeBefore: false,
      freezeAfter: true,
      groupHatch: 'both',
    });
    const cleared = editOf(d, { clip: 'x', kind: 'hatch', hatch: null });
    expect(scoreOf(cleared, subjects).clips[0]).toMatchObject({
      freezeBefore: true,
      freezeAfter: true,
      inheritedHatch: true,
      groupHatch: 'both',
    });
  });
  it('draws no fades when the composition reduces motion, as blits snaps them', () => {
    const g = group({ id: 'g', fade: { in: 300, out: 300 } });
    const d = { ...c, mix: { reduce: true }, groups: [g], voices: [v({ id: 'x', owner: 'g' })] };
    const score = scoreOf(d, subjects);
    expect(score.clips[0]).toMatchObject({ fadeIn: 0, fadeOut: 0 });
    expect(score.headers[0]).not.toHaveProperty('fadeIn');
  });
  it('a stagger that fails to compile spreads nothing', () => {
    const d = { ...c, voices: [v({ id: 'x', stagger: { code: '(s) =>' } })] };
    expect(scoreOf(d, subjects).clips[0]?.spread).toBe(0);
  });
  it('draws anchors as links, from the start or end they place', () => {
    expect(scoreOf(c, subjects).links).toEqual([
      { from: { clip: 'b', edge: 'start' }, to: { clip: 'a', edge: 'end' } },
      { from: { clip: 'd', edge: 'end' }, to: { clip: 'c', edge: 'start', mark: 'in' } },
    ]);
  });
  it('an anchor naming a missing voice draws no link', () => {
    const d = { ...c, voices: [v({ id: 'x', anchor: { start: { after: 'nobody' } } })] };
    expect(scoreOf(d, subjects).links).toEqual([]);
  });
  it('an anchor naming a voice outside its group or score draws no link, as blits never finds it', () => {
    const d = comp(
      [
        v({ id: 'b' }),
        v({ id: 'a', owner: 'g', anchor: { start: { after: 'b' } } }),
        v({ id: 'c', score: 's', anchor: { start: { after: 'b' } } }),
        v({ id: 'e', owner: 'g', anchor: { start: { after: { name: 'b', score: 's' } } } }),
        v({
          id: 'f',
          owner: 'g',
          score: 's',
          anchor: { start: { after: { name: 'c', score: 's' } } },
        }),
      ],
      [group({ id: 'g' })],
    );
    expect(scoreOf(d, subjects).links).toEqual([
      { from: { clip: 'f', edge: 'start' }, to: { clip: 'c', edge: 'end' } },
    ]);
  });
  it('refuses a link to a voice outside its group', () => {
    const d = comp([v({ id: 'b' }), v({ id: 'a', owner: 'g' })], [group({ id: 'g' })]);
    const edit: ClipEdit = {
      clip: 'a',
      kind: 'link',
      link: { from: { clip: 'a', edge: 'start' }, to: { clip: 'b', edge: 'end' } },
    };
    expect(editOf(d, edit)).toBe(d);
  });
  it('a link from a group header writes the group anchor, and a voice links to a group', () => {
    const d = comp([v({ id: 'a' }), v({ id: 'b', owner: 'g' })], [group({ id: 'g' })]);
    const fromGroup = editOf(d, {
      clip: 'g',
      kind: 'link',
      link: { from: { clip: 'g', edge: 'start' }, to: { clip: 'a', edge: 'end' } },
    });
    expect(fromGroup.groups?.[0]?.anchor).toEqual({ start: { after: first('a') } });
    const toGroup = editOf(d, {
      clip: 'a',
      kind: 'link',
      link: { from: { clip: 'a', edge: 'start' }, to: { clip: 'g', edge: 'end' } },
    });
    expect(toGroup.voices[0]?.anchor).toEqual({ start: { after: first('g') } });
    // Its own child cannot place it: the group would wait on itself.
    const onChild: ClipEdit = {
      clip: 'g',
      kind: 'link',
      link: { from: { clip: 'g', edge: 'start' }, to: { clip: 'b', edge: 'end' } },
    };
    expect(editOf(d, onChild)).toBe(d);
  });
  it('a join anchor links from each voice it waits on, all or any', () => {
    const d = {
      ...c,
      voices: [
        v({ id: 'a' }),
        v({ id: 'b', tags: ['t'] }),
        v({ id: 'x', anchor: { start: { all: [{ after: 'a' }, { with: 'b' }] } } }),
        v({ id: 'y', anchor: { end: { any: [{ after: 'a' }, { after: { tag: 't' } }] } } }),
      ],
    };
    expect(scoreOf(d, subjects).links).toEqual([
      { from: { clip: 'x', edge: 'start' }, to: { clip: 'a', edge: 'end' }, join: 'all' },
      { from: { clip: 'x', edge: 'start' }, to: { clip: 'b', edge: 'start' }, join: 'all' },
      { from: { clip: 'y', edge: 'end' }, to: { clip: 'a', edge: 'end' }, join: 'any' },
      { from: { clip: 'y', edge: 'end' }, to: { clip: 'b', edge: 'end' }, join: 'any' },
    ]);
  });
  it('links a voice that one path of a join requires as all, in either order', () => {
    const [x, y] = [{ after: 'a' }, { any: [{ after: 'a' }, { after: 'b' }] }];
    for (const all of [
      [x, y],
      [y, x],
    ]) {
      const d = {
        ...c,
        voices: [v({ id: 'a' }), v({ id: 'b' }), v({ id: 'z', anchor: { start: { all } } })],
      };
      expect(scoreOf(d, subjects).links).toContainEqual({
        from: { clip: 'z', edge: 'start' },
        to: { clip: 'a', edge: 'end' },
        join: 'all',
      });
    }
  });
  it('links an anchor on a group, and one to a group, as it does a voice’s', () => {
    const d = {
      ...c,
      voices: [
        v({ id: 'a' }),
        v({ id: 'x', anchor: { start: { with: 'G' } } }),
        v({ id: 'y', anchor: { start: { all: [{ after: 'G' }, { after: 'a' }] } } }),
      ],
      groups: [group({ id: 'g', name: 'G', anchor: { start: { after: 'a' } } })],
    };
    expect(scoreOf(d, subjects).links).toEqual([
      { from: { clip: 'x', edge: 'start' }, to: { clip: 'g', edge: 'start' } },
      { from: { clip: 'g', edge: 'start' }, to: { clip: 'a', edge: 'end' } },
      { from: { clip: 'y', edge: 'start' }, to: { clip: 'g', edge: 'end' }, join: 'all' },
      { from: { clip: 'y', edge: 'start' }, to: { clip: 'a', edge: 'end' }, join: 'all' },
    ]);
  });
  it('a default query links from the last eligible cue', () => {
    const d = {
      ...c,
      voices: [
        v({ id: 'a', tags: ['t'] }),
        v({ id: 'b', tags: ['t'] }),
        v({ id: 'x', tags: ['t'], anchor: { in: { of: { tag: 't' }, mark: 'coast' } } }),
        v({ id: 'y', anchor: { start: { all: [{ after: { writes: 'glow', name: 'a' } }] } } }),
        v({ id: 'z', anchor: { start: { after: { tag: 'nobody' } } } }),
      ],
    };
    expect(scoreOf(d, subjects).links).toEqual([
      {
        from: { clip: 'x', edge: 'start', mark: 'in' },
        to: { clip: 'b', edge: 'end', mark: 'coast' },
        join: 'all',
      },
      { from: { clip: 'y', edge: 'start' }, to: { clip: 'a', edge: 'end' }, join: 'all' },
    ]);
  });
});

describe('a clip’s rate', () => {
  it('divides its length, its fade out following', () => {
    const d = {
      ...c,
      voices: [v({ id: 'x', start: 100, rate: 2, patch: { ...KEYS, period: 500 } })],
    };
    expect(clipEnd(scoreOf(d, subjects).clips[0] as Clip)).toBe(600 + 50);
  });
  // blits runs `fade.in` and `fade.out` on mix time whatever the voice's or its owners' rates, so
  // the score draws and drags them in score ms as they are.
  it('leaves fades in mix ms, as blits runs them at any rate', () => {
    const d = comp(
      [voice({ id: 'x', patch: KEYS, loop: 4, rate: 2, owner: 'o', fade: { in: 400 } })],
      [group({ id: 'o', rate: 2 })],
    );
    const built = compile(d, subjects);
    const h = built.handles.get('x');
    const s0 = subjects[0] as (typeof subjects)[number];
    for (const t of [0, 100, 200]) {
      built.transport.sync(t);
      built.mix.probe(s0);
    }
    expect(h?.weightOf(s0)).toBeCloseTo(0.5, 6);
    const marks = built.mix.marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY);
    const of = (m: string) => marks.find((x) => x.voice === h?.id && x.mark === m)?.timestamp;
    expect((of('in') ?? 0) - (of('start') ?? 0)).toBe(400);
    expect(clipsOf(d, subjects, { built }).clips[0]).toMatchObject({ fadeIn: 400 });
    expect(applyEdit(d, { clip: 'x', kind: 'fadeIn', ms: 300 }, built).voices[0]?.fade.in).toBe(
      300,
    );
  });
  it('at 0 never ends and has no passes; backward for ever it keeps its passes', () => {
    const still = { ...c, voices: [v({ id: 'x', rate: 0 })] };
    expect(scoreOf(still, subjects).clips[0]).toMatchObject({ pass: 0, passes: Infinity });
    const back = { ...c, voices: [v({ id: 'x', rate: -1, loop: true })] };
    const clip = scoreOf(back, subjects).clips[0];
    expect(clip).toMatchObject({ pass: 400, passes: Infinity });
    expect(clip?.stops?.slice(0, 2)).toEqual([1, 2]);
  });
});

const KEYS: Extract<PatchSource, { kind: 'keys' }> = {
  kind: 'keys',
  period: 400,
  stops: [{ at: 0, delta: { glow: 1 } }],
};
const once = (id: string, over: Partial<Voice> = {}) =>
  voice({ id, patch: KEYS, loop: false, ...over });

describe('groups on the score', () => {
  // A span of 700 ms under an owner at rate 2 holding three 400 ms voices in a queue: `b` may run
  // twice as fast and is, `c` is ballast and is shed.
  const g = comp(
    [
      once('a', { owner: 's' }),
      once('b', { owner: 's', hints: { faster: 2 } }),
      once('c', { owner: 's', hints: { ballast: true } }),
      once('x', { start: 300 }),
    ],
    [
      group({ id: 'o', start: 200, rate: 2 }),
      group({ id: 's', kind: 'span', owner: 'o', span: { duration: 700 } }),
    ],
  );
  const built = compile(g, subjects);
  const laid = clipsOf(g, subjects, { built });
  const clip = (id: string) => laid.clips.find((x) => x.id === id);

  it('lays rows out depth-first, a header above its members', () => {
    expect(laid.headers.map((h) => [h.id, h.lane, h.depth])).toEqual([
      ['o', 0, 0],
      ['s', 1, 1],
    ]);
    expect(laid.clips.map((x) => [x.id, x.lane, x.depth])).toEqual([
      ['a', 2, 2],
      ['b', 3, 2],
      ['c', 4, 2],
      ['x', 5, undefined],
    ]);
  });
  it('places a span’s children where blits put them, each after the last, locked', () => {
    expect(clip('a')).toMatchObject({ start: 200, pass: 200, passes: 1, locked: true });
    expect(clip('b')).toMatchObject({ start: 400, pass: 100, factor: 2, locked: true });
    expect(clip('a')).not.toHaveProperty('factor');
  });
  it('shows a shed child skipped, at its natural length', () => {
    expect(clip('c')).toMatchObject({ start: 500, pass: 200, skipped: true });
    expect(clip('b')).not.toHaveProperty('skipped');
  });
  it('retains the skipped status of ballast with an end anchor', () => {
    const d = {
      ...g,
      voices: g.voices.map((x) => (x.id === 'c' ? { ...x, anchor: { end: 10000 } } : x)),
    };
    expect(scoreOf(d, subjects).clips.find((x) => x.id === 'c')?.skipped).toBe(true);
  });
  it('does not mark an already-finished child as shed when another child was skipped', () => {
    const fitted = comp(
      [
        once('kept', {
          owner: 's',
          patch: { kind: 'keys', period: 500, stops: [{ at: 0, delta: { glow: 1 } }] },
          fade: {},
        }),
        once('spent', {
          owner: 's',
          patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { glow: 1 } }] },
          seek: 100,
          fade: {},
        }),
        once('ballast', {
          owner: 's',
          patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] },
          hints: { ballast: true },
          fade: {},
        }),
      ],
      [group({ id: 's', kind: 'span', span: { duration: 500, fit: [{ kind: 'shed' }] } })],
    );
    const score = clipsOf(fitted, subjects, { built: compile(fitted, subjects) });
    expect(score.clips.find((clip) => clip.id === 'ballast')).toMatchObject({ skipped: true });
    const spent = score.clips.find((clip) => clip.id === 'spent');
    expect(spent).toMatchObject({ passes: 0 });
    expect(spent).not.toHaveProperty('skipped');
  });

  it('gives a span’s header its extent, budget and fit', () => {
    const [o, s] = laid.headers;
    expect(s).toMatchObject({ label: 's · span', start: 200, end: 550, budget: 550, fell: false });
    expect(s).not.toHaveProperty('over');
    expect(o).toMatchObject({ label: 'o · owner', start: 200, end: 550 });
    expect(o).not.toHaveProperty('budget');
  });
  it('shows how far a span runs over its budget', () => {
    const tight = {
      ...g,
      groups: g.groups?.map((x) =>
        x.id === 's' && x.kind === 'span'
          ? { ...x, span: { duration: 300, fit: [{ kind: 'overrun' as const }] } }
          : x,
      ),
    };
    const s = clipsOf(tight, subjects, { built: compile(tight, subjects) }).headers[1];
    expect(s?.budget).toBe(350);
    expect(s?.over).toBeGreaterThan(0);
  });
  it('a folded group hides everything under it', () => {
    const folded = clipsOf(g, subjects, { built, folded: new Set(['s']) });
    expect(folded.headers.map((h) => [h.id, h.folded])).toEqual([
      ['o', false],
      ['s', true],
    ]);
    expect(folded.clips.map((x) => [x.id, x.lane])).toEqual([['x', 2]]);
    const outer = clipsOf(g, subjects, { built, folded: new Set(['o']) });
    expect(outer.headers.map((h) => h.id)).toEqual(['o']);
    expect(outer.clips.map((x) => x.id)).toEqual(['x']);
  });
});

describe('applyEdit', () => {
  it('writes drawn passes as loop, a move as start, and fades as fade', () => {
    let d = editOf(c, { clip: 'a', kind: 'passes', passes: 3.75 });
    d = editOf(d, { clip: 'a', kind: 'move', start: 250 });
    d = editOf(d, { clip: 'a', kind: 'fadeOut', ms: 80 });
    expect(d.voices[0]).toMatchObject({ loop: 3, start: 250, fade: { in: 100, out: 80 } });
    expect(c.voices[0]?.loop).toBe(2);
  });
  it('writes a link as an anchor on the voice it starts from', () => {
    const d = editOf(c, {
      clip: 'c',
      kind: 'link',
      link: { from: { clip: 'c', edge: 'start' }, to: { clip: 'a', edge: 'start' } },
    });
    expect(at(d, 'c')?.anchor).toEqual({ start: { with: first('a') } });
  });
  it('a link from an end edge anchors the end, replacing an out anchor', () => {
    const e = editOf(
      { ...c, voices: [...c.voices, v({ id: 'e', anchor: { out: 5 } })] },
      {
        clip: 'e',
        kind: 'link',
        link: { from: { clip: 'e', edge: 'end' }, to: { clip: 'b', edge: 'end' } },
      },
    );
    expect(at(e, 'e')?.anchor).toEqual({ end: { after: first('b') } });
  });
  it('a link redrawn onto the edge it already meets rewrites an offset anchor', () => {
    const link = (anchor: Voice['anchor']) => {
      const d = { ...c, voices: [v({ id: 'intro' }), v({ id: 'lead', anchor })] };
      const edit: ClipEdit = {
        clip: 'lead',
        kind: 'link',
        link: { from: { clip: 'lead', edge: 'start' }, to: { clip: 'intro', edge: 'start' } },
      };
      return [d, editOf(d, edit)] as const;
    };
    const [, moved] = link({ start: { before: 'intro', by: 200 } });
    expect(at(moved, 'lead')?.anchor).toEqual({ start: { with: first('intro') } });
    const [d, kept] = link({ start: { with: 'intro' } });
    expect(kept).toBe(d);
  });
  it('refuses a link between members of one blend', () => {
    const d = {
      ...c,
      voices: [v({ id: 'p', role: 'r' }), v({ id: 'q', role: 'r' })],
      blends: { r: { code: '0.5' } },
    };
    const edit: ClipEdit = {
      clip: 'p',
      kind: 'link',
      link: { from: { clip: 'p', edge: 'start' }, to: { clip: 'q', edge: 'start' } },
    };
    expect(editOf(d, edit)).toBe(d);
  });
  it('refuses a link that would make two voices wait on each other', () => {
    const d = {
      ...c,
      voices: [v({ id: 'a' }), v({ id: 'b', anchor: { start: { after: 'a' } } }), v({ id: 'x' })],
    };
    const link = (edge: 'start' | 'end', to: string): ClipEdit => ({
      clip: 'a',
      kind: 'link',
      link: { from: { clip: 'a', edge }, to: { clip: to, edge: 'end' } },
    });
    expect(editOf(d, link('start', 'b'))).toBe(d);
    expect(editOf(d, link('end', 'b'))).toBe(d);
    expect(at(editOf(d, link('start', 'x')), 'a')?.anchor).toEqual({
      start: { after: first('x') },
    });
  });
  it('keeps an any-join playable when an edit adds a wait through one branch', () => {
    const initial = comp([
      v({ id: 'wave' }),
      v({ id: 'settle' }),
      v({ id: 'drift', anchor: { end: { any: [{ after: 'wave' }, { after: 'settle' }] } } }),
    ]);
    const wait = (from: string, to: string): ClipEdit => ({
      clip: from,
      kind: 'link',
      link: { from: { clip: from, edge: 'end' }, to: { clip: to, edge: 'end' } },
    });
    const linked = editOf(initial, wait('wave', 'drift'));
    expect(linked).not.toBe(initial);
    expect(editOf(linked, wait('settle', 'wave'))).toBe(linked);
  });

  it('rejects a display link to a named mark as an edge edit', () => {
    const d = comp([v({ id: 'a' }), v({ id: 'b', anchor: { start: { of: 'a', mark: 'coast' } } })]);
    const link = scoreOf(d, subjects).links.find((link) => link.from.clip === 'b');
    expect(link?.to.mark).toBe('coast');
    if (link === undefined) throw new Error('missing coast link');
    // @ts-expect-error A display link can name marks that the edge editor cannot apply.
    expect(editOf(d, { clip: 'b', kind: 'link', link })).toBe(d);
  });

  it('does not offer or save a hatch on a motion clip', () => {
    expect(scoreOf(c, subjects).clips.find((clip) => clip.id === 'c')).toMatchObject({
      canHatch: false,
      freezeBefore: false,
      freezeAfter: false,
    });
    expect(editOf(c, { clip: 'c', kind: 'hatch', hatch: 'both' })).toBe(c);
  });

  it('writes a hatch as freeze, and none removes it', () => {
    expect(at(editOf(c, { clip: 'b', kind: 'hatch', hatch: 'both' }), 'b')?.freeze).toBe('both');
    expect(at(editOf(c, { clip: 'a', kind: 'hatch', hatch: null }), 'a')).not.toHaveProperty(
      'freeze',
    );
  });
  it('joining a grouped clip takes its role', () => {
    const d = editOf(c, { clip: 'c', kind: 'group', with: 'a' });
    expect(at(d, 'c')?.role).toBe('g');
    expect(at(d, 'a')?.role).toBe('g');
  });
  it('joining an ungrouped clip gives both a fresh role', () => {
    const d = editOf(
      { ...c, voices: [...c.voices, v({ id: 'e', role: 'group 1' })] },
      { clip: 'b', kind: 'group', with: 'c' },
    );
    expect(at(d, 'b')?.role).toBe('group 2');
    expect(at(d, 'c')?.role).toBe('group 2');
  });
  it('a fresh role skips one a saved blend is keyed by', () => {
    const d = editOf(
      { ...c, blends: { 'group 1': { code: '0.5' } } },
      { clip: 'b', kind: 'group', with: 'c' },
    );
    expect(at(d, 'b')?.role).toBe('group 2');
  });
  it('leaving a group removes the role', () => {
    expect(at(editOf(c, { clip: 'a', kind: 'group', with: null }), 'a')).not.toHaveProperty('role');
  });
  it('a group left with one voice is dissolved', () => {
    const pair = { ...c, voices: [...c.voices, v({ id: 'e', role: 'g' })] };
    const left = editOf(pair, { clip: 'e', kind: 'group', with: null });
    expect(left.voices.filter((x) => x.role !== undefined)).toEqual([]);
    const moved = editOf(pair, { clip: 'e', kind: 'group', with: 'b' });
    expect(at(moved, 'a')).not.toHaveProperty('role');
    expect([at(moved, 'e')?.role, at(moved, 'b')?.role]).toEqual(['group 1', 'group 1']);
    const trio = { ...pair, voices: [...pair.voices, v({ id: 'f', role: 'g' })] };
    expect(at(editOf(trio, { clip: 'e', kind: 'group', with: null }), 'a')?.role).toBe('g');
  });
  it('an edit naming no voice changes nothing', () => {
    expect(editOf(c, { clip: 'nobody', kind: 'move', start: 5 })).toBe(c);
    expect(editOf(c, { clip: 'a', kind: 'group', with: 'nobody' })).toBe(c);
  });
});

/** Every edit a clip can report, carrying the values it already shows. */
function sameEdits(clip: Clip, all: ReturnType<typeof clipsOf>): ClipEdit[] {
  const edits: ClipEdit[] = [
    { clip: clip.id, kind: 'move', start: clip.start },
    { clip: clip.id, kind: 'passes', passes: clip.passes },
    { clip: clip.id, kind: 'fadeIn', ms: clip.fadeIn },
    { clip: clip.id, kind: 'fadeOut', ms: clip.fadeOut },
    { clip: clip.id, kind: 'hatch', hatch: hatchOf(clip) },
  ];
  const mate = all.clips.find(
    (o) => o.id !== clip.id && o.group !== undefined && o.group === clip.group,
  );
  if (mate) edits.push({ clip: clip.id, kind: 'group', with: mate.id });
  // A joined link, or one meeting a mark, is drawn, not dragged: a drag meets an edge, and
  // replaces the anchor with one waiting on that edge.
  for (const link of all.links)
    if (link.from.clip === clip.id && !link.join && !link.from.mark && !link.to.mark)
      edits.push({
        clip: clip.id,
        kind: 'link',
        link: {
          from: { clip: link.from.clip, edge: link.from.edge },
          to: { clip: link.to.clip, edge: link.to.edge },
        },
      });
  return edits;
}

describe('voice → clip → edit → voice', () => {
  const grouped = {
    ...c,
    voices: [
      ...c.voices,
      v({ id: 'e', role: 'g' }),
      v({ id: 'f', seek: 300 }),
      v({ id: 'g', rate: -1, loop: true }),
      v({ id: 'h', rate: -2, seek: 500, anchor: { start: { any: [{ after: 'a' }] } } }),
    ],
  };
  it('an edit carrying a clip’s own values leaves its voice unchanged', () => {
    const all = scoreOf(grouped, subjects);
    for (const clip of all.clips)
      for (const edit of sameEdits(clip, all))
        expect(editOf(grouped, edit), `${clip.id} ${edit.kind}`).toBe(grouped);
  });
  it('an edited voice reads back as the edited clip', () => {
    const edits: ClipEdit[] = [
      { clip: 'a', kind: 'move', start: 120 },
      { clip: 'b', kind: 'passes', passes: 4 },
      { clip: 'd', kind: 'fadeIn', ms: 30 },
      { clip: 'a', kind: 'fadeOut', ms: 10 },
      { clip: 'd', kind: 'hatch', hatch: 'before' },
      { clip: 'c', kind: 'group', with: 'b' },
    ];
    let d = c;
    for (const edit of edits) d = editOf(d, edit);
    const [a, b, cc, dd] = scoreOf(d, subjects).clips;
    expect(a).toMatchObject({ start: 120, fadeOut: 10 });
    expect(b).toMatchObject({ passes: 4, group: cc?.group });
    expect(dd).toMatchObject({ freezeBefore: true, freezeAfter: false });
    expect(cc?.group).toBeDefined();
    expect(dd).toMatchObject({ fadeIn: 30 });
  });
  it('a clip cued partway or backward snaps its right edge to a loop’s worth', () => {
    const d = {
      ...c,
      voices: [v({ id: 'f', seek: 300 }), v({ id: 'g', rate: -1 }), v({ id: 'h', seek: 900 })],
    };
    const [f, g, h] = scoreOf(d, subjects).clips;
    expect(f?.stops?.slice(0, 3)).toEqual([0.25, 1.25, 2.25]);
    expect(g?.stops?.slice(0, 3)).toEqual([1, 2, 3]);
    expect(h?.stops?.slice(0, 2)).toEqual([0.75, 1.75]);
    const edits: ClipEdit[] = [
      { clip: 'f', kind: 'passes', passes: 3.25 },
      { clip: 'g', kind: 'passes', passes: 5 },
      { clip: 'h', kind: 'passes', passes: 0.75 },
    ];
    let e = d;
    for (const edit of edits) e = editOf(e, edit);
    expect(e.voices.map((x) => x.loop)).toEqual([4, 5, 3]);
    expect(scoreOf(e, subjects).clips.map((x) => x.passes)).toEqual([3.25, 5, 0.75]);
    expect(editOf(d, { clip: 'f', kind: 'passes', passes: 2 })).toBe(d);
  });
  it('a backward clip with a seek stops where the seek leaves no more to add', () => {
    const d = { ...c, voices: [v({ id: 'h', rate: -1, seek: 500, loop: 1 })] };
    const [h] = scoreOf(d, subjects).clips;
    expect(h?.stops).toEqual([1, 1.25]);
    const longer = editOf(d, { clip: 'h', kind: 'passes', passes: 1.25 });
    expect(at(longer, 'h')?.loop).toBe(2);
    expect(scoreOf(longer, subjects).clips[0]?.passes).toBe(1.25);
  });
});

it('keeps join links to voices with multiline ids', () => {
  const c = comp([
    v({ id: 'first\npart', tags: ['lead'] }),
    v({ id: 'follower', anchor: { start: { all: [{ with: { tag: 'lead' } }] } } }),
  ]);
  expect(scoreOf(c, []).links).toContainEqual({
    from: { clip: 'follower', edge: 'start' },
    to: { clip: 'first\npart', edge: 'start' },
    join: 'all',
  });
});

it('keeps a score grouping edit from stranding a sibling anchor', () => {
  const c = {
    ...comp(
      [
        v({ id: 'moving', owner: 'first' }),
        v({ id: 'follower', owner: 'first', anchor: { start: { after: 'moving' } } }),
        v({ id: 'a', owner: 'second', role: 'mixed' }),
        v({ id: 'b', owner: 'second', role: 'mixed' }),
      ],
      [group({ id: 'first' }), group({ id: 'second' })],
    ),
    blends: { mixed: { code: '() => 0.5' } },
  };
  expect(editOf(c, { kind: 'group', clip: 'moving', with: 'a' })).toBe(c);
});

it('keeps a playable span blend when a score grouping edit adds a motion voice', () => {
  const c = {
    ...comp(
      [
        v({ id: 'motion', patch: { kind: 'spring', channel: 'scale', opts: { to: 2 } } }),
        v({ id: 'a', owner: 'span', role: 'mixed' }),
        v({ id: 'b', owner: 'span', role: 'mixed' }),
      ],
      [group({ id: 'span', kind: 'span', span: { order: 'together' } })],
    ),
    blends: { mixed: { code: '() => 0.5' } },
  };
  expect(compile(c, subjects).errors).toEqual([]);
  expect(editOf(c, { kind: 'group', clip: 'motion', with: 'a' })).toBe(c);
});

it.each([undefined, { code: '() => 0' }])(
  'draws no pass when the target reaches nobody (stagger %j)',
  (stagger) => {
    const composition = comp([
      v({ id: 'a', loop: false, target: { code: '(s) => s.row === 1' }, stagger }),
    ]);
    const score = scoreOf(composition, subjects);
    expect(score.clips[0]).toMatchObject({ empty: true, passes: 0 });
  },
);

it('requires a Score link shared by every alternative', () => {
  const c = comp([
    v({ id: 'a' }),
    v({ id: 'b' }),
    v({ id: 'c' }),
    v({
      id: 'follower',
      anchor: {
        start: {
          any: [
            { all: [{ after: 'a' }, { after: 'b' }] },
            { all: [{ after: 'a' }, { after: 'c' }] },
          ],
        },
      },
    }),
  ]);
  expect(scoreOf(c, subjects).links.map(({ to, join }) => [to.clip, join])).toEqual([
    ['a', 'all'],
    ['b', 'any'],
    ['c', 'any'],
  ]);
});
