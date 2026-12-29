import type { SpanHandle } from '@msb235/blits';
import type { Clip, Header } from '@pg/widgets/ScoreLanes';
import type { Built } from './compile';
import type { Group } from './composition';
import { builtInOf, fadePeakOf, innerOf, type Placed } from './placed';
import type { Subject } from './stage';

export interface Laying {
  built: Built;
  placed: Map<string, Placed>;
  /** The composition reduces motion, so blits snaps every fade. */
  reduce?: boolean;
}

/**
 * Where group `g` ends by its members, anchor and fade, its members' passes over at `playsTo`. Its
 * `end` mark stops at its owner's end, so a fade out that cuts short is measured from where it began.
 */
function endOf(g: Group, p: Placed | undefined, playsTo: number | undefined): number {
  if (playsTo === undefined) return Number.POSITIVE_INFINITY;
  if (p?.end === undefined) return playsTo;
  return p.out !== undefined && p.out < p.end ? Math.max(p.end, p.out + (g.fade.out ?? 0)) : p.end;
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
  const h: Header = {
    id: g.id,
    lane,
    depth,
    label: `${g.name} · ${g.kind}${clock < 0 ? ' · backward' : ''}`,
    hue: g.hue,
    start,
    // A coast is no end: a member that freezes there still plays after it.
    end: endOf(g, p, t?.plays?.to),
    folded,
  };
  const { out, end } = g.anchor ?? {};
  if (g.kind === 'owner' && clock > 0 && out === undefined && end === undefined)
    h.endsWithMembers = true;
  if (owner) h.entry = t?.shows?.from ?? Math.max(owner.entry ?? owner.start, start);
  // The fades blits placed, which reduced motion or an end with nothing to fade can shorten to none.
  const fadeIn = p?.start !== undefined && p.in !== undefined ? p.in - p.start : g.fade.in;
  const fadeOut = p?.end !== undefined && p.out !== undefined ? p.end - p.out : g.fade.out;
  if (fadeIn && !o.reduce) h.fadeIn = fadeIn;
  if (fadeOut && !o.reduce) h.fadeOut = fadeOut;
  // Capture the owner's own fall before the header is clipped to its ancestor.
  let ownFade: Pick<NonNullable<Clip['cut']>, 'at' | 'fade'> | undefined;
  if (!o.reduce && Number.isFinite(h.end)) {
    if (p?.out !== undefined && g.fade.out) ownFade = { at: p.out + g.fade.out, fade: g.fade.out };
    else if (h.fadeOut) ownFade = { at: h.end, fade: h.fadeOut };
  }
  h.memberFades = ownFade ? [...(owner?.memberFades ?? []), ownFade] : owner?.memberFades;
  if (!o.reduce && p?.start !== undefined) {
    const opening = h.entry ?? start;
    const peak = fadePeakOf(p, opening, fadeIn ?? 0, fadeOut ?? 0, g.fade.ease);
    if (peak !== undefined) {
      h.fadePeak = peak;
      h.fadeIn = peak.at - opening;
    }
  }
  if (owner && owner.end <= h.end) {
    const fade = Math.max(owner.fadeOut ?? 0, owner.end === h.end ? (h.fadeOut ?? 0) : 0);
    if (owner.end < h.end || fade > (h.fadeOut ?? 0)) delete h.fadePeak;
    h.end = owner.end;
    if (!owner.endsWithMembers) delete h.endsWithMembers;
    if (fade > 0) h.fadeOut = fade;
    else delete h.fadeOut;
  }
  // A group running back past this one's start stops it there, with no fade. One that shows to the
  // end of its members' passes is stopped by nothing, though an anchor holds it on past them.
  const passesTo = t?.plays?.to ?? Number.POSITIVE_INFINITY;
  if (t?.shows !== undefined && t.shows.to < Math.min(h.end, passesTo)) {
    h.end = t.shows.to;
    delete h.endsWithMembers;
    delete h.fadeOut;
    delete h.fadePeak;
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
 * before its end, one its seek passed included, which the player's booker takes late. blits books
 * none while a clock runs back.
 */
function hitTimes(g: Group, from: number, end: number, clock: number, elapsed: number): number[] {
  if (!g.hits?.length || clock < 0) return [];
  if (clock === 0) return from < end ? g.hits.filter((x) => x.at <= elapsed).map(() => from) : [];
  return g.hits
    .map((x) => from + (x.at - elapsed) / clock)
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
  if (!first) return undefined;
  const until = heldUnder(above);
  return {
    at: first.end,
    fade: first.fadeOut ?? 0,
    ...(until > first.end ? { moves: { until, grows: true as const } } : {}),
  };
}

/** The earliest end among the headers above a clip that no member moves; Infinity for none. */
export const heldUnder = (above: readonly Header[]): number =>
  above.reduce((ms, h) => (h.endsWithMembers ? ms : Math.min(ms, h.end)), Number.POSITIVE_INFINITY);
