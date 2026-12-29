import type { Clip, Header } from '@pg/widgets/ScoreLanes';
import {
  barOf,
  blockEnd,
  clearTicks,
  clipEnd,
  clipPolygon,
  factorText,
  groupBrackets,
  headerExtent,
  laneCount,
  markLabels,
  passLines,
  rulerMarkLabels,
  rulerTicks,
  scaleOf,
  shownEnd,
  slopePolygon,
  TICK_ROOM,
} from '@pg/widgets/ScoreLanes/geometry';
import { describe, expect, it } from 'vitest';

const clip = (c: Partial<Clip>): Clip => ({
  id: 'a',
  lane: 0,
  label: 'a',
  hue: 200,
  start: 0,
  pass: 500,
  passes: 2,
  fadeIn: 0,
  fadeOut: 0,
  spread: 0,
  freezeBefore: false,
  freezeAfter: false,
  ...c,
});

const header = (h: Partial<Header>): Header => ({
  id: 'h',
  lane: 0,
  depth: 0,
  label: 'h',
  hue: 40,
  start: 0,
  end: 1000,
  ...h,
});

describe('geometry', () => {
  it('maps time to x past the label column and back', () => {
    const s = scaleOf(2000, 1140, 140);
    expect(s.x(0)).toBe(140);
    expect(s.x(2000)).toBe(1140);
    expect(s.t(640)).toBe(1000);
  });
  it('stays finite over an empty duration', () => {
    const s = scaleOf(0, 1000, 0);
    expect(Number.isFinite(s.x(0))).toBe(true);
    expect(Number.isFinite(s.t(500))).toBe(true);
  });
  it('ends a clip after its passes, or never', () => {
    expect(clipEnd(clip({ start: 100 }))).toBe(1100);
    expect(clipEnd(clip({ passes: Number.POSITIVE_INFINITY }))).toBe(Number.POSITIVE_INFINITY);
  });
  it('slopes the fades', () => {
    const s = scaleOf(1000, 1000, 0);
    expect(clipPolygon(clip({ fadeIn: 100, fadeOut: 200 }), s, 10, 20, 1000)).toBe(
      '0,30 100,10 1000,10 1000,30',
    );
  });
  it('fades a finite clip out after its last pass, from its out', () => {
    const s = scaleOf(2000, 2000, 0);
    const faded = clip({ fadeOut: 200 });
    expect(clipEnd(faded)).toBe(1200);
    expect(clipPolygon(faded, s, 10, 20, 2000)).toBe('0,30 0,10 1000,10 1200,30');
    expect(passLines(faded, 2000)).toEqual([500]);
    expect(clipEnd(clip({ fadeOut: 200, marks: { out: 1100 } }))).toBe(1300);
  });
  it('draws an open clip to the view end', () => {
    const s = scaleOf(1000, 1000, 0);
    expect(clipPolygon(clip({ passes: Number.POSITIVE_INFINITY }), s, 0, 10, 1000)).toBe(
      '0,10 0,0 1000,0 1000,10',
    );
  });
  it('puts dividers between passes, none for an aperiodic clip', () => {
    expect(passLines(clip({ passes: 3 }), 5000)).toEqual([500, 1000]);
    expect(passLines(clip({ pass: 0, passes: 1 }), 5000)).toEqual([]);
  });
  it('puts no divider before the score begins, nor counts one', () => {
    const early = clip({ start: -2000, pass: 1000, passes: 5 });
    expect(passLines(early, 5000)).toEqual([1000, 2000]);
    expect(passLines({ ...early, start: -2500 }, 5000)).toEqual([500, 1500]);
    const long = clip({ start: -100_000, pass: 100, passes: Number.POSITIVE_INFINITY });
    expect(passLines(long, 300)).toEqual([100, 200]);
  });
  it('draws a clip with a lead from where its first pass begins', () => {
    const led = clip({ start: 100, lead: 200, passes: 2 });
    expect(clipEnd(led)).toBe(1300);
    expect(passLines(led, 5000)).toEqual([800]);
    const s = scaleOf(2000, 2000, 0);
    expect(clipPolygon(led, s, 0, 10, 2000)).toBe('300,10 300,0 1300,0 1300,10');
  });
  it('brackets groups of two or more, hued by their first clip', () => {
    const clips = [
      clip({ id: 'a', lane: 0, group: 'g', hue: 10 }),
      clip({ id: 'b', lane: 1 }),
      clip({ id: 'c', lane: 3, group: 'g', hue: 99 }),
      clip({ id: 'd', lane: 2, group: 'solo' }),
    ];
    expect(groupBrackets(clips)).toEqual([{ group: 'g', hue: 10, from: 0, to: 3, depth: 0 }]);
  });
  it('shares a column between brackets whose lanes do not overlap', () => {
    const lanes: [number, string][] = [
      [0, 'x'],
      [2, 'x'],
      [1, 'y'],
      [3, 'y'],
      [4, 'z'],
      [5, 'z'],
    ];
    const clips = lanes.map(([lane, group]) => clip({ id: `${lane}`, lane, group }));
    expect(groupBrackets(clips).map((b) => [b.group, b.depth])).toEqual([
      ['x', 0],
      ['y', 1],
      ['z', 0],
    ]);
  });
  it('counts lanes over clips and headers', () => {
    expect(laneCount([], [])).toBe(1);
    expect(laneCount([clip({ lane: 1 })], [header({ lane: 3 })])).toBe(4);
  });
  it('ends a header’s block at the next row no deeper than it', () => {
    const outer = header({ id: 'o', lane: 0, depth: 0 });
    const inner = header({ id: 'i', lane: 1, depth: 1 });
    const clips = [
      clip({ id: 'a', lane: 2, depth: 2 }),
      clip({ id: 'b', lane: 3, depth: 1 }),
      clip({ id: 'c', lane: 4 }),
    ];
    expect(blockEnd(outer, clips, [outer, inner])).toBe(3);
    expect(blockEnd(inner, clips, [outer, inner])).toBe(2);
    expect(blockEnd(header({ lane: 5 }), clips, [])).toBe(5);
  });
  it('shows a factor other than 1 to two places at most', () => {
    expect(factorText(1)).toBe('');
    expect(factorText(undefined)).toBe('');
    expect(factorText(1.3)).toBe('×1.3');
    expect(factorText(2)).toBe('×2');
    expect(factorText(1 / 3)).toBe('×0.33');
  });
});

describe('a clip cut short by its group', () => {
  const s = scaleOf(1000, 1000, 0);
  const open = clip({ passes: Number.POSITIVE_INFINITY, fadeOut: 100 });
  it('ends at the cut when it would run past it', () => {
    expect(shownEnd(clip({ cut: { at: 800, fade: 0 } }))).toBe(800);
    expect(shownEnd(clip({ cut: { at: 1500, fade: 0 } }))).toBe(1000);
    expect(shownEnd(open)).toBe(Number.POSITIVE_INFINITY);
  });
  it('slopes out over the group’s fade, ending at the cut', () => {
    expect(clipPolygon({ ...open, cut: { at: 800, fade: 200 } }, s, 0, 10, 1000)).toBe(
      '0,10 0,0 600,0 800,10',
    );
  });
  /** The height drawn at `t`, of 1, on the straight line between the points either side. */
  const heightAt = (c: Clip, t: number) => {
    const all = clipPolygon(c, scaleOf(4000, 4000, 0), 0, 1000, 4000)
      .split(' ')
      .map((p) => p.split(',').map(Number) as [number, number])
      .slice(1);
    const j = all.findIndex(([x]) => x >= t);
    const [x1, y1] = all[j] ?? [Number.NaN, Number.NaN];
    const [x0, y0] = all[j - 1] ?? [x1, y1];
    return 1 - (x1 === x0 ? y1 : y0 + ((y1 - y0) * (t - x0)) / (x1 - x0)) / 1000;
  };
  it('keeps its own fade out at its true length, and multiplies it by its group’s', () => {
    const own = clip({ passes: 1, fadeOut: 400 });
    const hard = { ...own, cut: { at: 800, fade: 0 } };
    expect(clipPolygon(hard, s, 0, 10, 1000)).toBe('0,10 0,0 500,0 800,7.5 800,10');
    const soft = { ...own, cut: { at: 800, fade: 100 } };
    expect(heightAt(soft, 700)).toBeCloseTo(0.5);
    expect(heightAt(soft, 750)).toBeCloseTo(0.375 * 0.5);
    expect(heightAt(soft, 800)).toBeCloseTo(0);
  });
  it('falls with a group’s fade that it ends partway through', () => {
    const early = clip({ passes: 1, cut: { at: 800, fade: 400 } });
    expect(clipPolygon(early, s, 0, 10, 1000)).toBe('0,10 0,0 400,0 500,2.5 500,10');
  });
  it('enters partway down a group’s fade already begun', () => {
    const late = clip({ start: 2600, passes: 2, cut: { at: 2800, fade: 400 } });
    expect(heightAt(late, 2600)).toBeCloseTo(0.5);
    expect(heightAt(late, 2700)).toBeCloseTo(0.25);
  });
  it('rises to its cut on the slope that a later turn sets', () => {
    const c = clip({
      passes: Number.POSITIVE_INFINITY,
      fadeIn: 400,
      fadeOut: 400,
      fadePeak: { at: 400, weight: 0.4 },
      ends: { at: 800, fade: 400 },
    });
    expect(heightAt({ ...c, cut: { at: 300, fade: 0 } }, 300)).toBeCloseTo(0.3);
    expect(heightAt({ ...c, cut: { at: 600, fade: 0 } }, 600)).toBeCloseTo(0.2);
    expect(heightAt({ ...c, cut: { at: 800, fade: 400 } }, 600)).toBeCloseTo(0.2);
  });
});

describe('slopePolygon', () => {
  const s = scaleOf(1000, 1000, 0);
  it('slopes both ends of an extent', () => {
    expect(slopePolygon({ start: 100, end: 900, fadeIn: 200, fadeOut: 100 }, s, 0, 8, 1000)).toBe(
      '100,8 300,0 800,0 900,8',
    );
  });
  it('runs an endless extent flat to the view end', () => {
    const e = { start: 0, end: Number.POSITIVE_INFINITY, fadeIn: 0, fadeOut: 300 };
    expect(slopePolygon(e, s, 0, 8, 600)).toBe('0,8 0,0 600,0 600,8');
  });
  it('keeps a fade-out that ends past the view end where it is, off the view', () => {
    const e = { start: 100, end: 1200, fadeIn: 0, fadeOut: 100 };
    expect(slopePolygon(e, s, 0, 8, 1000)).toBe('100,8 100,0 1000,0 1000,8');
  });
  it('cuts a fade-out that straddles the view end at the height it has reached', () => {
    const e = { start: 100, end: 1100, fadeIn: 0, fadeOut: 400 };
    expect(slopePolygon(e, s, 0, 8, 1000)).toBe('100,8 100,0 700,0 1000,6 1000,8');
  });
});

it('fades a header from its cue when it first shows partway up the fade', () => {
  const s = scaleOf(2000, 1000, 0);
  const late = header({ start: 1000, entry: 1200, end: 2000, fadeIn: 400 });
  expect(slopePolygon(headerExtent(late, s), s, 0, 8, 2000)).toBe(
    '600,8 600,4 700,0 1000,0 1000,8',
  );
});

describe('barOf', () => {
  const s = scaleOf(4000, 1000, 0);
  it('is where a header is drawn: from its entry, at least as wide as its least bar', () => {
    const at = (h: Partial<Header>) => barOf(header(h), s, 4000);
    expect(at({ start: 1000, entry: 1500, end: 2000 })).toEqual({ start: 1500, end: 2000 });
    expect(at({ start: 1000, entry: 500, end: 2000 })).toEqual({ start: 500, end: 2000 });
    expect(at({ start: 1000, end: 1000 })).toEqual({ start: 1000, end: 1016 });
    expect(at({ start: 5000, end: 6000 })).toBeUndefined();
  });
  it('is a clip’s body, cut to the view', () => {
    const at = (c: Partial<Clip>) => barOf(clip(c), s, 4000);
    expect(at({ start: 100, lead: 200, fadeOut: 50 })).toEqual({ start: 300, end: 1350 });
    expect(at({ start: -200, passes: Number.POSITIVE_INFINITY })).toEqual({ start: 0, end: 4000 });
    expect(at({ empty: true })).toBeUndefined();
  });
  it('is nothing while a row waits for its placement', () => {
    expect(barOf(clip({ pending: true }), s, 4000)).toBeUndefined();
    expect(barOf(header({ pending: true }), s, 4000)).toBeUndefined();
  });
});

describe('blockEnd', () => {
  it('runs past a blank lane to the deeper rows below it', () => {
    const top = header({ lane: 0 });
    const clips = [clip({ id: 'm', lane: 2, depth: 1 }), clip({ id: 'n', lane: 3, depth: 0 })];
    expect(blockEnd(top, clips, [top])).toBe(2);
  });
});

describe('groupBrackets', () => {
  it('shares a column between spans that do not overlap, whatever order they come in', () => {
    const clips = [
      clip({ id: 'a', lane: 4, group: 'g' }),
      clip({ id: 'b', lane: 5, group: 'g' }),
      clip({ id: 'c', lane: 0, group: 'h' }),
      clip({ id: 'd', lane: 1, group: 'h' }),
      clip({ id: 'e', lane: 1, group: 'k' }),
      clip({ id: 'f', lane: 4, group: 'k' }),
    ];
    expect(groupBrackets(clips).map((b) => [b.group, b.depth])).toEqual([
      ['g', 0],
      ['h', 0],
      ['k', 1],
    ]);
  });
});

describe('a bar the view cuts or its fades overlap', () => {
  const s = scaleOf(1000, 1000, 0);
  it('cuts a bar starting before 0 at 0, partway up its fade in', () => {
    const e = { start: -200, end: 800, fadeIn: 400, fadeOut: 0 };
    expect(slopePolygon(e, s, 0, 8, 1000)).toBe('0,8 0,4 200,0 800,0 800,8');
  });
  it('closes at the view end partway up a fade in', () => {
    const e = { start: 900, end: 2000, fadeIn: 200, fadeOut: 0 };
    expect(slopePolygon(e, s, 0, 8, 1000)).toBe('900,8 1000,4 1000,8');
  });
  it('peaks where overlapping fades meet', () => {
    const e = { start: 0, end: 1000, fadeIn: 800, fadeOut: 800 };
    expect(slopePolygon(e, s, 0, 8, 1000)).toBe('0,8 500,3 1000,8');
  });
  it('draws nothing for a clip its group cuts before it starts', () => {
    expect(clipPolygon(clip({ start: 3000, cut: { at: 2000, fade: 0 } }), s, 0, 8, 5000)).toBe('');
  });
});

describe('clearTicks', () => {
  it("drops a second whose label would overprint a mark's", () => {
    const s = scaleOf(6000, 1000, 140);
    const ticks = rulerTicks(6000, 860);
    const clear = clearTicks(ticks, rulerMarkLabels([{ at: 1100, label: 'start' }], s, 6000), s);
    expect(clear).not.toContain(1000);
    expect(clear).toEqual(ticks.filter((t) => t !== 1000));
  });
});

it('drops a second under a mark’s label as wide as it is measured to be', () => {
  const s = scaleOf(6000, 1000, 140);
  const marks = [{ at: 1330, label: '開始時刻' }];
  const clear = (widthOf?: (text: string) => number) =>
    clearTicks(rulerTicks(6000, 860), rulerMarkLabels(marks, s, 6000, widthOf), s, widthOf);
  expect(clear()).toContain(1000);
  expect(clear((text) => text.length * (text === '開始時刻' ? 11 : 6))).not.toContain(1000);
});

describe('rulerTicks', () => {
  it('labels every second where they fit', () => {
    expect(rulerTicks(3000, 860)).toEqual([0, 1000, 2000, 3000]);
  });
  it('spaces the labels on a long score so they never overprint', () => {
    const ticks = rulerTicks(60000, 860);
    expect(ticks.slice(0, 3)).toEqual([0, 5000, 10000]);
    expect(((ticks[1] as number) / 60000) * 860).toBeGreaterThanOrEqual(TICK_ROOM);
  });
});

it('keeps an endpoint label from overlapping the preceding tick on a narrow axis', () => {
  const s = scaleOf(3_600_000, 1000, 900);
  expect(clearTicks(rulerTicks(3_600_000, 100), [], s)).toEqual([0, 3_600_000]);
});

describe('mark labels', () => {
  const s = scaleOf(4000, 1000, 140);
  const on = (...marks: [string, number][]) =>
    rulerMarkLabels(
      marks.map(([label, at]) => ({ label, at })),
      s,
      4000,
    );
  it('labels each mark before it, where that has room', () => {
    expect(on(['b', 3000], ['a', 1000])).toMatchObject([
      { text: 'a', x: s.x(1000) - 3, anchor: 'end' },
      { text: 'b', x: s.x(3000) - 3, anchor: 'end' },
    ]);
  });
  it('joins names that would overlap, in time order, clear of their lines', () => {
    expect(on(['mark 1', 500], ['mark 2', 500])).toMatchObject([{ text: 'mark 1 · mark 2' }]);
    const near = on(['later', 1050], ['far', 3000], ['sooner', 1000]);
    expect(near.map((l) => l.text)).toEqual(['sooner · later', 'far']);
    expect(near[0]?.to).toBe(s.x(1000) - 3);
  });
  it('keeps every label inside its room, whichever edge its mark is at', () => {
    const [opening] = on(['Opening cue for background voices', 0]);
    expect(opening).toMatchObject({ x: s.x(0) + 3, anchor: 'start' });
    const room = { from: 140, to: 1000 };
    const [last] = markLabels([{ at: 4000, label: 'last' }], s, 'after', 2, room);
    expect(last).toMatchObject({ x: 998, anchor: 'end' });
    const many = Array.from({ length: 40 }, (_, i) => ({ at: 2000, label: `mark ${i}` }));
    for (const l of [...on(['x'.repeat(200), 2000]), ...markLabels(many, s, 'after', 2, room)]) {
      expect(l.from).toBeGreaterThanOrEqual(0);
      expect(l.to).toBeLessThanOrEqual(1000);
    }
  });
});

it('clips measured announcements at grapheme boundaries', () => {
  const s = scaleOf(100, 1000, 0);
  const width = (text: string) =>
    Array.from(text).reduce((sum, char) => sum + (char === 'W' ? 8 : char === '😀' ? 6 : 1), 0);
  const room = { from: 0, to: 20 };
  const a = { at: 1, label: 'WW😀iiiiiiii' };
  const b = { at: 1, label: 'iiiiiiiiiiiiiiiiiii' };
  for (const marks of [[a], [a, b]])
    expect(markLabels(marks, s, 'before', 0, room, width)).toEqual([
      { text: 'WW…', from: 0, to: 17, x: 0, anchor: 'start' },
    ]);
  const joined = markLabels(
    [
      { at: 0, label: 'WW' },
      { ...b, at: 0 },
    ],
    s,
    'before',
    0,
    room,
    width,
  );
  expect(joined[0]).toMatchObject({ text: 'WW · …', from: 0, to: 20 });
});

it('merges intersecting labels without taking a flipped neighbor or repeating a mark', () => {
  const s = scaleOf(1000, 1000, 140);
  const marks = [
    { at: s.t(140), label: 'beat' },
    { at: s.t(145), label: 'W'.repeat(25) },
    { at: s.t(150), label: 'count' },
  ];
  expect(
    rulerMarkLabels([...marks, marks[0] as (typeof marks)[number]], s, 1000).map((l) => l.text),
  ).toEqual(['W'.repeat(25), 'beat · count']);
});

it('leaves room between interior ticks whose labels exceed their step', () => {
  const duration = 20_000_000;
  const span = 402.25;
  const s = scaleOf(duration, 1000, 1000 - span);
  const ticks = clearTicks(rulerTicks(duration, span), [], s);
  expect(ticks).toContain(10_800_000);
  expect(ticks).not.toContain(12_600_000);
});

it('pads only valid header bars and keeps a short fade anchored to its actual end', () => {
  const s = scaleOf(12_000, 1000, 0);
  expect(barOf(header({ start: -1000, end: -100 }), s, 12000)).toBeUndefined();
  expect(barOf(header({ start: 900, end: 600 }), s, 12000)).toBeUndefined();
  expect(barOf(header({ start: 0, end: 0 }), s, 12000)).toEqual({ start: 0, end: 48 });
  expect(barOf(header({ start: 0, end: Infinity }), s, 12000)).toEqual({ start: 0, end: 12000 });
  const short = headerExtent(header({ start: 0, end: 30, fadeOut: 30 }), s);
  expect(slopePolygon(short, s, 0, 8, 12000)).toBe('0,8 0,0 2.5,7 4,7 4,8');
});

it('deduplicates announcements before any label flips to its other side', () => {
  const s = scaleOf(1000, 1000, 140);
  const beat = { at: 0, label: 'beat' };
  const long = { at: 0, label: 'W'.repeat(25) };
  expect(rulerMarkLabels([beat, long, beat], s, 1000).map((l) => l.text)).toEqual([
    'beat',
    long.label,
  ]);
});

it('merges a new intersection created by repositioning a joined label', () => {
  const s = scaleOf(1000, 1000, 0);
  const marks = [
    { at: 40, label: 'a' },
    { at: 60, label: 'b' },
    { at: 65, label: 'c' },
  ];
  const width = (text: string) => (text === ' · ' ? 3 : 10);
  expect(markLabels(marks, s, 'before', 0, { from: 0, to: 1000 }, width)).toMatchObject([
    { text: 'a · b · c', from: 4, to: 40 },
  ]);
});
