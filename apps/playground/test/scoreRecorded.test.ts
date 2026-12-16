import type { PatchSource, Voice } from '@pg/blits/composition';
import { passLines, shownEnd } from '@pg/widgets/ScoreLanes/geometry';
import { tickTimes } from '@pg/widgets/ScoreLanes/Marks';
import { describe, expect, it } from 'vitest';
import { comp, editOf, group, scoreOf, subjects, voice } from './helpers';

// The scenarios skulkr's registry held open against the score's clips, by their ids there.

const keyed = (period: number): PatchSource => ({
  kind: 'keys',
  period,
  stops: [{ at: 0, delta: { glow: 1 } }],
});
const cued = (period: number, over: Partial<Voice> = {}) =>
  voice({ id: 'a', patch: keyed(period), loop: false, ...over });
const clipOf = (...args: Parameters<typeof comp>) => {
  const [clip] = scoreOf(comp(...args), subjects).clips;
  if (!clip) throw new Error('no clip');
  return clip;
};

describe('a score clip', () => {
  it('stops at a placed end, its hits too (d-22829e6c96)', () => {
    const hits = [100, 700].map((at) => ({ at, event: 'x' }));
    const clip = clipOf([cued(1000, { start: 100, anchor: { end: 500 }, hits })]);
    expect(shownEnd(clip)).toBe(500);
    expect(tickTimes(clip, 2000)).toEqual([200]);
  });

  it('spreads a stagger that follows the pointer (d-24f288f28a)', () => {
    const code = '(() => { const near = around(3); return (s) => 100 * near(s); })()';
    expect(clipOf([cued(400, { stagger: { code } })]).spread).toBeGreaterThan(0);
  });

  it('waits out a seek before its passes (d-603061063b)', () => {
    const clip = clipOf([cued(1000, { seek: -200, hits: [{ at: 100, event: 'x' }] })]);
    expect(clip).toMatchObject({ start: 0, lead: 200, passes: 1 });
    expect(shownEnd(clip)).toBe(1200);
    expect(tickTimes(clip, 2000)).toEqual([300]);
  });

  it('spreads from where a seek lets each subject in (d-62794d1ccb)', () => {
    const stagger = { code: '(s) => (s.col ? 300 : 100)' };
    expect(clipOf([cued(400, { seek: 200, stagger })]).spread).toBe(100);
  });

  it('waits out a seek past its end, run back (d-77f076becf)', () => {
    const clip = clipOf([cued(500, { rate: -1, seek: 700 })]);
    expect(clip).toMatchObject({ start: 0, lead: 200, passes: 1 });
    expect(shownEnd(clip)).toBe(700);
  });

  it('has no part pass left where its group comes in on a boundary (d-7c733a60a4)', () => {
    const clip = clipOf(
      [cued(400, { owner: 'g', loop: 2, seek: 100 })],
      [group({ id: 'g', rate: -1, seek: 300 })],
    );
    expect(clip).toMatchObject({ start: 0, passes: 1 });
    expect(clip.into).toBeUndefined();
  });

  it('hatches the freeze its group gives it (d-8aca301ad2)', () => {
    const clip = clipOf([cued(400, { owner: 'g' })], [group({ id: 'g', freeze: 'both' })]);
    expect(clip).toMatchObject({ freezeBefore: true, freezeAfter: true });
  });

  it('keeps the dividers of an endless loop run back (d-a1ee2d7d90)', () => {
    const clip = clipOf([cued(500, { loop: true, rate: -1 })]);
    expect(passLines(clip, 1600)).toEqual([500, 1000, 1500]);
  });

  it('reads a stagger that gives no number as none (d-a5dd44449e)', () => {
    expect(clipOf([cued(400, { stagger: { code: '() => Symbol()' } })])).toMatchObject({
      spread: 0,
      passes: 1,
    });
  });

  it('can end an endless loop run back (d-c62949702a)', () => {
    const c = comp([cued(1000, { loop: true, rate: -1 })]);
    const [clip] = scoreOf(c, subjects).clips;
    expect(clip?.stops?.slice(0, 3)).toEqual([1, 2, 3]);
    const edited = editOf(c, { clip: 'a', kind: 'passes', passes: 3 });
    expect(edited.voices[0]?.loop).toBe(3);
    expect(scoreOf(edited, subjects).clips[0]?.passes).toBe(3);
  });

  it('leaves out the subjects its target does (d-ceb3ef950d)', () => {
    const target = { code: '(s) => s.col === 0' };
    const stagger = { code: '(s) => s.col * 100' };
    expect(clipOf([cued(400, { target, stagger })]).spread).toBe(0);
  });

  it('starts subjects together where a voice run back is past their delays (d-ef78c8c700)', () => {
    const stagger = { code: '(s) => (s.col ? 100 : 0)' };
    expect(clipOf([cued(1000, { rate: -1, stagger })]).spread).toBe(0);
  });
});

describe('a voice that failed to compile', () => {
  const c = comp([cued(400, { start: 200, rate: 2, loop: 3, target: { code: '(s) =>' } })]);

  it('is drawn at its own start, one pass long', () => {
    expect(scoreOf(c, subjects).clips[0]).toMatchObject({ start: 200, pass: 200, passes: 1 });
  });
  it('can be moved, and not looped', () => {
    expect(editOf(c, { clip: 'a', kind: 'move', start: 350 }).voices[0]?.start).toBe(350);
    expect(scoreOf(c, subjects).clips[0]?.stops).toEqual([]);
    expect(editOf(c, { clip: 'a', kind: 'passes', passes: 1 })).toBe(c);
  });
});

it('draws a voice sought past its end as no bar, not as one still waiting', () => {
  const clip = clipOf([cued(400, { seek: 500 })]);
  expect(clip).toMatchObject({ start: 0, passes: 0, empty: true });
  expect(clip.pending).toBeUndefined();
});

it('offers the loops that bring in a subject the cue starts past', () => {
  const c = comp([
    cued(100, { seek: 450, stagger: { code: '(s) => [0, 130, 260][s.col] + s.row * 40' } }),
  ]);
  const [clip] = scoreOf(c, subjects).clips;
  // Four passes are over as it starts. From five on, it plays until the last subject, 300 ms in, ends.
  expect(clip).toMatchObject({ passes: 0, empty: true });
  expect(clip?.stops?.slice(0, 3)).toEqual([3.5, 4.5, 5.5]);
});
