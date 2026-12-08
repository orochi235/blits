import { curve, type SpanHandle } from '@msb235/blits';
import type { Clip, Header } from '@pg/widgets/ScoreLanes';
import type { Built } from './compile';
import type { Group } from './composition';
import { builtInOf, clockOf, innerOf, type Placed } from './placed';
import type { Subject } from './stage';

export interface Laying {
  built?: Built;
  placed?: Map<string, Placed>;
  /** The composition reduces motion, so blits snaps every fade. */
  reduce?: boolean;
}

/** Group `g`'s header: its extent where blits put it, its fades, and a span's budget and fit. */
export function headerOf(
  g: Group,
  lane: number,
  depth: number,
  folded: boolean,
  o: Laying,
  owner?: Header,
): Header {
  const p = o.placed?.get(g.id);
  const start = p?.start ?? g.start;
  const handle = o.built?.groupHandles.get(g.id) as SpanHandle<Subject> | undefined;
  const clock = handle ? clockOf(handle) : g.rate;
  const h: Header = {
    id: g.id,
    lane,
    depth,
    label: `${g.name} · ${g.kind}${clock < 0 ? ' · backward' : ''}`,
    hue: g.hue,
    start,
    // A coast is no end: a member that freezes there still plays after it.
    end: p?.end ?? Number.POSITIVE_INFINITY,
    folded,
  };
  if (owner) {
    const from = owner.entry ?? owner.start;
    h.entry = handle && clockOf(handle.owner) < 0 ? from : Math.max(from, start);
  }
  // The fades blits placed, which reduced motion or an end with nothing to fade can shorten to none.
  const fadeIn = p?.start !== undefined && p.in !== undefined ? p.in - p.start : g.fade.in;
  const fadeOut = p?.end !== undefined && p.out !== undefined ? p.end - p.out : g.fade.out;
  if (fadeIn && !o.reduce) h.fadeIn = fadeIn;
  if (fadeOut && !o.reduce) h.fadeOut = fadeOut;
  if (
    !o.reduce &&
    p?.start !== undefined &&
    p.in === undefined &&
    p.out !== undefined &&
    p.end !== undefined &&
    fadeIn &&
    fadeOut &&
    p.out >= start &&
    p.out < start + fadeIn
  ) {
    const progress = (p.out - start) / fadeIn;
    h.fadePeak = {
      at: p.out,
      weight: Math.max(0, Math.min(1, curve(g.fade.ease ?? 'linear')(progress))),
    };
    h.fadeIn = p.out - start;
  }
  if (owner && owner.end <= h.end) {
    const fade = Math.max(owner.fadeOut ?? 0, owner.end === h.end ? (h.fadeOut ?? 0) : 0);
    if (owner.end < h.end || fade > (h.fadeOut ?? 0)) delete h.fadePeak;
    h.end = owner.end;
    if (fade > 0) h.fadeOut = fade;
    else delete h.fadeOut;
  }
  const seek = g.seek ?? 0;
  // Where blits has yet to place a group it laid out, nothing on its clock has a time yet.
  const placed = o.placed === undefined || p?.start !== undefined;
  const ticks = placed ? hitTimes(g, start, h.end, clock, seek) : [];
  if (ticks.length > 0) h.ticks = ticks;
  const inner = p ? innerOf(g.marks, p) : [];
  if (inner.length > 0) h.inner = inner;
  const marks = p ? builtInOf(p) : {};
  if (Object.keys(marks).length > 0) h.marks = marks;
  if (g.kind !== 'span') return h;
  if (!placed) return h;
  // Its clock reads its seek at its start, so a budget on that clock is that much nearer.
  if (handle && p && clock > 0) {
    const r = handle.result;
    if (Number.isFinite(r.budget)) h.budget = start + (r.budget - seek) / clock;
    if (r.over > 0) h.over = r.over / clock;
    h.fell = r.fell;
  } else if (o.placed === undefined && g.span?.duration !== undefined && g.rate > 0)
    h.budget = start + (g.span.duration - seek) / g.rate;
  return h;
}

/**
 * Score ms of each of `g`'s hits, its clock reading `seek` at `start` and running at `clock`: those
 * before its end, one its seek passed included, which the player's booker takes late. blits books
 * none while a clock runs back.
 */
function hitTimes(g: Group, start: number, end: number, clock: number, seek: number): number[] {
  if (!g.hits?.length || clock < 0) return [];
  if (clock === 0) return start < end ? g.hits.filter((x) => x.at === seek).map(() => start) : [];
  return g.hits
    .map((x) => start + (x.at - seek) / clock)
    .filter((t) => t < end)
    .sort((a, b) => a - b);
}

/** The earliest end among the headers above a clip, with that group's fade out. */
export function cutUnder(above: readonly Header[]): Clip['cut'] {
  let first: Header | undefined;
  for (const h of above)
    if (
      Number.isFinite(h.end) &&
      (!first ||
        h.end < first.end ||
        (h.end === first.end && (h.fadeOut ?? 0) > (first.fadeOut ?? 0)))
    )
      first = h;
  return first && { at: first.end, fade: first.fadeOut ?? 0 };
}
