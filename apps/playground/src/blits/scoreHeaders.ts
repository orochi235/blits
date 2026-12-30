import type { SpanHandle } from '@msb235/blits';
import type { Clip, Header } from '@pg/widgets/ScoreLanes';
import { heldEnd } from './anchorFaults';
import type { Built } from './compile';
import type { Composition, Group } from './composition';
import { builtInOf, fadePeakOf, innerOf, type Placed, placedFall } from './placed';
import type { Subject } from './stage';

export interface Laying {
  composition: Composition;
  built: Built;
  placed: Map<string, Placed>;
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
  const p = o.placed.get(g.id);
  const start = p?.start ?? g.start;
  const handle = o.built.groupHandles.get(g.id) as SpanHandle<Subject> | undefined;
  const t = handle && o.built.mix.timing(handle);
  const clock = t?.rate ?? g.rate;
  const own = p && placedFall(o.built, g, p, handle, owner, o.reduce ?? false);
  const h: Header = {
    id: g.id,
    lane,
    depth,
    label: `${g.name} · ${g.kind}${clock < 0 ? ' · backward' : ''}`,
    hue: g.hue,
    start,
    // A coast is no end: a member that freezes there still plays after it.
    end: t?.plays === undefined ? Infinity : (own?.at ?? p?.end ?? t.plays.to),
    folded,
  };
  if (g.kind === 'owner' && clock > 0) {
    const held = heldEnd(o.composition, g);
    if (held === undefined || held > h.end) {
      h.endsWithMembers = true;
      if (held !== undefined) h.heldAt = held;
    }
  }
  if (owner) {
    h.fadeFrom = Math.max(owner.fadeFrom ?? owner.start, start);
    h.entry = t?.shows?.from ?? h.fadeFrom;
  }
  // The fades blits placed, which reduced motion or an end with nothing to fade can shorten to none.
  const fadeIn = p?.start !== undefined && p.in !== undefined ? p.in - p.start : g.fade.in;
  const fadeOut = own?.fade ?? (p?.end === undefined ? g.fade.out : undefined);
  if (fadeIn && !o.reduce) h.fadeIn = fadeIn;
  if (fadeOut && !o.reduce) {
    h.fadeOut = fadeOut;
    h.fadeEnd = own?.at ?? h.end;
  }
  if (owner?.memberFades !== undefined) h.ownerFades = owner.memberFades;
  h.memberFades = own && own.fade > 0 ? [...(h.ownerFades ?? []), own] : h.ownerFades;
  if (!o.reduce && p?.start !== undefined) {
    const opening = h.fadeFrom ?? start;
    const peak = fadePeakOf(p, opening, fadeIn ?? 0, fadeOut ?? 0, g.fade.ease);
    if (peak !== undefined) {
      h.fadePeak = peak;
      h.fadeIn = peak.at - opening;
    }
  }
  if (owner && owner.end <= h.end) {
    h.end = owner.end;
    if (!owner.endsWithMembers) delete h.endsWithMembers;
  }
  // A group running back past this one's start can cut its bar before its own end.
  const passesTo = t?.plays?.to ?? Number.POSITIVE_INFINITY;
  if (t?.shows !== undefined && t.shows.to < Math.min(h.end, passesTo)) {
    h.end = t.shows.to;
    delete h.endsWithMembers;
  }
  const from = t?.shows?.from ?? t?.plays?.from;
  if (from === undefined) h.pending = true;
  const ticks =
    t === undefined || from === undefined ? [] : hitTimes(g, from, h.end, clock, t.elapsed);
  if (ticks.length > 0) h.ticks = ticks;
  const inner = p ? innerOf(g.marks, p) : [];
  if (inner.length > 0) h.inner = inner;
  const marks = p ? builtInOf(p) : {};
  if (Object.keys(marks).length > 0) h.marks = marks;
  if (g.kind !== 'span' || !handle || !t || from === undefined || clock <= 0) return h;
  const r = handle.result;
  if (Number.isFinite(r.budget)) h.budget = from + (r.budget - t.elapsed) / clock;
  if (r.over > 0) h.over = r.over / clock;
  h.fell = r.fell;
  return h;
}

/**
 * Score ms of each of `g`'s hits, its clock reading `elapsed` at `from` and running at `clock`: those
 * before its end. blits skips one its seek passed, and books none while a clock runs back.
 */
function hitTimes(g: Group, from: number, end: number, clock: number, elapsed: number): number[] {
  if (!g.hits?.length || clock < 0) return [];
  if (clock === 0)
    return from < end ? g.hits.filter((x) => Math.abs(x.at - elapsed) <= 1e-9).map(() => from) : [];
  return g.hits
    .map((x) => from + (x.at - elapsed) / clock)
    .filter((t) => t >= from - 1e-9 && t < end)
    .sort((a, b) => a - b);
}

const cutFade = (h: Header): number =>
  h.fadeEnd === undefined || h.fadeEnd === h.end ? (h.fadeOut ?? 0) : 0;

/** The earliest end among the headers above a clip, with that group's fade out. */
export function cutUnder(
  above: readonly Header[],
  until = heldUnder(above),
  passesUntil = until,
): Clip['cut'] {
  let first: Header | undefined;
  for (const h of above)
    if (
      Number.isFinite(h.end) &&
      (!first || h.end < first.end || (h.end === first.end && cutFade(h) > cutFade(first)))
    )
      first = h;
  if (!first) return undefined;
  return {
    at: first.end,
    fade: cutFade(first),
    ...(until > first.end || passesUntil > first.end
      ? {
          moves: {
            until,
            ...(passesUntil > first.end
              ? { grows: true as const, ...(passesUntil !== until ? { passesUntil } : {}) }
              : {}),
          },
        }
      : {}),
  };
}

/** The earliest time the headers above a clip end however their members move; Infinity for none. */
export const heldUnder = (above: readonly Header[]): number =>
  above.reduce(
    (ms, h) => Math.min(ms, h.endsWithMembers ? (h.heldAt ?? Infinity) : h.end),
    Number.POSITIVE_INFINITY,
  );
