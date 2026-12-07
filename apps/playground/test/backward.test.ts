import { keys, mix } from '@msb235/blits';
import { playOf } from '@pg/blits/clip';
import { compile } from '@pg/blits/compile';
import type { Composition, Group, PatchSource, Voice } from '@pg/blits/composition';
import { FRAME } from '@pg/blits/frame';
import { KIT, type Mixed } from '@pg/blits/kit';
import { load } from '@pg/blits/load';
import { placedOf } from '@pg/blits/placed';
import { applyEdit, clipsOf } from '@pg/blits/score';
import type { Subject } from '@pg/blits/stage';
import { passLines } from '@pg/widgets/ScoreLanes/geometry';
import { tickTimes } from '@pg/widgets/ScoreLanes/Marks';
import { describe, expect, it } from 'vitest';
import { comp, group, same, subjects, voice } from './helpers';

const stops = [
  { at: 0, delta: { scale: 1 } },
  { at: 1, delta: { scale: 2 } },
];
const KEYS: PatchSource = { kind: 'keys', period: 400, stops };
const twice = (over: Partial<Voice> = {}) => voice({ id: 'a', patch: KEYS, loop: 2, ...over });
const hand = () => mix<Subject, Mixed>(KIT, { stepMs: FRAME });

describe('a voice cued partway or backward', () => {
  it.each([
    ['a seek', { seek: 300 }],
    ['a rate below 0', { rate: -1 }],
    ['both', { rate: -2, seek: 500, freeze: 'before' as const }],
  ])('gives the poses of the hand-written cue with %s', (_, over) => {
    const built = compile(comp([twice({ start: 100, ...over })]), subjects);
    expect(built.errors).toEqual([]);
    const m = hand();
    m.cue({ patch: keys(400, stops), loop: 2, start: 100, ...over });
    same(built, m);
  });

  it('draws what is left to play, where blits ends it', () => {
    const cases: [Partial<Voice>, number][] = [
      [{ seek: 300 }, 500],
      [{ rate: -1 }, 800],
      [{ rate: -2, seek: 500 }, 250],
      [{ rate: 2, seek: 100 }, 350],
    ];
    for (const [over, length] of cases) {
      const c = comp([twice({ start: 100, ...over })]);
      const built = compile(c, subjects);
      const [clip] = clipsOf(c, subjects, { built }).clips;
      if (!clip) throw new Error('no clip');
      expect(clip.pass * clip.passes).toBeCloseTo(length, 9);
      expect(placedOf(built).get('a')?.coast).toBeCloseTo(100 + length, 9);
    }
  });

  it('puts the pass dividers and hit ticks where the passes turn', () => {
    expect(playOf(400, 1, 2, 300)).toEqual({ pass: 400, passes: 1.25, into: 300 });
    expect(playOf(400, -1, 2)).toEqual({ pass: 400, passes: 2 });
    expect(playOf(400, -2, 2, 500)).toEqual({ pass: 200, passes: 1.25, into: 150 });
    expect(playOf(400, -1, Number.POSITIVE_INFINITY)).toEqual({ pass: 400, passes: Infinity });
    expect(playOf(400, 0, 2).pass).toBe(0);
    // A seek before its passes forward, or past them backward, leads them by what blits hides.
    expect(playOf(1000, 1, 1, -200)).toEqual({ pass: 1000, passes: 1, lead: 200 });
    expect(playOf(500, -1, 1, 700)).toEqual({ pass: 500, passes: 1, lead: 200 });
    const c = comp([twice({ seek: 300, hits: [{ at: 50, event: 'x' }] })]);
    const [clip] = clipsOf(c, subjects).clips;
    if (!clip) throw new Error('no clip');
    expect(passLines(clip, 2000)).toEqual([100]);
    expect(tickTimes(clip, 2000)).toEqual([150]);
    const back = clipsOf(comp([twice({ rate: -1, hits: [{ at: 50, event: 'x' }] })]), subjects);
    expect(back.clips[0]?.label).toBe('a · keys · backward');
    expect(back.clips[0]?.ticks).toBeUndefined();
  });

  it('sets loop by its right edge, to the loop that leaves what the clip shows', () => {
    const c = comp([twice({ seek: 300 })]);
    expect(applyEdit(c, { clip: 'a', kind: 'passes', passes: 1 })).toBe(c);
    const longer = applyEdit(c, { clip: 'a', kind: 'passes', passes: 2.25 });
    expect(longer.voices[0]?.loop).toBe(3);
    const built = compile(longer, subjects);
    const [clip] = clipsOf(longer, subjects, { built }).clips;
    expect(placedOf(built).get('a')?.coast).toBeCloseTo(clip ? clip.pass * clip.passes : 0, 9);
  });

  it('loads a seek, and refuses one that is no number', () => {
    const c = comp([twice({ seek: 300, rate: -1 })]);
    expect(load(JSON.parse(JSON.stringify(c)))).toEqual(c);
    expect(load(comp([twice({ seek: 'end' as never })]))).toBeNull();
  });

  it("loads a voice's own stepMs, and refuses one below 0", () => {
    const c = comp([twice({ stepMs: 8 })]);
    expect(load(JSON.parse(JSON.stringify(c)))).toEqual(c);
    expect(load(comp([twice({ stepMs: -1 })]))).toBeNull();
  });
});

describe('a group cued partway or backward', () => {
  const under = (g: Partial<Group>) =>
    comp(
      [voice({ id: 'a', patch: KEYS, loop: false, start: 100, owner: 'g' })],
      [group({ id: 'g', start: 50, ...g })],
    );
  const drawn = (c: Composition) => clipsOf(c, subjects, { built: compile(c, subjects) });

  it('draws a member under a group run back from where it comes back to its end', () => {
    const [clip] = drawn(under({ rate: -1, seek: 700 })).clips;
    expect(clip).toMatchObject({ start: 250, pass: 400, passes: 1, label: 'a · keys · backward' });
    expect(clip?.skipped).toBeUndefined();
    // A seek partway into the member draws only what is left, from the group's start.
    const [part] = drawn(under({ rate: -1, seek: 300 })).clips;
    expect(part).toMatchObject({ start: 50, pass: 400, passes: 0.5 });
  });

  it('divides a member a group runs back by its own passes, from its end to its seek', () => {
    const c = comp(
      [
        voice({
          id: 'a',
          patch: { ...KEYS, period: 1000 },
          loop: 2,
          seek: 250,
          start: 0,
          owner: 'g',
        }),
      ],
      [group({ id: 'g', start: 0, rate: -1, seek: 3000 })],
    );
    const [clip] = drawn(c).clips;
    expect(clip).toMatchObject({ start: 1250, pass: 1000, passes: 1.75 });
    expect(clip?.into).toBeUndefined();
    if (clip) expect(passLines(clip, 5000)).toEqual([2250]);
  });

  it('draws a member running back in a group running back from its start forward', () => {
    const c = comp(
      [
        voice({
          id: 'a',
          patch: { ...KEYS, period: 1000 },
          loop: 1,
          rate: -1,
          start: 1000,
          owner: 'g',
        }),
      ],
      [group({ id: 'g', start: 0, rate: -1, seek: 2000 })],
    );
    expect(drawn(c).clips[0]).toMatchObject({ start: 0, pass: 1000, passes: 1 });
  });

  it('draws an endless member a group runs back from the group start to where it leaves', () => {
    const c = comp(
      [voice({ id: 'a', patch: { ...KEYS, period: 1000 }, loop: true, start: 200, owner: 'g' })],
      [group({ id: 'g', start: 0, rate: -1, seek: 1000 })],
    );
    expect(drawn(c).clips[0]).toMatchObject({ start: 0, pass: 1000, passes: 0.8, into: 200 });
  });

  it('moves a member under a group run back by the drag, from where it is drawn', () => {
    const c = under({ rate: -1, seek: 700 });
    const built = compile(c, subjects);
    const moved = applyEdit(c, { clip: 'a', kind: 'move', start: 260 }, built);
    expect(moved.voices[0]?.start).toBe(90);
  });

  it("notches a group's hits on its header up to its end, one behind its seek taken late, and none running back", () => {
    const hits = [
      { at: 50, event: 'behind' },
      { at: 300, event: 'b' },
      { at: 2000, event: 'past' },
    ];
    const [header] = drawn(under({ rate: 2, seek: 100, hits })).headers;
    expect(header).toMatchObject({ start: 50, end: 250, ticks: [25, 150] });
    const [back] = drawn(under({ rate: -1, seek: 700, hits })).headers;
    expect(back?.ticks).toBeUndefined();
    expect(back?.label).toBe('g · owner · backward');
  });

  it("loads a group's seek, tags, score, and hits, and refuses a bad hit", () => {
    const c = under({ seek: 100, tags: ['band'], score: 's', hits: [{ at: 0, event: 'e' }] });
    expect(load(JSON.parse(JSON.stringify(c)))).toEqual(c);
    expect(load(under({ hits: [{ at: -1, event: 'e' }] }))).toBeNull();
    expect(load(under({ seek: 'end' as never }))).toBeNull();
  });
});

it('draws staggered entry times for a reverse seek beyond the last pass', () => {
  const scene = comp([
    twice({
      patch: { ...KEYS, period: 100 },
      loop: false,
      rate: -1,
      seek: 150,
      stagger: { code: 's => s.col === 0 ? 0 : 25' },
    }),
  ]);
  expect(clipsOf(scene, subjects).clips[0]).toMatchObject({ spreadAt: 25, spread: 25 });
});

it('shows a paused voice indefinitely only while its seek is inside the passes', () => {
  expect(playOf(400, 0, 1, -200)).toEqual({ pass: 0, passes: 0 });
  expect(playOf(400, 0, 1, 401)).toEqual({ pass: 0, passes: 0 });
  expect(playOf(400, 0, 1, 200)).toEqual({ pass: 0, passes: Infinity });
});

it('leaves a gap before the reverse owner reaches a child’s negative seek', () => {
  const scene = comp(
    [twice({ owner: 'g', loop: false, start: 100, seek: -200 })],
    [group({ id: 'g', rate: -1, seek: 1000 })],
  );
  const built = compile(scene, subjects);
  const [clip] = clipsOf(scene, subjects, { built }).clips;
  expect(placedOf(built).get('a')?.start).toBe(900);
  expect(clip).toMatchObject({ start: 300, pass: 400, passes: 1 });
});

it('offers loop stops only for the part a reverse owner can play', () => {
  const scene = comp(
    [twice({ owner: 'g', seek: 250, patch: { ...KEYS, period: 1000 } })],
    [group({ id: 'g', rate: -1, seek: 1250 })],
  );
  const built = compile(scene, subjects);
  const [clip] = clipsOf(scene, subjects, { built }).clips;
  expect(clip).toMatchObject({ passes: 1.25, stops: [0.75, 1.25] });
  expect(applyEdit(scene, { clip: 'a', kind: 'passes', passes: 1.75 }, built)).toBe(scene);
  expect(applyEdit(scene, { clip: 'a', kind: 'passes', passes: 1.25 }, built)).toBe(scene);
  const shorter = applyEdit(scene, { clip: 'a', kind: 'passes', passes: 0.75 }, built);
  expect(shorter.voices[0]?.loop).toBe(1);
});
