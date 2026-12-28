import { type Clip, type ClipEdit, hatchOf } from '@pg/widgets/ScoreLanes';
import { clipEdit } from '@pg/widgets/ScoreLanes/clip-edit';
import { clipPolygon, scaleOf, shownEnd } from '@pg/widgets/ScoreLanes/geometry';
import { tickTimes } from '@pg/widgets/ScoreLanes/Marks';
import { describe, expect, it } from 'vitest';

/** Two passes cued at 1000 with the marks a compiled clip carries. */
const placed = (c: Partial<Clip> = {}): Clip => ({
  id: 'a',
  lane: 0,
  label: 'a',
  hue: 200,
  start: 1000,
  pass: 1000,
  passes: 2,
  fadeIn: 300,
  fadeOut: 100,
  spread: 0,
  freezeBefore: false,
  freezeAfter: false,
  marks: { start: 1000, in: 1300, coast: 3000, out: 3000, end: 3100 },
  ...c,
});
type Local = Exclude<ClipEdit, { kind: 'link' | 'group' }>;
type Bare<E> = E extends Local ? Omit<E, 'clip'> : never;
const edit = (c: Clip, e: Bare<Local>) => clipEdit(c, { clip: 'a', ...e } as Local);
const s = scaleOf(5000, 5000, 0);
const drawn = (c: Clip) => clipPolygon(c, s, 0, 10, 5000);

describe('moving a clip', () => {
  it('takes its marks, its fades and what is placed inside it along', () => {
    const at = placed({ inner: [{ at: 1500, label: 'x' }], fadePeak: { at: 1200, weight: 0.5 } });
    expect(edit(at, { kind: 'move', start: 1400 })).toMatchObject({
      marks: { start: 1400, in: 1700, coast: 3400, out: 3400, end: 3500 },
      inner: [{ at: 1900, label: 'x' }],
      fadePeak: { at: 1600, weight: 0.5 },
    });
    expect(drawn(edit(placed(), { kind: 'move', start: 2000 }))).toBe(
      '2000,10 2300,0 4000,0 4100,10',
    );
  });
  it('leaves a group’s cut where it is, and moves one that follows the clip', () => {
    const cut = { at: 2500, fade: 0 };
    const to = (c: Clip['cut']) => edit(placed({ cut: c }), { kind: 'move', start: 1600 }).cut?.at;
    expect(to(cut)).toBe(2500);
    expect(to({ ...cut, moves: { until: Infinity } })).toBe(3100);
    expect(to({ ...cut, moves: { until: 3000 } })).toBe(3000);
    expect(to({ at: 3100, fade: 0, moves: { until: Infinity, grows: true } })).toBe(3700);
  });
});

describe('changing a clip’s passes', () => {
  it('moves the end and the marks that followed the last pass', () => {
    const short = edit(placed(), { kind: 'passes', passes: 1 });
    expect(shownEnd(short)).toBe(2100);
    expect(short.marks).toEqual({ start: 1000, in: 1300, coast: 2000, out: 2000, end: 2100 });
    expect(shownEnd(edit(placed(), { kind: 'passes', passes: 3 }))).toBe(4100);
  });
  it('moves an out that staggered subjects play on past', () => {
    const short = edit(placed({ passes: 2.1 }), { kind: 'passes', passes: 1.1 });
    expect(shownEnd(short)).toBe(2200);
    expect(short.marks?.out).toBeCloseTo(2000);
  });
  it('keeps an out something else places', () => {
    const marks = { start: 1000, in: 1300, out: 1900, end: 2000 };
    const cut = { at: 2000, fade: 100 };
    expect(edit(placed({ marks, cut }), { kind: 'passes', passes: 3 }).marks).toEqual(marks);
    const late = { ...marks, out: 3500, end: 3600 };
    expect(edit(placed({ marks: late }), { kind: 'passes', passes: 1 }).marks).toEqual(late);
  });
  it('drops a peak its new out leaves behind, and holds the fade in to that out', () => {
    const at = placed({ fadeIn: 2000, fadePeak: { at: 3000, weight: 0.8 } });
    const short = edit(at, { kind: 'passes', passes: 1 });
    expect(short.fadePeak).toBeUndefined();
    expect(short.fadeIn).toBe(1000);
  });
  it('keeps the hits of the passes left, counting those before the bar', () => {
    const at = placed({ passes: 2.75, ticks: [500], tickStart: -250, tickPasses: 3 });
    expect(tickTimes(at, 5000)).toEqual([1250, 2250, 3250]);
    expect(tickTimes(edit(at, { kind: 'passes', passes: 1.75 }), 5000)).toEqual([1250, 2250]);
  });
});

describe('changing a clip’s fades', () => {
  it('redraws a fade in the out had cut short, down to none', () => {
    const at = placed({ fadeIn: 2000, fadePeak: { at: 3000, weight: 0.5 } });
    expect(drawn(edit(at, { kind: 'fadeIn', ms: 1000 }))).toBe('1000,10 2000,0 3000,0 3100,10');
    expect(drawn(edit(at, { kind: 'fadeIn', ms: 0 }))).toBe('1000,10 1000,0 3000,0 3100,10');
  });
  it('moves the marks at their far ends', () => {
    expect(edit(placed(), { kind: 'fadeIn', ms: 500 }).marks?.in).toBe(1500);
    expect(edit(placed(), { kind: 'fadeOut', ms: 500 }).marks?.end).toBe(3500);
  });
});

describe('choosing a clip’s hatch', () => {
  const choose = (c: Partial<Clip>, hatch: 'before' | 'after' | 'both' | null) => {
    const next = edit(placed(c), { kind: 'hatch', hatch });
    return [hatchOf(next), next.freezeBefore, next.freezeAfter, next.inheritedHatch ?? false];
  };
  it('reads back as chosen where the clip names its hatch', () => {
    const before: Partial<Clip> = { hatch: 'before', freezeBefore: true };
    expect(choose(before, 'after')).toEqual(['after', false, true, false]);
    expect(choose(before, null)).toEqual([null, false, false, false]);
  });
  it('keeps the edges of a backward clip swapped', () => {
    let c = placed({ backward: true });
    const shown = (['before', 'both', 'after', null, 'before'] as const).map((hatch) => {
      c = edit(c, { kind: 'hatch', hatch });
      return [hatchOf(c), c.freezeBefore, c.freezeAfter];
    });
    expect(shown).toEqual([
      ['before', false, true],
      ['both', true, true],
      ['after', true, false],
      [null, false, false],
      ['before', false, true],
    ]);
  });
  it('clears to its group’s', () => {
    const own: Partial<Clip> = { freezeBefore: true, groupHatch: 'after' };
    expect(choose(own, null)).toEqual(['after', false, true, true]);
    const inherited: Partial<Clip> = { ...own, inheritedHatch: true };
    expect(choose(inherited, 'both')).toEqual(['both', true, true, false]);
  });
});
