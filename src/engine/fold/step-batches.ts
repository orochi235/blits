import type { Mixer } from '../mix/mixer.js';
import type { Subject } from '../subject/subject.js';

/** Frame number, mix time and ending tick for each capped read of one subject life. */
export interface StepBatches {
  since: number;
  rebuilt: number;
  covered: number;
  head: number;
  rows: number[];
}

export function noteBatch<I, O>(mix: Mixer<I, O>, held: Subject<unknown>, from: number): void {
  mix.stepBatches ??= new WeakMap();
  let log = mix.stepBatches.get(held);
  if (log === undefined || log.since !== held.since || log.rebuilt !== held.rebuilt) {
    log = { since: held.since, rebuilt: held.rebuilt, covered: from, head: 0, rows: [] };
    mix.stepBatches.set(held, log);
  }
  const { rows } = log;
  if (rows[rows.length - 3] === mix.seq) rows[rows.length - 1] = held.ticks;
  else rows.push(mix.seq, mix.sampled, held.ticks);

  // A seek steps on from a copy of the record, so only the reads since its oldest copy matter. By
  // their numbers, since the last copy before memory's reach is kept however old it is.
  const oldest = held.snaps?.[0]?.seq ?? Number.NEGATIVE_INFINITY;
  while (log.head < rows.length && (rows[log.head] as number) <= oldest) {
    log.covered = rows[log.head + 2] as number;
    log.head += 3;
  }
  if (log.head >= 192 && log.head * 2 >= rows.length) {
    rows.splice(0, log.head);
    log.head = 0;
  }
}

/** The reads a page holds: each one's frame number, mix time and ending tick, from tick `covered`. */
export interface PackedBatches {
  covered: number;
  rows: number[];
}

/** The capped reads of `held` a page of it takes; undefined for none. */
export function packBatches<I, O>(
  mix: Mixer<I, O>,
  held: Subject<unknown>,
): PackedBatches | undefined {
  const log = mix.stepBatches?.get(held);
  if (log === undefined || log.since !== held.since || log.rebuilt !== held.rebuilt)
    return undefined;
  return { covered: log.covered, rows: log.rows.slice(log.head) };
}

/**
 * The capped reads of `live` made since its copy `copy` was kept in frame `seq`, and by frame `to`,
 * where its next copy is: what a seek steps on from that copy by. Undefined where the log does not
 * reach back to the copy, or `live` was rebuilt since.
 */
export function packBatchesAfter<I, O>(
  mix: Mixer<I, O>,
  live: Subject<unknown>,
  copy: Subject<unknown>,
  seq: number,
  to: number,
): PackedBatches | undefined {
  const log = mix.stepBatches?.get(live);
  if (
    log === undefined ||
    log.since !== copy.since ||
    log.rebuilt !== copy.rebuilt ||
    log.covered > copy.ticks
  )
    return undefined;
  const rows: number[] = [];
  for (let i = log.head; i < log.rows.length; i += 3) {
    const at = log.rows[i] as number;
    if (at > to) break;
    if (at > seq) rows.push(at, log.rows[i + 1] as number, log.rows[i + 2] as number);
  }
  return { covered: copy.ticks, rows };
}

/** Gives a record made again from a page the reads paged with it. */
export function unpackBatches<I, O>(
  mix: Mixer<I, O>,
  held: Subject<unknown>,
  { covered, rows }: PackedBatches,
): void {
  mix.stepBatches ??= new WeakMap();
  mix.stepBatches.set(held, {
    since: held.since,
    rebuilt: held.rebuilt,
    covered,
    head: 0,
    rows: rows.slice(),
  });
}

/**
 * Puts the reads paged with copies of `live`, oldest first, back before those memory kept, as far
 * back as they join up: past a copy paged with none, as an older store's is, nothing does.
 */
export function rejoinBatches<I, O>(
  mix: Mixer<I, O>,
  live: Subject<unknown>,
  copies: readonly Subject<unknown>[],
): void {
  const batches = mix.stepBatches;
  if (batches === null) return;
  let log = batches.get(live);
  if (log !== undefined && (log.since !== live.since || log.rebuilt !== live.rebuilt)) return;
  for (let i = copies.length - 1; i >= 0; i--) {
    const paged = batches.get(copies[i] as Subject<unknown>);
    if (paged === undefined) continue;
    if (paged.since !== live.since || paged.rebuilt !== live.rebuilt) return;
    const { rows, covered } = paged;
    const last = rows.length === 0 ? covered : (rows[rows.length - 1] as number);
    // With no reads in memory, the last paged have to run up to where the record stands.
    if (last < (log === undefined ? live.ticks : log.covered)) return;
    const kept: number[] = log === undefined ? [] : log.rows.slice(log.head);
    const first = kept.length === 0 ? Number.POSITIVE_INFINITY : (kept[0] as number);
    let end = 0;
    while (end < rows.length && (rows[end] as number) < first) end += 3;
    log = {
      since: live.since,
      rebuilt: live.rebuilt,
      covered: Math.min(covered, log?.covered ?? covered),
      head: 0,
      rows: rows.slice(0, end).concat(kept),
    };
    batches.set(live, log);
  }
}

export function cutBatches<I, O>(
  mix: Mixer<I, O>,
  held: Subject<unknown>,
  live: Subject<unknown>,
  seq: number,
): void {
  const log = mix.stepBatches?.get(live);
  if (log === undefined) return;
  const { rows, head } = log;
  let end = rows.length;
  while (end > head && (rows[end - 3] as number) > seq) end -= 3;
  if (held === live) rows.length = end;
  else mix.stepBatches?.set(held, { ...log, head: 0, rows: rows.slice(head, end) });
}

/** Fills the historical batch boundaries before the final, possibly new, read. */
export function batchEnds<I, O>(
  mix: Mixer<I, O>,
  held: Subject<unknown>,
  at: number,
  due: number,
  ends: number[],
): boolean {
  const log = mix.stepBatches?.get(held);
  if (
    log === undefined ||
    log.since !== held.since ||
    log.rebuilt !== held.rebuilt ||
    log.covered > held.ticks
  )
    return false;
  const { rows } = log;
  for (let i = log.head; i < rows.length; i += 3) {
    const end = rows[i + 2] as number;
    if ((rows[i + 1] as number) >= at || end >= due) break;
    if (end > held.ticks) ends.push(end);
  }
  return true;
}
