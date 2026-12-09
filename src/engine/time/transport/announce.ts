import { record } from '../../history/tape/tape.js';
import { startOf } from '../place.js';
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
   * through the clocks left would misplace: see `markAt`.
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
  const at = opts.at !== undefined ? opts.at - transport.offset : transport.u;
  const mark: Announced = {
    name,
    score: opts.score,
    tags: opts.tags ?? [],
    at,
    order: transport.takeId(),
    seq: transport.seq,
    slot,
    mix,
  };
  transport.announced.push(mark);
  transport.settle();
  record(transport, 'announce', (stage) => {
    const to = stage.transport(transport);
    to.announced.push({ ...mark, seq: to.seq });
  });
}

/** Lands marks announced as now before the first sync. */
export function stampAnnounced(transport: Transport): void {
  for (const a of transport.announced) if (Number.isNaN(a.at)) a.at = transport.u;
}

/** Once no anchors are left to place, lets go of announcements behind `reach`. */
export function landAnnounced(transport: Transport, reach: number | null): void {
  stampAnnounced(transport);
  if (reach === null || transport.announced.length === 0) return;
  transport.announced = transport.announced.filter(
    (a) => markAt(transport.pace, a, transport.u) >= reach,
  );
}

/**
 * The earliest mix time a mark still listed falls at, no later than `now`: the start of a voice
 * still in a mix on `transport`, or a mark announced on it. A clock change keeps the clocks back
 * to there without history, so those marks keep their host times.
 */
export function markedFrom(transport: Transport, now: number): number {
  let from = now;
  for (const m of transport.members)
    for (const v of m.cued)
      if (v.state !== 'done') {
        const s = startOf(v);
        if (s < from) from = s;
      }
  for (const a of transport.announced) {
    const t = markAt(transport.pace, a, transport.u);
    if (t < from) from = t;
  }
  return from;
}

/**
 * The mix time the bookers on `transport` still list announced marks from: `now` less the largest
 * finite `late` among them, read through its pace.
 */
export function bookedFrom(transport: Transport, now: number): number {
  let late = 0;
  for (const m of transport.members)
    if (m.bookers !== null)
      for (const b of m.bookers) if (Number.isFinite(b.late) && b.late > late) late = b.late;
  if (late === 0) return now;
  const u = transport.u - late;
  return Math.min(now, transport.pace === null ? u : transport.pace.reading(u));
}
