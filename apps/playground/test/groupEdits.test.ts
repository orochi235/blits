import { withVoice } from '@pg/blits/blend';
import type { Composition, Group, Voice } from '@pg/blits/composition';
import { groupsFull } from '@pg/blits/edit';
import {
  addGroup,
  deleteGroup,
  deleteVoice,
  joinGroup,
  setAnnounced,
  setGroup,
  tryDeleteVoice,
} from '@pg/blits/groupEdits';
import { without } from '@pg/blits/keyed';
import { load } from '@pg/blits/load';
import { describe, expect, it } from 'vitest';
import { comp, group, voice } from './helpers';

const vv = (id: string, over: Partial<Voice> = {}) =>
  voice({ id, patch: { kind: 'keys', period: 400, stops: [] }, loop: false, ...over });
const span = (id: string, over: Partial<Extract<Group, { kind: 'span' }>> = {}) =>
  group({ id, kind: 'span', span: {}, ...over });
const ids = (c: Composition) => c.voices.map((x) => x.id);
const g = (c: Composition, id: string) => c.groups?.find((x) => x.id === id) as Group;
const vo = (c: Composition, id: string) => c.voices.find((x) => x.id === id);
const loads = (c: Composition) => expect(load(structuredClone(c))).not.toBeNull();

describe('addGroup', () => {
  it('adds a group with defaults and a name unique across voices and groups', () => {
    const d = addGroup(comp([vv('a', { name: 'group 1' })]), 'owner');
    expect(d.groups?.[0]).toMatchObject({
      name: 'group 2',
      kind: 'owner',
      start: 0,
      rate: 1,
      weight: 1,
      fade: {},
    });
    expect(d.groups?.[0]).not.toHaveProperty('span');
    const e = addGroup(d, 'span');
    expect(e.groups?.[1]).toMatchObject({ name: 'group 3', kind: 'span', span: {} });
    expect(new Set([...ids(e), ...(e.groups ?? []).map((x) => x.id)]).size).toBe(3);
    expect(e.groups?.[1]?.hue).not.toBe(e.groups?.[0]?.hue);
    loads(e);
  });

  it('adds none past MAX_GROUPS', () => {
    let c = comp([vv('a')]);
    while (!groupsFull(c)) c = addGroup(c, 'owner');
    expect(addGroup(c, 'span')).toBe(c);
    loads(c);
  });
});

describe('joinGroup', () => {
  it('moves a voice under a group or back to the top, reordering voices to cue order', () => {
    const c = comp([vv('a'), vv('b'), vv('c', { owner: 'g' })], [group({ id: 'g' })]);
    const d = joinGroup(c, 'b', 'g');
    expect(vo(d, 'b')?.owner).toBe('g');
    expect(ids(d)).toEqual(['a', 'b', 'c']);
    const e = joinGroup(c, 'a', 'g');
    expect(ids(e)).toEqual(['a', 'c', 'b']);
    loads(e);
    const top = joinGroup(e, 'c', null);
    expect(vo(top, 'c')).not.toHaveProperty('owner');
    loads(top);
  });

  it('moves a whole blend in cue order without reversing its stops', () => {
    const owner = group({ id: 'g' });
    const members = [vv('a', { role: 'blend' }), vv('b', { role: 'blend' })] as const;
    const blends = { blend: { code: '() => 0' } };
    const c = { ...comp([vv('c', { owner: 'g' }), ...members], [owner]), blends };
    expect(ids(joinGroup(c, 'b', 'g'))).toEqual(['c', 'a', 'b']);
    const split = { ...comp([members[0], vv('x'), members[1]], [owner]), blends };
    const joined = joinGroup(split, 'a', 'g');
    expect(ids(joined)).toEqual(['a', 'b', 'x']);
    expect(vo(joined, 'b')?.owner).toBe('g');
  });

  it('refuses a move that removes an anchor target from its sibling scope', () => {
    const o = group({ id: 'o' });
    const intro = vv('intro', { score: 'main' });
    const follow = vv('follow', { score: 'main', anchor: { start: { after: 'intro' } } });
    const c = comp([intro, follow], [o]);
    expect(joinGroup(c, 'follow', 'o')).toBe(c);
    expect(joinGroup(c, 'intro', 'o')).toBe(c);

    const global = { ...follow, anchor: { start: { after: { name: 'intro', score: 'main' } } } };
    const scoped = comp([intro, global], [o]);
    expect(vo(joinGroup(scoped, 'follow', 'o'), 'follow')?.owner).toBe('o');
  });

  it('joining a span drops the start and the start anchor, keeping the end anchor', () => {
    const c = comp(
      [
        vv('a', { start: 300, anchor: { in: 50, end: { after: { name: 'b', score: 'score' } } } }),
        vv('b', { score: 'score' }),
      ],
      [span('s')],
    );
    const d = joinGroup(c, 'a', 's');
    expect(vo(d, 'a')).toMatchObject({
      owner: 's',
      start: 0,
      anchor: { end: { after: { name: 'b', score: 'score' } } },
    });
    expect(vo(d, 'a')?.anchor).not.toHaveProperty('in');
    loads(d);
    const bare = joinGroup({ ...c, voices: [vv('a', { anchor: { start: 5 } })] }, 'a', 's');
    expect(vo(bare, 'a')).not.toHaveProperty('anchor');
  });

  it('joining a span makes a finite patch loop once and refuses a motion voice', () => {
    const spring = voice({ id: 'm', patch: { kind: 'spring', channel: 'scale', opts: {} } });
    const c = comp([vv('a', { loop: true }), vv('b', { loop: 3 }), spring], [span('s')]);
    const d = ['a', 'b', 'm'].reduce((x, id) => joinGroup(x, id, 's'), c);
    expect(vo(d, 'a')?.loop).toBe(1);
    expect(vo(d, 'b')?.loop).toBe(3);
    expect(vo(d, 'm')).toBe(spring);
    expect(joinGroup(d, 'm', 's')).toBe(d);
    loads(d);
  });

  it('a group joining a span drops its start and start anchor', () => {
    const c = comp(
      [vv('a', { owner: 'k' })],
      [span('s'), span('k', { start: 40, anchor: { start: 5 } })],
    );
    const d = joinGroup(c, 'k', 's');
    expect(g(d, 'k')).toMatchObject({ owner: 's', start: 0 });
    expect(g(d, 'k')).not.toHaveProperty('anchor');
    loads(d);
  });

  it('fits a reverse child at the same speed in the forward direction', () => {
    const c = comp([vv('a', { rate: -2 })], [span('s'), group({ id: 'o' })]);
    expect(vo(joinGroup(c, 'a', 's'), 'a')?.rate).toBe(2);
    const owned = joinGroup(c, 'a', 'o');
    expect(vo(setGroup(owned, { ...g(owned, 'o'), kind: 'span' }), 'a')?.rate).toBe(2);
  });

  it('leaving a span drops the hints', () => {
    const c = comp(
      [vv('a', { owner: 's', hints: { faster: 2 } })],
      [span('s'), group({ id: 'o' })],
    );
    expect(vo(joinGroup(c, 'a', 'o'), 'a')).not.toHaveProperty('hints');
    expect(vo(joinGroup(c, 'a', null), 'a')).not.toHaveProperty('hints');
  });

  it('refuses an owner into a span, a cycle, and unknown ids', () => {
    const c = comp(
      [vv('a', { owner: 'in' })],
      [group({ id: 'out' }), group({ id: 'in', owner: 'out' }), span('s')],
    );
    expect(joinGroup(c, 'out', 's')).toBe(c);
    expect(joinGroup(c, 'out', 'in')).toBe(c);
    expect(joinGroup(c, 'out', 'out')).toBe(c);
    expect(joinGroup(c, 'nobody', 'out')).toBe(c);
    expect(joinGroup(c, 'a', 'nobody')).toBe(c);
    expect(joinGroup(c, 'a', 'in')).toBe(c);
    const nested = joinGroup(c, 's', 'in');
    expect(g(nested, 's').owner).toBe('in');
    loads(nested);
  });
});

describe('deleteGroup', () => {
  it('moves what it holds up to its parent', () => {
    const c = comp(
      [vv('a', { owner: 'in' }), vv('b')],
      [group({ id: 'out' }), group({ id: 'in', owner: 'out' }), group({ id: 'k', owner: 'in' })],
    );
    const d = deleteGroup(c, 'in');
    expect(d.groups?.map((x) => x.id)).toEqual(['out', 'k']);
    expect(vo(d, 'a')?.owner).toBe('out');
    expect(g(d, 'k').owner).toBe('out');
    loads(d);
    const top = deleteGroup(d, 'out');
    expect(vo(top, 'a')).not.toHaveProperty('owner');
    expect(g(top, 'k')).not.toHaveProperty('owner');
    loads(top);
    expect(deleteGroup(c, 'nobody')).toBe(c);
  });

  it('refuses deleting a group that the remaining score timing depends on', () => {
    const c = comp([vv('follow', { anchor: { start: { after: 'intro' } } })], [span('intro')]);
    expect(deleteGroup(c, 'intro')).toBe(c);
    const withMark = { ...c, announced: [{ name: 'intro', at: 400 }] };
    expect(deleteGroup(withMark, 'intro').groups).toEqual([]);
  });

  it('a deleted span’s members lose their hints', () => {
    const c = comp([vv('a', { owner: 's', hints: { ballast: true } })], [span('s')]);
    expect(vo(deleteGroup(c, 's'), 'a')).not.toHaveProperty('hints');
  });
});

describe('deleteVoice', () => {
  const after = (name: string) => ({ anchor: { start: { after: name } } });

  it('keeps the only voice an anchor waits on', () => {
    const c = comp([vv('a'), vv('b', after('a'))]);
    expect(deleteVoice(c, 'a')).toBe(c);
    expect(tryDeleteVoice(c, 'a').refused).toBe('“b” would lose what its anchor waits on');
    expect(deleteVoice(c, 'b').voices.map((v) => v.id)).toEqual(['a']);
    expect(deleteVoice(c, 'nobody')).toBe(c);
  });

  it('removes one whose name another voice answers to', () => {
    const c = comp([vv('a'), vv('twin', { name: 'a' }), vv('b', after('a'))]);
    expect(deleteVoice(c, 'a').voices.map((v) => v.id)).toEqual(['twin', 'b']);
  });

  it('removes a blend member no anchor names, and the blend with the last of them', () => {
    const blended = {
      ...comp([vv('a', { role: 'tone' }), vv('b', { role: 'tone' }), vv('c', after('b'))]),
      blends: { tone: { code: '(s) => s.x' } },
    };
    expect(deleteVoice(blended, 'b')).toBe(blended);
    const one = deleteVoice(blended, 'a');
    expect(one.voices.map((v) => v.id)).toEqual(['b', 'c']);
    expect(one.blends).toEqual(blended.blends);
    expect(deleteVoice(deleteVoice(one, 'c'), 'b').blends).toBeUndefined();
  });
});

describe('setGroup', () => {
  const held = comp(
    [vv('a', { owner: 's', hints: { faster: 2 } })],
    [span('s', { span: { duration: 500 } })],
  );

  it('excludes span settings from authored owners', () => {
    const owner = group({ id: 'owner' });
    // @ts-expect-error Only spans may carry span settings.
    const invalid: Group = { ...owner, kind: 'owner', span: { duration: 500 } };
    expect(load(comp([], [invalid]))).toBeNull();
  });

  it('replaces the group, keeping span settings only on a span', () => {
    const renamed = setGroup(held, { ...g(held, 's'), name: 'x', rate: 2 });
    expect(g(renamed, 's')).toMatchObject({ name: 'x', rate: 2, span: { duration: 500 } });
    const owner = setGroup(held, { ...without(g(held, 's'), 'span'), kind: 'owner' });
    expect(g(owner, 's')).not.toHaveProperty('span');
    expect(vo(owner, 'a')).not.toHaveProperty('hints');
    loads(owner);
    const back = setGroup(owner, { ...g(owner, 's'), kind: 'span' });
    expect(g(back, 's').span).toEqual({});
    loads(back);
  });

  it('refuses switching an owner to a span while it holds a motion voice, which a span cannot fit', () => {
    const spring = voice({
      id: 'm',
      owner: 'o',
      patch: { kind: 'spring', channel: 'scale', opts: {} },
    });
    const c = comp([spring], [group({ id: 'o' })]);
    expect(setGroup(c, { ...g(c, 'o'), kind: 'span' })).toBe(c);
  });

  it('refuses switching to an owner while a span holds it', () => {
    const c = comp([], [span('s'), span('k', { owner: 's' })]);
    expect(setGroup(c, { ...without(g(c, 'k'), 'span'), kind: 'owner' })).toBe(c);
  });

  it('switching an owner to a span refuses an owner it holds, and places its voices', () => {
    const c = comp(
      [vv('a', { owner: 'o', start: 200 })],
      [group({ id: 'o' }), group({ id: 'inner', owner: 'o' })],
    );
    expect(setGroup(c, { ...g(c, 'o'), kind: 'span' })).toBe(c);
    const solo = comp([vv('a', { owner: 'o', start: 200 })], [group({ id: 'o' })]);
    const d = setGroup(solo, { ...g(solo, 'o'), kind: 'span' });
    expect(vo(d, 'a')?.start).toBe(0);
    loads(d);
  });

  it('a changed owner goes through the join rules', () => {
    const c = comp([vv('b'), vv('a', { owner: 'k' })], [group({ id: 'o' }), group({ id: 'k' })]);
    const d = setGroup(c, { ...g(c, 'k'), owner: 'o' });
    expect(g(d, 'k').owner).toBe('o');
    expect(setGroup(c, { ...g(c, 'o'), owner: 'o' })).toBe(c);
    expect(setGroup(c, { ...g(c, 'o'), id: 'nobody' })).toBe(c);
    loads(d);
  });

  it('judges a move and a kind switch made together by the tree they make', () => {
    const c = comp([vv('a', { owner: 'k' })], [span('s'), span('k', { owner: 's' })]);
    const d = setGroup(c, { ...without(without(g(c, 'k'), 'owner'), 'span'), kind: 'owner' });
    expect(g(d, 'k')).toMatchObject({ kind: 'owner' });
    expect(g(d, 'k')).not.toHaveProperty('owner');
    loads(d);
  });

  it('lets an imported backward span be edited without changing its rate', () => {
    const raw = comp([], [span('s', { rate: -1 })]);
    const c = load(raw) as Composition;
    const renamed = setGroup(c, { ...g(c, 's'), name: 'renamed' });
    expect(g(renamed, 's')).toMatchObject({ name: 'renamed', rate: -1 });
    expect(setGroup(renamed, { ...g(renamed, 's'), rate: -2 })).toBe(renamed);
  });

  it('refuses a span that runs back', () => {
    const c = comp([vv('a', { owner: 'o' })], [group({ id: 'o', rate: -1 })]);
    expect(setGroup(c, { ...g(c, 'o'), kind: 'span' })).toBe(c);
  });
});

it('refuses a move that leaves the selected last tag match without the custom mark', () => {
  const c = comp(
    [
      vv('first', { tags: ['lead'], marks: { peak: 100 } }),
      vv('second', { tags: ['lead'] }),
      vv('third', { tags: ['lead'], marks: { peak: 200 } }),
      vv('follower', { anchor: { start: { of: { tag: 'lead' }, mark: 'peak' } } }),
    ],
    [group({ id: 'owner' })],
  );
  expect(joinGroup(c, 'third', 'owner')).toBe(c);
});

it('refuses a move that retargets a sibling query into a cycle', () => {
  const c = comp(
    [
      vv('a', {
        owner: 'g',
        score: 'main',
        tags: ['lead'],
        anchor: { start: { with: { name: 'b', score: 'main' } } },
      }),
      vv('b', { score: 'main', anchor: { start: { with: { tag: 'lead' } } } }),
      vv('c', { score: 'main', tags: ['lead'] }),
    ],
    [group({ id: 'g' })],
  );
  expect(joinGroup(c, 'b', 'g')).toBe(c);
  const safe = { ...c, voices: c.voices.map((v) => (v.id === 'a' ? without(v, 'anchor') : v)) };
  expect(vo(joinGroup(safe, 'b', 'g'), 'b')?.owner).toBe('g');
});

it('refuses to rename the group that a voice still anchors to', () => {
  const intro = group({ id: 'g', name: 'intro' });
  const opening = { ...intro, name: 'opening' };
  const c = comp([vv('follow', { anchor: { start: { after: 'intro' } } })], [intro]);
  expect(setGroup(c, opening)).toBe(c);
  const unanchored = comp([vv('follow')], [intro]);
  expect(g(setGroup(unanchored, opening), 'g').name).toBe('opening');
});

it('protects a custom mark when a new group would take precedence', () => {
  const c = comp([
    vv('lead', { marks: { peak: 1 } }),
    vv('reply', { anchor: { start: { of: { resolver: 'last' }, mark: 'peak' } } }),
  ]);
  expect(addGroup(c, 'owner')).toBe(c);
});

it('refuses aperiodic children on a direct move or a span conversion', () => {
  const a = vv('a', {
    owner: 'owner',
    patch: { kind: 'fn', period: 0, writes: [], at: '() => ({})' },
  });
  const owner = group({ id: 'owner' });
  const c = comp([a], [owner, span('span')]);
  expect(joinGroup(c, 'a', 'span')).toBe(c);
  expect(setGroup(c, { ...owner, kind: 'span' })).toBe(c);
});

it('keeps a group tag and mark while a sibling anchor uses them', () => {
  const lead = group({ id: 'lead', tags: ['lead'], marks: { peak: 1 } });
  const c = comp(
    [vv('reply', { anchor: { start: { of: { tag: 'lead' }, mark: 'peak' } } })],
    [lead],
  );
  expect(setGroup(c, { ...lead, marks: {} })).toBe(c);
  expect(setGroup(c, { ...lead, tags: [] })).toBe(c);
});

it('refuses a group anchor that closes a placement cycle', () => {
  const a = group({ id: 'a', anchor: { start: { with: 'b' } } });
  const b = group({ id: 'b' });
  const c = comp([], [a, b]);
  expect(setGroup(c, { ...b, anchor: { start: { with: 'a' } } })).toBe(c);
});

it('preserves the last target of an unchanged anchor across voice and announced mark edits', () => {
  const lead = vv('beat');
  const follower = vv('hit', { anchor: { start: { with: 'beat' } } });
  const beat = { name: 'beat', at: 100 };
  const voiced = comp([lead, follower]);
  const marked = { ...comp([follower]), announced: [beat] };
  const both = { ...voiced, announced: [beat] };

  expect(withVoice(voiced, { ...lead, name: 'other' })).toBe(voiced);
  expect(setAnnounced(marked, [])).toBe(marked);
  expect(setAnnounced(marked, [{ ...beat, name: 'other' }])).toBe(marked);
  expect(setAnnounced(marked, [{ ...beat, at: 200 }])).not.toBe(marked);
  expect(withVoice(both, { ...lead, name: 'other' })).not.toBe(both);
  expect(setAnnounced(both, [])).not.toBe(both);
});

it('refuses promoting a blend from a together span into a queue', () => {
  const c = {
    ...comp(
      [vv('a', { owner: 'inner', role: 'pair' }), vv('b', { owner: 'inner', role: 'pair' })],
      [span('outer'), span('inner', { owner: 'outer', span: { order: 'together' } })],
    ),
    blends: { pair: { code: '() => 1' } },
  };
  expect(deleteGroup(c, 'inner')).toBe(c);
});
