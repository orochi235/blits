import { curve, type Handle, type MarkName } from '@msb235/blits';
import type { BuiltIn, Cut, Header, ScoreMark } from '@pg/widgets/ScoreLanes';
import type { Built } from './compile';
import type { Announced, Group, Voice } from './composition';
import type { Subject } from './stage';

/**
 * A voice's or group's marks, its five and those placed inside it, in composition ms; a mark
 * nothing has fixed yet is absent.
 */
export type Placed = Partial<Record<MarkName, number>>;

/**
 * Where `built`'s mix put each voice and group, by id, read from `mix.marks`. `built` must not have
 * synced past 0 since it was compiled: its marks' timestamps are then composition ms, as the
 * player's first frames are, before a seek back by `mix.seek` moves the mix's clock off the host's.
 * A build never synced is synced at 0 first, since blits places an anchor to a voice cued after
 * it only at a sync.
 */
export function placedOf(built: Built): Map<string, Placed> {
  if (Number.isNaN(built.transport.timestamp)) built.transport.sync(0);
  const ids = new Map<number, string>();
  for (const [id, h] of built.handles) ids.set(h.id, id);
  for (const [id, h] of built.groupHandles) ids.set(h.id, id);
  const out = new Map<string, Placed>();
  for (const m of built.mix.marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)) {
    const id = m.voice === undefined ? undefined : ids.get(m.voice);
    if (id === undefined || m.mark === undefined) continue;
    const p = out.get(id) ?? (Object.create(null) as Placed);
    out.set(id, p);
    p[m.mark] = m.timestamp;
  }
  return out;
}

type Landings = Map<Announced, { host: number; at: number }>;
const kept = new WeakMap<Built, Landings>();

/** Updates landings while the live mix still retains them. */
export function rememberAnnouncements(built: Built): void {
  if (built.announcements.size === 0) return;
  let out = kept.get(built);
  if (out === undefined) {
    out = new Map();
    kept.set(built, out);
  }
  readAnnouncements(built, out);
}

function readAnnouncements(built: Built, out: Landings): Landings {
  for (const mark of built.mix.marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)) {
    if (mark.voice !== undefined || mark.tags === undefined) continue;
    const authored = built.announcements.get(mark.tags);
    if (authored !== undefined)
      out.set(authored, { host: mark.timestamp, at: built.transport.time(mark.timestamp) });
  }
  return out;
}

/** The engine's last known landing for each authored announcement. */
export function placedAnnouncements(
  built: Built,
): ReadonlyMap<Announced, { host: number; at: number }> {
  return kept.get(built) ?? readAnnouncements(built, new Map());
}

/** Where blits put each of the marks a voice or group placed inside itself, by its name. */
export function innerOf(marks: Record<string, number> | undefined, p: Placed): ScoreMark[] {
  const out: ScoreMark[] = [];
  for (const label of Object.keys(marks ?? {})) {
    const at = p[label];
    if (at !== undefined) out.push({ at, label });
  }
  return out;
}

/** Where blits put a voice's or group's in, coast and out, those it has fixed. */
export function builtInOf(p: Placed): BuiltIn {
  const out: BuiltIn = {};
  for (const m of ['start', 'in', 'coast', 'out', 'end'] as const)
    if (p[m] !== undefined) out[m] = p[m];
  return out;
}

/** Ms of `h`'s own clock per mix ms: its rate times every owner's above it; 1 for none. */
export function clockOf(h: Handle<Subject> | undefined): number {
  let r = 1;
  for (let at = h; at; at = at.owner) r *= at.rate;
  return r;
}

/** The placed turn where an outgoing fade interrupts the rise. */
export function fadePeakOf(
  p: Placed,
  start: number,
  fadeIn: number,
  fadeOut: number,
  ease?: Parameters<typeof curve>[0],
): Header['fadePeak'] {
  if (
    p.out === undefined ||
    p.end === undefined ||
    fadeIn <= 0 ||
    fadeOut <= 0 ||
    p.out >= start + fadeIn
  )
    return undefined;
  return {
    at: Math.max(start, p.out),
    weight: Math.max(
      0,
      Math.min(1, curve(ease ?? 'linear')(Math.max(0, (p.out - start) / fadeIn))),
    ),
  };
}

/** An item's own fade end, before its owner's cut is applied to the drawing. */
export function placedFall(
  built: Built,
  item: Group | Voice,
  p: Placed,
  handle: Handle<Subject> | undefined,
  owner: Header | undefined,
  reduce: boolean,
): Pick<Cut, 'at' | 'fade'> | undefined {
  const { end, out } = p;
  if (end === undefined || out === undefined) return undefined;
  const authored = reduce ? 0 : (item.fade.out ?? 0);
  if (owner?.end !== end || out >= end) return { at: end, fade: Math.max(0, end - out) };
  // A numeric deadline can still identify a shortened fade whose end mark was cut by its owner.
  let at = out + authored;
  const deadline = item.anchor?.end;
  if (p.start === out && typeof deadline === 'number' && handle?.owner !== undefined) {
    const clock = built.mix.timing(handle.owner);
    const from = clock?.shows?.from ?? clock?.plays?.from;
    if (clock && from !== undefined && clock.rate !== 0)
      at = Math.min(at, Math.max(out, from + (deadline - clock.elapsed) / clock.rate));
  }
  return { at, fade: at - out };
}
