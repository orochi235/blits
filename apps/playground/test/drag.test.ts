import type { Clip } from '@pg/widgets/ScoreLanes';
import {
  dragEdit,
  endRange,
  groupDrop,
  hatchOf,
  limitEdit,
  stepEnd,
} from '@pg/widgets/ScoreLanes/drag';
import { MAX_PASSES } from '@pg/widgets/ScoreLanes/geometry';
import { describe, expect, it } from 'vitest';

const clip = (c: Partial<Clip>): Clip => ({
  id: 'a',
  lane: 0,
  label: 'a',
  hue: 200,
  start: 100,
  pass: 500,
  passes: 2,
  fadeIn: 50,
  fadeOut: 50,
  spread: 0,
  freezeBefore: false,
  freezeAfter: false,
  ...c,
});

describe('dragEdit', () => {
  it('moves the body, not before 0', () => {
    expect(dragEdit(clip({}), 'body', 40)).toEqual({ clip: 'a', kind: 'move', start: 140 });
    expect(dragEdit(clip({}), 'body', -500)).toEqual({ clip: 'a', kind: 'move', start: 0 });
  });
  it('moves the body no later than its cut, unless the cut moves with it', () => {
    const move = (c: Partial<Clip>, dt: number) => dragEdit(clip(c), 'body', dt);
    const to = (start: number) => ({ clip: 'a', kind: 'move', start });
    const cut = { at: 700, fade: 0 };
    expect(move({ cut }, 5000)).toEqual(to(699));
    expect(move({ cut, lead: 100 }, 5000)).toEqual(to(599));
    expect(move({ cut: { ...cut, moves: { until: Infinity } } }, 5000)).toEqual(to(5100));
    expect(move({ cut: { ...cut, moves: { until: 900 } } }, 5000)).toEqual(to(899));
    expect(move({ start: 800, cut }, 50)).toEqual(to(800));
    expect(move({ start: 800, cut }, -50)).toEqual(to(750));
  });
  it('does not move an anchored clip', () => {
    expect(dragEdit(clip({ locked: true }), 'body', 40)).toBeNull();
  });
  it('snaps the end to whole passes, at least one', () => {
    expect(dragEdit(clip({}), 'end', 300)).toEqual({ clip: 'a', kind: 'passes', passes: 3 });
    expect(dragEdit(clip({}), 'end', -2000)).toEqual({ clip: 'a', kind: 'passes', passes: 1 });
  });
  it("leaves an aperiodic clip's end alone", () => {
    expect(dragEdit(clip({ pass: 0, passes: 1 }), 'end', 300)).toBeNull();
    expect(dragEdit(clip({ pass: 0, passes: Number.POSITIVE_INFINITY }), 'end', -300)).toBeNull();
  });
  it('makes an open clip finite from its arrow', () => {
    expect(dragEdit(clip({ passes: Number.POSITIVE_INFINITY }), 'end', 0)).toEqual({
      clip: 'a',
      kind: 'passes',
      passes: 1,
    });
  });
  it('clamps fades to 0..clip length', () => {
    expect(dragEdit(clip({}), 'fadeIn', 30)).toEqual({ clip: 'a', kind: 'fadeIn', ms: 80 });
    expect(dragEdit(clip({}), 'fadeOut', 30)).toEqual({ clip: 'a', kind: 'fadeOut', ms: 80 });
    expect(dragEdit(clip({}), 'fadeIn', -100)).toEqual({ clip: 'a', kind: 'fadeIn', ms: 0 });
  });
  it('keeps a fade in within the clip up to its out, and a fade out, which follows, unbounded', () => {
    expect(dragEdit(clip({}), 'fadeIn', 5000)).toEqual({ clip: 'a', kind: 'fadeIn', ms: 1000 });
    expect(dragEdit(clip({ fadeIn: 700 }), 'fadeOut', 5000)).toEqual({
      clip: 'a',
      kind: 'fadeOut',
      ms: 5050,
    });
  });
  it('snaps the end to the nearest of its stops, where it has them', () => {
    const partway = clip({ passes: 1.25, stops: [0.25, 1.25, 2.25] });
    const to = (passes: number) => ({ clip: 'a', kind: 'passes', passes });
    expect(dragEdit(partway, 'end', 200)).toBeNull();
    expect(dragEdit(partway, 'end', 300)).toEqual(to(2.25));
    expect(dragEdit(partway, 'end', -5000)).toEqual(to(0.25));
    expect(dragEdit(partway, 'end', 1e9)).toEqual(to(2.25));
    const open = clip({ passes: Number.POSITIVE_INFINITY, stops: [0.25, 1.25] });
    expect(dragEdit(open, 'end', 0)).toEqual(to(0.25));
    expect(dragEdit(clip({ stops: [] }), 'end', 300)).toBeNull();
    const cut = { at: 1100, fade: 0 }; // 2 passes from 100
    expect(dragEdit(clip({ passes: 0.25, stops: [0.25, 1.25, 2.25], cut }), 'end', 5000)).toEqual(
      to(2.25),
    );
  });
  it('drags the end from where it is drawn, short of the view end', () => {
    const to = (passes: number) => ({ clip: 'a', kind: 'passes', passes });
    const long = clip({ start: 0, pass: 1000, passes: 10 });
    expect(dragEdit(long, 'end', -1000, 5000)).toEqual(to(4));
    const open = clip({ start: 0, pass: 1000, passes: Number.POSITIVE_INFINITY });
    expect(dragEdit(open, 'end', -2400, 10000)).toEqual(to(8));
    expect(dragEdit(open, 'end', -8800, 10000)).toEqual(to(1));
  });
  it('drags an end the view cuts by where its passes end, not its fade out', () => {
    const to = (passes: number) => ({ clip: 'a', kind: 'passes', passes });
    const wave = clip({ start: 0, pass: 1000, fadeIn: 300, fadeOut: 250 });
    expect(dragEdit(wave, 'end', -400, 2000)).toEqual(to(1));
    expect(dragEdit(wave, 'end', -100, 2000)).toBeNull();
    const open = { ...wave, passes: Number.POSITIVE_INFINITY };
    expect(dragEdit(open, 'end', -400, 2000)).toEqual(to(1));
    expect(dragEdit({ ...wave, fadeOut: 2500 }, 'end', -400, 2000)).toEqual(to(1));
  });
  it('never moves the end against the drag', () => {
    const over = clip({ passes: 250 });
    expect(dragEdit(over, 'end', 500)).toBeNull();
    expect(dragEdit(over, 'end', -500)).toEqual({ clip: 'a', kind: 'passes', passes: MAX_PASSES });
  });
  it('caps passes at MAX_PASSES', () => {
    expect(dragEdit(clip({}), 'end', 1e9)).toEqual({
      clip: 'a',
      kind: 'passes',
      passes: MAX_PASSES,
    });
  });
});

describe('hatchOf', () => {
  it('reads the two freezes as one choice', () => {
    expect(hatchOf(clip({}))).toBeNull();
    expect(hatchOf(clip({ freezeBefore: true }))).toBe('before');
    expect(hatchOf(clip({ freezeAfter: true }))).toBe('after');
    expect(hatchOf(clip({ freezeBefore: true, freezeAfter: true }))).toBe('both');
  });
});

describe('groupDrop', () => {
  const clips = [
    clip({ id: 'a', lane: 0 }),
    clip({ id: 'b', lane: 1 }),
    clip({ id: 'c', lane: 2, group: 'g' }),
    clip({ id: 'd', lane: 3, group: 'g' }),
  ];
  it("groups with the lane's clip", () => {
    expect(groupDrop(clips, 'a', 1)).toEqual({ clip: 'a', kind: 'group', with: 'b' });
  });
  it('ignores its own lane, an empty lane and its own group', () => {
    expect(groupDrop(clips, 'a', 0)).toBeNull();
    expect(groupDrop(clips, 'a', 9)).toBeNull();
    expect(groupDrop(clips, 'c', 3)).toBeNull();
  });
  it('groups no clip with a skipped one, but still with others in its group', () => {
    const fitted = clips.map((c) => (c.id === 'd' ? { ...c, skipped: true } : c));
    expect(groupDrop(fitted, 'a', 3)).toBeNull();
    expect(groupDrop(fitted, 'a', 2)).toEqual({ clip: 'a', kind: 'group', with: 'c' });
  });
});

describe('the end of a clip its group cuts', () => {
  const cut = { at: 1700, fade: 0 }; // 3.2 passes from 100
  const open = clip({ passes: Number.POSITIVE_INFINITY, cut });
  it('stays at the cut, unchanged, for a drag right or none', () => {
    expect(dragEdit(open, 'end', 0)).toBeNull();
    expect(dragEdit(open, 'end', 400)).toBeNull();
    expect(dragEdit(clip({ passes: 5, cut }), 'end', 30)).toBeNull();
  });
  it('snaps left to whole passes that end before the cut', () => {
    expect(dragEdit(open, 'end', -80)).toEqual({ clip: 'a', kind: 'passes', passes: 3 });
    expect(dragEdit(open, 'end', -300)).toEqual({ clip: 'a', kind: 'passes', passes: 3 });
    expect(dragEdit(open, 'end', -700)).toEqual({ clip: 'a', kind: 'passes', passes: 2 });
    expect(dragEdit(open, 'end', -5000)).toEqual({ clip: 'a', kind: 'passes', passes: 1 });
  });
  it('stops a shorter clip at the fewest passes that reach the cut', () => {
    expect(dragEdit(clip({ cut }), 'end', 300)).toEqual({ clip: 'a', kind: 'passes', passes: 3 });
    expect(dragEdit(clip({ cut }), 'end', 5000)).toEqual({ clip: 'a', kind: 'passes', passes: 4 });
  });
});

describe('stepEnd', () => {
  const to = (passes: number) => ({ clip: 'a', kind: 'passes', passes });
  it('steps to the next stop either way, missing none', () => {
    const c = clip({ passes: 1, stops: [1, 1.25, 1.5] });
    expect(stepEnd(c, 1)).toEqual(to(1.25));
    expect(stepEnd({ ...c, passes: 1.5 }, -1)).toEqual(to(1.25));
    expect(stepEnd(c, -1)).toBeNull();
  });
  it('steps whole passes, to the next whole from partway', () => {
    expect(stepEnd(clip({ passes: 2 }), 1)).toEqual(to(3));
    expect(stepEnd(clip({ passes: 2.25 }), -1)).toEqual(to(2));
  });
});

it('does not reduce passes on a rightward drag from a clipped end', () => {
  const edit = dragEdit(clip({ start: 0, pass: 1000, passes: 2 }), 'end', 100, 1000);
  expect(edit).toBeNull();
});

describe('an end that fades out', () => {
  const to = (passes: number) => ({ clip: 'a', kind: 'passes', passes });
  const loop = clip({ start: 0, pass: 1000, fadeIn: 0, fadeOut: 500 });

  it('goes no further once its fade reaches the cut', () => {
    const c = { ...loop, cut: { at: 2400, fade: 0 } };
    expect(dragEdit(c, 'end', 500)).toBeNull();
    expect(stepEnd(c, 1)).toBeNull();
    expect(limitEdit(c, 'end', true)).toBeNull();
    expect(endRange(c)).toEqual({ min: 1, max: 2, value: 2 });
    const more = { ...c, passes: 5 };
    expect(limitEdit(more, 'end', true)).toBeNull();
    expect(stepEnd(more, -1)).toEqual(to(1));
    expect(limitEdit({ ...c, passes: 1 }, 'end', true)).toEqual(to(2));
  });
  it('snaps under a cut to the passes drawn nearest, fades and all', () => {
    const c = { ...loop, passes: Infinity, fadeOut: 600, cut: { at: 2750, fade: 0 } };
    expect(dragEdit(c, 'end', -800)).toEqual(to(1));
    expect(dragEdit(c, 'end', -500)).toEqual(to(2));
    expect(stepEnd(c, -1)).toEqual(to(2));
    expect(limitEdit(c, 'end', true)).toBeNull();
    expect(limitEdit(c, 'end', false)).toEqual(to(1));
  });
  it('keeps its passes for a small drag from the view’s end, where it is drawn', () => {
    const c = { ...loop, fadeOut: 250 };
    expect(dragEdit(c, 'end', -1, 1500)).toBeNull();
    expect(dragEdit(c, 'end', -200, 1500)).toEqual(to(1));
    expect(dragEdit({ ...c, passes: 250 }, 'end', -1, 1500)).toBeNull();
    expect(stepEnd(c, -1)).toEqual(to(1));
    expect(limitEdit(c, 'end', true)).toEqual(to(MAX_PASSES));
  });
  it('waits for an out placed after its last pass', () => {
    const c = { ...loop, passes: 1, marks: { out: 1400 } };
    expect(dragEdit(c, 'end', 200)).toBeNull(); // 2 passes end at 2500, not 1100 on
    expect(dragEdit(c, 'end', 400)).toEqual(to(2));
  });
});

it('snaps an open loop right of the view to the nearest allowed stop', () => {
  const open = clip({ start: 0, pass: 1000, passes: Infinity, fadeOut: 0 });
  expect(dragEdit(open, 'end', 1000, 4000)).toMatchObject({ passes: 5 });
  expect(dragEdit({ ...open, stops: [2, 4, 6] }, 'end', 1900, 4000)).toMatchObject({ passes: 6 });
  expect(dragEdit(open, 'end', 100, 4000)).toBeNull();
});
