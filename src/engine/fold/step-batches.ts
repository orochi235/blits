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
