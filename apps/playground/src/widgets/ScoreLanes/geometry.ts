import type { Clip, Header, ScoreMark } from './index';

/** The score's width in its own units; the svg scales to fit. */
export const WIDTH = 1000;
/** The ruler's height above the lanes. */
export const RULER = 24;
/** How far a label indents per depth. */
export const INDENT = 12;

/** Most passes a clip shows dividers for, and most its end handle snaps to. */
export const MAX_PASSES = 200;

/** Least room, in score units, the label column leaves the time axis. */
const MIN_SPAN = 100;

/** The label column's width: `labelWidth`, default 140, leaving the time axis at least `MIN_SPAN`. */
export const labelWidthOf = (labelWidth: number | undefined): number =>
  Math.min(WIDTH - MIN_SPAN, Math.max(0, labelWidth ?? 140));

export interface Scale {
  x(t: number): number;
  t(x: number): number;
}

export function scaleOf(duration: number, width: number, labelWidth: number): Scale {
  const span = Math.max(1, width - labelWidth);
  const d = duration > 0 ? duration : 1;
  return {
    x: (t) => labelWidth + (t / d) * span,
    t: (x) => ((x - labelWidth) / span) * d,
  };
}

/** The score time under `x`, held to the score. */
export const timeAt = (s: Scale, x: number, duration: number): number =>
  clampScoreTime(s.t(x), duration);

export const clampScoreTime = (time: number, duration: number): number =>
  Math.min(duration, Math.max(0, Number.isNaN(time) ? 0 : time));

/** Least room, in score units, between two of the ruler's labels. */
export const TICK_ROOM = 36;
const TICK_STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800, 3600];

/** The ruler's labeled times, ms: whole seconds, as many as fit `span` units without overprinting. */
export function rulerTicks(duration: number, span: number): number[] {
  const perSecond = (Math.max(1, span) / Math.max(1, duration)) * 1000;
  const step =
    (TICK_STEPS.find((n) => n * perSecond >= TICK_ROOM) ??
      Math.ceil(TICK_ROOM / perSecond / 3600) * 3600) * 1000;
  return Array.from({ length: Math.floor(Math.max(0, duration) / step) + 1 }, (_, i) => i * step);
}

/** Score units a label's character takes, estimated, as the mixer desk estimates its own. */
const CHAR_W = 6.2;

/** The width of a label nothing has measured. */
export const estimatedWidth = (text: string): number => text.length * CHAR_W;

export function rulerLabel(t: number, s: Scale, widthOf = estimatedWidth) {
  const x = s.x(t);
  const w = widthOf(tickText(t));
  if (x + 3 + w > WIDTH) return { x: x - 3, anchor: 'end' as const, from: x - 3 - w, to: x - 3 };
  return { x: x + 3, anchor: 'start' as const, from: x + 3, to: x + 3 + w };
}

/** The marks drawn on a score `duration` ms long: those inside it. */
export const marksIn = (marks: readonly ScoreMark[], duration: number): ScoreMark[] =>
  marks.filter((m) => m.at >= 0 && m.at <= duration);

/** One mark's name, or several joined in time order, and the score units it covers. */
export interface MarkLabel {
  text: string;
  x: number;
  anchor: 'start' | 'end';
  from: number;
  to: number;
}

/** What stands between two names in one label. */
export const JOIN = ' · ';
export const ELLIPSIS = '…';
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export function labelPrefixes(text: string): string[] {
  return Array.from(segmenter.segment(text), ({ index, segment }) =>
    text.slice(0, index + segment.length),
  );
}

export const markKey = (m: ScoreMark): string => JSON.stringify([m.label, m.at]);

/**
 * Labels for `marks` in one row, inside `room`: each `gap` from its mark on `side`, or on the other
 * where that side has no room for it. Those that would overlap become one.
 */
export function markLabels(
  marks: readonly ScoreMark[],
  s: Scale,
  side: 'before' | 'after',
  gap: number,
  room: { from: number; to: number },
  widthOf = estimatedWidth,
): MarkLabel[] {
  const place = (of: readonly ScoreMark[]): MarkLabel => {
    const names = of.map((m) => m.label);
    let text = names.join(JOIN);
    let w = names.reduce((sum, name) => sum + widthOf(name), (of.length - 1) * widthOf(JOIN));
    const most = room.to - room.from;
    if (w > most) {
      const ellipsis = widthOf(ELLIPSIS);
      text = ellipsis <= most ? ELLIPSIS : '';
      w = text ? ellipsis : 0;
      let prefix = '';
      let used = 0;
      for (const [i, name] of names.entries()) {
        if (i > 0) {
          prefix += JOIN;
          used += widthOf(JOIN);
          if (used + ellipsis <= most) {
            text = prefix + ELLIPSIS;
            w = used + ellipsis;
          }
        }
        for (const part of labelPrefixes(name)) {
          const width = used + widthOf(part) + ellipsis;
          if (width <= most) {
            text = prefix + part + ELLIPSIS;
            w = width;
          }
        }
        prefix += name;
        used += widthOf(name);
      }
    }
    const start = s.x((of.at(-1) as ScoreMark).at) + gap;
    const end = s.x((of[0] as ScoreMark).at) - gap;
    const before = { text, x: end, anchor: 'end' as const, from: end - w, to: end };
    const after = { text, x: start, anchor: 'start' as const, from: start, to: start + w };
    const sides = side === 'before' ? [before, after] : [after, before];
    const fits = sides.find((l) => l.from >= room.from && l.to <= room.to);
    if (fits) return fits;
    const from = Math.max(
      room.from,
      Math.min(side === 'before' ? before.from : start, room.to - w),
    );
    return { text, x: from, anchor: 'start', from, to: from + w };
  };
  const out: { of: ScoreMark[]; label: MarkLabel }[] = [];
  const unique = new Map(marks.map((m) => [markKey(m), m]));
  const ordered = [...unique.values()].sort((a, b) => a.at - b.at);
  const order = new Map(ordered.map((m, index) => [m, index]));
  for (const m of ordered) {
    const of = [m];
    let label = place(of);
    for (;;) {
      let merged = false;
      for (let i = out.length - 1; i >= 0; i--) {
        const cluster = out[i];
        if (cluster && label.from < cluster.label.to && cluster.label.from < label.to) {
          of.push(...cluster.of);
          out.splice(i, 1);
          merged = true;
        }
      }
      if (!merged) break;
      of.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
      label = place(of);
    }
    out.push({ of, label });
  }
  return out.map((o) => o.label);
}

/** The labels of the marks a score `duration` ms long announces, on its ruler. */
export const rulerMarkLabels = (
  marks: readonly ScoreMark[],
  s: Scale,
  duration: number,
  widthOf = estimatedWidth,
): MarkLabel[] =>
  markLabels(marksIn(marks, duration), s, 'before', 3, { from: 0, to: WIDTH }, widthOf);

/** The ruler's labels yield to the labels of its marks and make room for a right-aligned endpoint. */
export function clearTicks(
  ticks: readonly number[],
  marks: readonly Pick<MarkLabel, 'from' | 'to'>[],
  s: Scale,
  widthOf = estimatedWidth,
): number[] {
  const labels = ticks
    .map((time) => ({ time, ...rulerLabel(time, s, widthOf) }))
    .filter(({ from, to }) => marks.every((m) => to <= m.from || from >= m.to));
  const last = labels.at(-1);
  let right = -Infinity;
  return labels
    .filter((label) => {
      if (last?.anchor === 'end' && label !== last && label.to > last.from) return false;
      if (label.from < right) return false;
      right = label.to;
      return true;
    })
    .map(({ time }) => time);
}

/** A ruler tick's label. */
export const tickText = (t: number): string => `${t / 1000}s`;

/** Where the clip's first pass begins: its start, after any lead. */
export const bodyStart = (c: Clip): number => c.start + (c.lead ?? 0);

/** Where the first subject starts fading in. */
export const fadeStart = (c: Clip): number =>
  c.fadeFrom ?? c.entry ?? Math.min(c.start, c.marks?.start ?? c.start);

/** Where the clip's last pass ends. */
export function passEnd(c: Clip): number {
  if (!Number.isFinite(c.passes)) return Number.POSITIVE_INFINITY;
  return bodyStart(c) + (c.pass > 0 ? c.pass * c.passes : 0);
}

/** Where the clip's fade out begins: once its last pass ends, or at its out where blits puts it later. */
export const outOf = (c: Clip): number =>
  Math.max(passEnd(c), c.marks?.out ?? Number.NEGATIVE_INFINITY);

/** Where the clip ends: its fade out over, after its out. */
export const clipEnd = (c: Clip): number => (c.empty ? c.start : outOf(c) + c.fadeOut);

/** Where the clip's group cuts it, when that comes before its own end. */
export const cutOf = (c: Clip): Clip['cut'] => (c.cut && c.cut.at < clipEnd(c) ? c.cut : undefined);

/** Where the clip is drawn to: its own end, or its group's cut. */
export const shownEnd = (c: Clip): number => cutOf(c)?.at ?? clipEnd(c);

export interface Extent {
  start: number;
  end: number; // Infinity = open-ended
  fadeIn: number;
  fadeOut: number;
  fadePeak?: Header['fadePeak'];
  /** Where the fade began, when the bar first shows later. */
  fadeFrom?: number;
  /** Where the fade out is over, when the bar stops elsewhere. */
  fadeTo?: number;
  padded?: boolean;
  /** A fade out of the group around it, over at `at`, which multiplies the height of its own. */
  under?: Clip['ownerFades'];
}

/** A header's bar, with a small minimum width so an instantaneous group is visible. */
export function headerExtent(h: Header, scale: Scale): Extent | undefined {
  const entry = h.entry ?? h.start;
  const start = Math.max(0, entry);
  if (h.end < start) return undefined;
  return {
    start,
    end: Math.max(h.end, scale.t(scale.x(start) + 4)),
    fadeIn: h.fadeIn ?? 0,
    fadeOut: h.fadeOut ?? 0,
    fadePeak: h.fadePeak,
    fadeFrom: h.fadeFrom ?? Math.min(h.start, entry),
    fadeTo: h.fadeEnd ?? h.end,
    under: h.ownerFades,
    padded: true,
  };
}

/** Where the bar of clip or header `row` is drawn, score ms cut to the view; undefined where it has
 *  none in view, or waits for its placement. */
export function barOf(
  row: Clip | Header,
  scale: Scale,
  duration: number,
): { start: number; end: number } | undefined {
  if (row.pending) return undefined;
  let bar: { start: number; end: number } | undefined;
  if ('pass' in row) {
    if (row.empty) return undefined;
    bar = { start: bodyStart(row), end: shownEnd(row) };
  } else bar = headerExtent(row, scale);
  if (!bar) return undefined;
  const start = Math.max(0, bar.start);
  const end = Math.min(bar.end, duration);
  return end >= start && start < duration ? { start, end } : undefined;
}

/** Pieces a stretch is drawn in where a bar's own slope and its group's multiply into a curve. */
const CURVE_STEPS = 8;

/** A bar over `e` with its fades as slopes, drawn from 0 to `viewEnd`: a side past either is cut
 *  there at the height the bar has reached, so an open end runs flat to it. Where the fades
 *  overlap, the bar rises only as high as the two meet. Empty when no part of `e` is in view, as
 *  where it starts just as the view ends. */
export function slopePolygon(
  e: Extent | undefined,
  s: Scale,
  top: number,
  h: number,
  viewEnd: number,
): string {
  if (!e) return '';
  const lo = Math.max(0, e.start);
  const hi = Math.min(e.end, viewEnd);
  if (!(hi >= lo) || lo >= viewEnd) return '';
  const from = e.fadeFrom ?? e.start;
  const to = e.fadeTo ?? e.end;
  const fadeIn = Math.max(0, e.fadeIn);
  const fadeOut = Math.max(0, e.fadeOut);
  const peak = e.fadePeak;
  const own = (t: number) => {
    if (peak !== undefined) {
      if (t === peak.at) return peak.weight;
      return t < peak.at
        ? (peak.weight * (t - from)) / (peak.at - from)
        : peak.weight * Math.max(0, 1 - (t - peak.at) / fadeOut);
    }
    return Math.max(
      0,
      Math.min(1, fadeIn > 0 ? (t - from) / fadeIn : 1, fadeOut > 0 ? (to - t) / fadeOut : 1),
    );
  };
  const under = e.under ?? [];
  const envelope = (fall: (typeof under)[number], t: number) =>
    Math.max(0, Math.min(1, (fall.at - t) / fall.fade));
  const level = (t: number) => under.reduce((y, fall) => y * envelope(fall, t), own(t));
  const overlap = from + fadeIn > to - fadeOut;
  const meet = (from * fadeOut + to * fadeIn) / (fadeIn + fadeOut);
  const turns = peak
    ? [lo, peak.at, peak.at + fadeOut, hi]
    : overlap
      ? [lo, meet, hi]
      : [lo, from + fadeIn, to - fadeOut, hi];
  for (const fall of under) turns.push(fall.at - fall.fade, fall.at);
  const padded = e.padded && to < hi;
  if (padded) turns.push(to);
  const times = turns
    .filter((t) => Number.isFinite(t) && t >= lo && t <= hi)
    .sort((a, b) => a - b)
    .flatMap((t, i, all) => {
      const next = all[i + 1];
      if (next === undefined || next === t) return [t];
      let changing = Number(own(t) !== own(next));
      for (const fall of under) {
        if (envelope(fall, t) !== envelope(fall, next)) changing++;
        if (changing > 1) break;
      }
      if (changing < 2) return [t];
      return Array.from({ length: CURVE_STEPS }, (_, k) => t + ((next - t) * k) / CURVE_STEPS);
    });
  const round = (n: number) => Math.round(n * 100) / 100;
  const fmt = (t: number, y: number) => `${round(s.x(t))},${round(y)}`;
  // Keep a one-unit base on a widened header so the fade never erases its hit area.
  const aboveBase = padded ? Math.max(0, h - 1) : h;
  const points = [
    fmt(lo, top + h),
    ...times.map((t) => fmt(t, top + aboveBase * (1 - level(t)))),
    fmt(hi, top + h),
  ];
  return points.filter((x, i) => x !== points[i - 1]).join(' ');
}

/** The clip's own fades where they fall, times those of the group that cuts it, up to the cut. */
export function clipPolygon(c: Clip, s: Scale, top: number, h: number, viewEnd: number): string {
  if (c.empty) return '';
  const { cut, ends } = c;
  // A cut at the clip's own end is its own, but for a longer fade there, which is its group's.
  const under =
    c.ownerFades ??
    (cut && cut.fade > 0 && (!ends || cut.at < ends.at || cut.fade > ends.fade)
      ? [cut]
      : undefined);
  return slopePolygon(
    {
      start: bodyStart(c),
      end: shownEnd(c),
      fadeFrom: fadeStart(c),
      fadeTo: ends?.at ?? clipEnd(c),
      fadeIn: c.fadeIn,
      fadeOut: ends?.fade ?? c.fadeOut,
      fadePeak: c.fadePeak,
      under,
    },
    s,
    top,
    h,
    viewEnd,
  );
}

/** The vertical band occupied by a row's drawn bar. */
const HEADER_BAR_HEIGHT = 8;
export const barTop = (row: Clip | Header, laneTop: number, laneH: number) =>
  'pass' in row ? laneTop + 4 : laneTop + (laneH - HEADER_BAR_HEIGHT) / 2;
export const barHeight = (row: Clip | Header, laneH: number) =>
  'pass' in row ? laneH - 12 : HEADER_BAR_HEIGHT;

export function rowPolygon(
  row: Clip | Header,
  scale: Scale,
  laneTop: number,
  laneH: number,
  duration: number,
) {
  const top = barTop(row, laneTop, laneH);
  const h = barHeight(row, laneH);
  if ('pass' in row) return clipPolygon(row, scale, top, h, duration);
  return slopePolygon(headerExtent(row, scale), scale, top, h, duration);
}

/** Hit the same polygon as SVG, including its edges. */
export function hitsBar(points: string, x: number, y: number): boolean {
  if (!points) return false;
  const vertices = points.split(' ').map((pair) => pair.split(',').map(Number));
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const [ax = 0, ay = 0] = vertices[j] ?? [];
    const [bx = 0, by = 0] = vertices[i] ?? [];
    const cross = (x - ax) * (by - ay) - (y - ay) * (bx - ax);
    if (
      Math.abs(cross) < 1e-8 &&
      x >= Math.min(ax, bx) &&
      x <= Math.max(ax, bx) &&
      y >= Math.min(ay, by) &&
      y <= Math.max(ay, by)
    )
      return true;
    if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) inside = !inside;
  }
  return inside;
}

/** Where one of the clip's passes ends and the next begins, inside the score up to `viewEnd`. */
export function passLines(c: Clip, viewEnd: number): number[] {
  if (c.pass <= 0) return [];
  const end = Math.min(shownEnd(c), passEnd(c), viewEnd);
  const first = bodyStart(c) + c.pass - (c.into ?? 0);
  const before = Math.max(0, Math.floor(-first / c.pass) + 1);
  const out: number[] = [];
  for (let t = first + before * c.pass; t < end - 1e-9 && out.length < MAX_PASSES; t += c.pass)
    out.push(t);
  return out;
}

export interface Bracket {
  group: string;
  hue: number;
  from: number; // first lane
  to: number; // last lane
  depth: number; // column, 0 nearest the lanes; brackets whose lanes don't overlap share one
}

/** One bracket per group of two or more clips, hued by its first clip, in order of first appearance. */
export function groupBrackets(clips: readonly Clip[]): Bracket[] {
  const out = new Map<string, Omit<Bracket, 'depth'> & { count: number }>();
  for (const c of clips) {
    if (c.group === undefined) continue;
    const b = out.get(c.group);
    if (!b) out.set(c.group, { group: c.group, hue: c.hue, from: c.lane, to: c.lane, count: 1 });
    else {
      b.from = Math.min(b.from, c.lane);
      b.to = Math.max(b.to, c.lane);
      b.count++;
    }
  }
  const columns: [number, number][][] = []; // the lane spans taken in each column
  return [...out.values()]
    .filter((b) => b.count > 1)
    .map(({ group, hue, from, to }) => {
      let depth = columns.findIndex((spans) => spans.every(([a, b]) => b < from || a > to));
      if (depth < 0) depth = columns.push([]) - 1;
      columns[depth]?.push([from, to]);
      return { group, hue, from, to, depth };
    });
}

/** Score units between columns of brackets, where they fit. */
const BRACKET_STEP = 5;

/** The step that keeps `depths` columns of brackets, each 4 wide and 4 in, inside the label column. */
export const bracketStep = (labelW: number, depths: number): number =>
  Math.min(BRACKET_STEP, Math.max(0, labelW - 8) / Math.max(1, depths - 1));

export const laneCount = (clips: readonly Clip[], headers: readonly Header[]): number =>
  Math.max(1, ...clips.map((c) => c.lane + 1), ...headers.map((h) => h.lane + 1));

/** The last lane of `h`'s block: its last row deeper than it before the next that is not; blank
 *  lanes between end nothing. */
export function blockEnd(h: Header, clips: readonly Clip[], headers: readonly Header[]): number {
  const depths = new Map<number, number>();
  for (const c of clips) depths.set(c.lane, c.depth ?? 0);
  for (const x of headers) depths.set(x.lane, x.depth);
  const lanes = laneCount(clips, headers);
  let last = h.lane;
  for (let lane = h.lane + 1; lane < lanes; lane++) {
    const d = depths.get(lane);
    if (d === undefined) continue;
    if (d <= h.depth) break;
    last = lane;
  }
  return last;
}

export const factorText = (f: number | undefined): string =>
  f === undefined || f === 1 ? '' : `×${Math.round(f * 100) / 100}`;
