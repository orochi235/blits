import { record } from '../../history/tape/tape.js';
import { markOf, voiceMarks } from '../../marks/marks.js';
import { startOf } from '../place.js';
import { begunOffset } from './drive.js';
import { markAt } from './pace.js';
import type { Transport } from './transport.js';

/**
 * A mark the host announced on a score: `at` in host time, so the rate never moves one, and NaN
 * until the next sync for one announced as now before any sync.
 */
export interface Announced {
  name: string;
  score: string | undefined;
  tags: readonly string[];
  at: number;
  order: number;
  /** The frame it was announced in, for a read back to know what was known. */
  seq: number;
  /** The slot of the mix that announced it, -1 for the transport; only it sees an unnamed score. */
  slot: number;
  /** That mix's name, for `Marked.mix`. */
  mix: string | undefined;
  /**
   * Its mix time, fixed when a store takes the clocks before it out of memory, which reading `at`
   * through the clocks left would misplace: see `markAt`. Unset for one announced behind the clocks
   * memory still had, which reads by the oldest held until they are loaded back.
   */
  t?: number;
}

/** Puts a mark on a score: one the transport announced, or a mix on it, `slot`. */
export function announce(
  transport: Transport,
  name: string,
  opts: { at?: number; score?: string; tags?: readonly string[] },
  slot: number,
  mix: string | undefined,
): void {
  const { at: given, score, tags = [] } = opts;
  // One still to come goes by the offset a drive ends on, which is also how it is dated: see `announcedAt`.
  const off =
    given !== undefined && given > transport.last ? begunOffset(transport) : transport.offset;
  const at = given !== undefined ? given - off : transport.u;
  const mark: Announced = {
    name,
    score,
    tags,
    at,
    order: transport.takeId(),
    seq: transport.seq,
    slot,
    mix,
  };
  transport.pager?.withdrawn.delete(mark.order);
  transport.announced.push(mark);
  transport.settle();
  transport.hushed++;
  try {
    // Only a booker, or a voice yet to be placed, does anything at a mark.
    for (const m of transport.members) if (m.bookers !== null || m.anchored > 0) m.stir();
    record(transport, 'announce', (stage) => {
      const to = stage.transport(transport);
      if (to.pager?.withdrawn.get(mark.order) === to.seq) to.pager.withdrawn.delete(mark.order);
      to.announced.push({ ...mark, seq: to.seq });
    });
  } finally {
    transport.unhush();
  }
}

/**
 * Unfixes the marks still ahead of host time `u`, where a seek or a read back lands: they are read
 * through the clocks in force there, not those a store fixed them by later. By host time, since a
 * clock run backward can read an earlier mix time at a mark still ahead.
 */
export function unfixAhead(marks: readonly Announced[], u: number): void {
  for (const a of marks) if (a.t !== undefined && a.at > u) a.t = undefined;
}

/** Lands marks announced as now before the first sync. */
export function stampAnnounced(transport: Transport): void {
  for (const a of transport.announced) if (Number.isNaN(a.at)) a.at = transport.u;
}

/** The earliest host time a booker with a finite `late` still takes an item from: now, with none. */
export function bookedFrom(transport: Transport): number {
  let late = 0;
  for (const m of transport.members)
    if (m.bookers !== null)
      for (const b of m.bookers) if (Number.isFinite(b.late) && b.late > late) late = b.late;
  return transport.u - late;
}

/**
 * Whether a booker with an unlimited `late` has yet to scan a mark: such a window has no earliest time,
 * so the mark waits for each to see it once.
 */
export function unscanned(transport: Transport, a: Announced): boolean {
  for (const m of transport.members)
    if (m.bookers !== null)
      for (const b of m.bookers)
        if (b.late === Number.POSITIVE_INFINITY && !b.scanned(a)) return true;
  return false;
}

/**
 * Once no anchors are left to place, releases announcements outside history and booking windows. Without
 * history they go by host time, which only rises, where a clock alone can run back.
 */
export function landAnnounced(transport: Transport, now: number, asking: number): void {
  if (transport.announced.length === 0) return;
  stampAnnounced(transport);
  const from = bookedFrom(transport);
  const { pace, u, history } = transport;
  if (history === undefined) {
    transport.announced = transport.announced.filter((a) => {
      if (a.at >= from || unscanned(transport, a)) return true;
      if (!(asking < now)) return false;
      const at = markAt(pace, a, u);
      // Marks on the held clock itself age by host time, even when a grid samples behind it.
      return at >= asking && at < now;
    });
    return;
  }
  const reach = transport.pager === null ? asking - history.ms : Number.NEGATIVE_INFINITY;
  const limit = from === u ? reach : Math.min(reach, pace === null ? from : pace.reading(from));
  transport.announced = transport.announced.filter(
    (a) => markAt(pace, a, u) >= limit || unscanned(transport, a),
  );
}

/** What a clock change without history keeps of a mix's earlier clocks. */
export interface Marked {
  /** Every clock from the one in force at this host time on: now, or as far back as a booker reads. */
  from: number;
  /** Mix times of voices' marks still listed that an earlier clock may have read, each keeping it. */
  times: number[];
  /** Host times of announced marks before `from`, each keeping the clock in force there. */
  hosts: number[];
}

/**
 * The marks a clock change keeps the clocks for without history, so they keep their host times:
 * those of a voice still in a mix on `transport`, and those announced on it.
 */
export function keptMarks(transport: Transport): Marked {
  const from = bookedFrom(transport);
  const pace = transport.pace;
  // A clock that ran back can have read a time later than this before it.
  const until =
    pace === null ? from : pace.forward() ? pace.reading(from) : Number.POSITIVE_INFINITY;
  const times: number[] = [];
  for (const m of transport.members)
    for (const v of m.cued) {
      if (v.state === 'done' || !(startOf(v) <= until)) continue;
      for (const mark of voiceMarks) behind(markOf(m, v, mark), until, times);
      const inner = v.spec.marks;
      if (inner !== undefined)
        for (const mark of Object.keys(inner)) behind(markOf(m, v, mark), until, times);
    }
  const hosts: number[] = [];
  for (const a of transport.announced) if (a.t === undefined && a.at < from) hosts.push(a.at);
  return { from, times, hosts };
}

function behind(t: number | undefined, until: number, out: number[]): void {
  if (t !== undefined && t <= until) out.push(t);
}
