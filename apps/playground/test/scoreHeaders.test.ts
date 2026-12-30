import { compile } from '@pg/blits/compile';
import type { Composition } from '@pg/blits/composition';
import { clipsOf } from '@pg/blits/score';
import { headerExtent, scaleOf } from '@pg/widgets/ScoreLanes/geometry';
import { describe, expect, it } from 'vitest';
import { comp, group, scoreOf, subjects, voice } from './helpers';

const keys = { kind: 'keys' as const, period: 400, stops: [{ at: 0, delta: { glow: 1 } }] };
const laid = (c: Composition) => clipsOf(c, subjects, { built: compile(c, subjects) });

describe('a group header', () => {
  it('runs on past the coast of a member that freezes there', () => {
    const c = comp(
      [voice({ id: 'a', patch: keys, loop: false, owner: 'o', freeze: 'after' })],
      [group({ id: 'o' })],
    );
    const s = laid(c);
    expect(s.headers[0]?.end).toBe(Number.POSITIVE_INFINITY);
    expect(s.clips[0]).not.toHaveProperty('cut');
  });
});

describe('a group header’s fades', () => {
  it('are none under reduced motion', () => {
    const c: Composition = {
      ...comp(
        [voice({ id: 'a', patch: keys, owner: 'o' })],
        [group({ id: 'o', fade: { in: 300 } })],
      ),
      mix: { reduce: true },
    };
    expect(laid(c).headers[0]).not.toHaveProperty('fadeIn');
  });

  it('draw no fade out at an end it reaches with nothing to fade', () => {
    const c = comp(
      [voice({ id: 'a', patch: keys, loop: false, owner: 's' })],
      [group({ id: 's', kind: 'span', span: { duration: 1000 }, fade: { out: 200 } })],
    );
    expect(laid(c).headers[0]).not.toHaveProperty('fadeOut');
  });
});

describe('a group header waiting on its start', () => {
  it('draws no hit or budget before blits places it', () => {
    const c = comp(
      [voice({ id: 'a', patch: keys, owner: 's' })],
      [
        group({
          id: 's',
          kind: 'span',
          span: { duration: 500 },
          hits: [{ at: 50, event: 'x' }],
          anchor: { start: { with: 'cue' } },
        }),
      ],
    );
    const h = laid(c).headers[0];
    expect(h).toHaveProperty('pending', true);
    expect(h).not.toHaveProperty('ticks');
    expect(h).not.toHaveProperty('budget');
  });
});

describe('a span header’s budget', () => {
  it('counts from where its clock starts, past its seek', () => {
    const c = comp(
      [voice({ id: 'a', patch: keys, loop: false, owner: 's' })],
      [group({ id: 's', kind: 'span', start: 100, seek: 200, span: { duration: 500 } })],
    );
    expect(laid(c).headers[0]?.budget).toBe(400);
    expect(scoreOf(c, subjects).headers[0]?.budget).toBe(400);
  });
});

describe('a group header’s hits', () => {
  it('leave out one its seek passed, which the player skips', () => {
    const c = comp(
      [voice({ id: 'a', patch: keys, owner: 'o' })],
      [
        group({
          id: 'o',
          start: 1000,
          seek: 300,
          hits: [100, 300, 400].map((at) => ({ at, event: 'x' })),
        }),
      ],
    );
    expect(laid(c).headers[0]?.ticks).toEqual([1000, 1100]);
  });
});

it('cuts off a subgroup’s hits at its enclosing end', () => {
  const c = comp(
    [voice({ id: 'a', patch: keys, owner: 'inner' })],
    [
      group({ id: 'outer', anchor: { end: 300 } }),
      group({ id: 'inner', owner: 'outer', hits: [{ at: 500, event: 'hit' }] }),
    ],
  );
  expect(laid(c).headers[1]?.end).toBe(300);
  expect(laid(c).headers[1]?.ticks).toBeUndefined();
});

it('reads a fitted subgroup’s budget and hits from the seek its clock retains', () => {
  const c = comp(
    [voice({ id: 'a', patch: keys, loop: false, owner: 'inner' })],
    [
      group({ id: 'outer', kind: 'span', span: { duration: 800 } }),
      group({
        id: 'inner',
        owner: 'outer',
        kind: 'span',
        seek: 100,
        span: { duration: 500 },
        hits: [{ at: 100, event: 'hit' }],
      }),
    ],
  );
  const built = compile(c, subjects);
  const score = clipsOf(c, subjects, { built });
  expect(built.groupHandles.get('inner')?.elapsed).toBe(100);
  expect(score.headers[1]).toMatchObject({ budget: 400, ticks: [0] });
});

it('shows a fade reversal where the group starts fading out below full weight', () => {
  const c = comp(
    [voice({ id: 'a', patch: keys, owner: 'o' })],
    [group({ id: 'o', fade: { in: 1000, out: 400 }, anchor: { out: 400 } })],
  );
  expect(laid(c).headers[0]).toMatchObject({
    fadeIn: 400,
    fadeOut: 400,
    fadePeak: { at: 400, weight: 0.4 },
    end: 800,
  });
});

it('shows only the hit a stopped group reaches at its initial reading', () => {
  const c = comp(
    [voice({ id: 'a', patch: keys, owner: 'o' })],
    [
      group({
        id: 'o',
        rate: 0,
        hits: [
          { at: 0, event: 'now' },
          { at: 50, event: 'later' },
        ],
      }),
    ],
  );
  expect(laid(c).headers[0]?.ticks).toEqual([0]);
});

it('starts a subgroup’s incoming fade when its late owner opens', () => {
  const c = comp(
    [voice({ id: 'a', patch: keys, owner: 'inner' })],
    [
      group({ id: 'outer', start: 1000, seek: 500 }),
      group({ id: 'inner', owner: 'outer', start: 100, fade: { in: 200 } }),
    ],
  );
  const h = laid(c).headers[1];
  expect(h).toMatchObject({ start: 600, entry: 1000, fadeIn: 200 });
  expect(h && headerExtent(h, scaleOf(2000, 2000, 0))?.fadeFrom).toBe(1000);
});

it.each([0, 1000])(
  'preserves a subgroup’s own fade under an earlier cut, with %s ms of fade in',
  (fadeIn) => {
    const c = comp(
      [voice({ id: 'a', patch: keys, owner: 'inner' })],
      [
        group({ id: 'outer', anchor: { end: 600 } }),
        group({
          id: 'inner',
          owner: 'outer',
          anchor: { out: 400 },
          fade: { in: fadeIn, out: 400 },
        }),
      ],
    );
    const h = laid(c).headers[1];
    expect(h).toMatchObject({ end: 600, fadeOut: 400 });
    if (fadeIn > 0) expect(h?.fadePeak).toEqual({ at: 400, weight: 0.4 });
    expect(h && headerExtent(h, scaleOf(1000, 1000, 0))?.fadeTo).toBe(800);
  },
);

it('draws an outer fade through an inner hard cutoff', () => {
  const c = comp(
    [voice({ id: 'a', patch: keys, owner: 'inner' })],
    [
      group({ id: 'outer', anchor: { end: 1000 }, fade: { out: 600 } }),
      group({ id: 'inner', owner: 'outer', anchor: { end: 800 } }),
    ],
  );
  const { headers, clips } = laid(c);
  const h = headers[1];
  expect(h && headerExtent(h, scaleOf(1000, 1000, 0))?.under).toEqual([{ at: 1000, fade: 600 }]);
  expect(clips[0]).toMatchObject({ cut: { at: 800 }, ownerFades: [{ at: 1000, fade: 600 }] });
});

it.each([
  [100, 200, 400],
  [0, 300, 500],
])('keeps the shortened group fade from %s to %s', (start, end, out) => {
  const c = comp(
    [voice({ id: 'a', patch: keys, owner: 'o' })],
    [group({ id: 'o', start, anchor: { end }, fade: { out } })],
  );
  const { headers, clips } = laid(c);
  expect(headers[0]).toMatchObject({ end, fadeOut: end - start });
  expect(clips[0]?.cut).toMatchObject({ at: end, fade: end - start });
});

it('retains a shortened group fade when the enclosing cut falls inside it', () => {
  const c = comp(
    [voice({ id: 'a', patch: keys, owner: 'inner' })],
    [
      group({ id: 'outer', anchor: { end: 200 } }),
      group({ id: 'inner', owner: 'outer', start: 100, anchor: { end: 300 }, fade: { out: 400 } }),
    ],
  );
  expect(laid(c).headers[1]).toMatchObject({ end: 200, fadeEnd: 300, fadeOut: 200 });
});

it('lets a member extend an owner whose end waits on a looping voice', () => {
  const c = comp(
    [
      voice({ id: 'member', patch: keys, loop: false, owner: 'owner' }),
      voice({ id: 'endless', patch: keys, loop: true }),
    ],
    [group({ id: 'owner', anchor: { end: { after: 'endless' } } })],
  );
  const score = laid(c);
  expect(score.headers[0]).toMatchObject({ end: 400, endsWithMembers: true });
  expect(score.clips.find((clip) => clip.id === 'member')?.cut?.moves).toEqual({
    until: Infinity,
    grows: true,
  });
});

it('lets a member move and grow until the other branch of an owner end', () => {
  const c = comp(
    [
      voice({ id: 'member', name: 'member', patch: keys, loop: false, owner: 'owner' }),
      voice({ id: 'later', name: 'later', start: 400, patch: keys, loop: false }),
    ],
    [
      group({
        id: 'owner',
        anchor: { end: { any: [{ after: 'member' }, { after: 'later' }] } },
      }),
    ],
  );
  const score = laid(c);
  expect(score.clips.find((clip) => clip.id === 'member')?.cut).toMatchObject({
    at: 400,
    moves: { until: 800, grows: true },
  });
});
