import type { Mixer } from '../mix/mixer.js';
import type { Subject } from '../subject/subject.js';

// Flat rows keep the log to seven numbers per batch, without allocating per step.
export const BATCH_WIDTH = 7;
export enum Batch {
  Seq,
  At,
  /** First tick, or the cursor time left by a reduced callback. */
  First,
  Last,
  Weight,
  /** Zero for fixed ticks, one for a reduced read, two for its catch-up frame. */
  Reduced,
  /** Timestamp given to a reduced callback. Its cursor can be at a frozen edge. */
  Stamp,
}

export interface StepBatches {
  since: number;
  rebuilt: number;
  /** First frame for which this generation's reads are known. */
  seq: number;
  covered: number;
  head: number;
  rows: number[];
  /** A proof that all recorded callbacks used the same weight and ordinary steps. */
  weight?: number | null;
}

function matches(log: StepBatches, held: Subject<unknown>): boolean {
  return log.since === held.since && log.rebuilt === held.rebuilt;
}

function generation(logs: StepBatches[], held: Subject<unknown>): StepBatches | undefined {
  for (let i = logs.length - 1; i >= 0; i--) {
    const log = logs[i] as StepBatches;
    if (matches(log, held)) return log;
  }
  return undefined;
}

const sweptCuts = new WeakMap<StepBatches[], number>();

/** Drops generations that neither a reachable frame nor a retained snapshot can use. */
function trimGenerations<I, O>(
  mix: Mixer<I, O>,
  held: Subject<unknown>,
  logs: StepBatches[],
): void {
  const frames = mix.transport.frames;
  if (frames.cuts === 0 || sweptCuts.get(logs) === frames.cuts) return;
  sweptCuts.set(logs, frames.cuts);
  const first = frames.first;
  // When the oldest retained time is still the pause, front cuts came from Frames.push;
  // those frames never went through the pager.
  const firstLive = first?.at === mix.sampled ? first.seq : -Infinity;
  let kept = 0;
  for (let i = 0; i < logs.length - 1; i++) {
    const log = logs[i] as StepBatches;
    const next = logs[i + 1] as StepBatches;
    if (
      frames.landsBetween(Math.max(firstLive, log.seq), next.seq) ||
      held.snaps?.some((snap) => matches(log, snap.held))
    )
      logs[kept++] = log;
  }
  logs[kept++] = logs[logs.length - 1] as StepBatches;
  logs.length = kept;
}

export function beginBatches<I, O>(mix: Mixer<I, O>, held: Subject<unknown>): StepBatches {
  mix.stepBatches ??= new WeakMap();
  let logs = mix.stepBatches.get(held);
  if (logs === undefined) {
    logs = [];
    mix.stepBatches.set(held, logs);
  }
  let log = logs[logs.length - 1];
  if (log === undefined || !matches(log, held)) {
    // No frame lands between rebuilds in the same frame. Keep an earlier generation only
    // if that frame already took a checkpoint with it.
    const snapshot = held.snaps?.[held.snaps.length - 1];
    if (
      log !== undefined &&
      log.seq === mix.seq &&
      (snapshot === undefined || !matches(log, snapshot.held))
    )
      logs.pop();
    log = {
      since: held.since,
      rebuilt: held.rebuilt,
      seq: mix.seq,
      covered: held.ticks,
      head: 0,
      rows: [],
    };
    logs.push(log);
  }

  // A new generation makes earlier ones irrelevant once every retained copy is newer.
  const oldest = held.snaps?.[0]?.seq ?? Number.NEGATIVE_INFINITY;
  while (logs.length > 1 && (logs[1] as StepBatches).seq < oldest) logs.shift();
  if (logs.length > 1) trimGenerations(mix, held, logs);
  const { rows } = log;
  while (log.head < rows.length && (rows[log.head] as number) <= oldest) {
    log.covered = rows[log.head + Batch.Last] as number;
    log.head += BATCH_WIDTH;
  }
  if (log.head >= 64 * BATCH_WIDTH && log.head * 2 >= rows.length) {
    rows.splice(0, log.head);
    log.head = 0;
  }
  return log;
}

export function noteBatch<I, O>(
  mix: Mixer<I, O>,
  log: StepBatches,
  first: number,
  last: number,
  weight: number,
  reduced: 0 | 1 | 2 = 0,
  stamp = mix.sampled,
): void {
  log.weight = reduced || (log.weight !== undefined && log.weight !== weight) ? null : weight;
  const { rows } = log;
  const prev = rows.length - BATCH_WIDTH;
  if (
    !reduced &&
    prev >= log.head &&
    rows[prev + Batch.Seq] === mix.seq &&
    rows[prev + Batch.Reduced] === 0 &&
    rows[prev + Batch.Last] === first - 1 &&
    rows[prev + Batch.Weight] === weight
  )
    rows[prev + Batch.Last] = last;
  else rows.push(mix.seq, mix.sampled, first, last, weight, reduced, stamp);
}

interface PackedGeneration {
  since: number;
  rebuilt: number;
  seq: number;
  covered: number;
  rows: number[];
}

/** Version 1 pages kept only triples of frame, time and ending tick. */
export interface PackedBatches {
  covered: number;
  rows: number[];
  version?: 2 | 3;
  seq?: number;
  other?: PackedGeneration[];
}

export function packBatches<I, O>(
  mix: Mixer<I, O>,
  held: Subject<unknown>,
): PackedBatches | undefined {
  return packBatchesAfter(mix, held, held, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY);
}

/** The reads after a copy and up to its next copy, including rebuilds inside that interval. */
export function packBatchesAfter<I, O>(
  mix: Mixer<I, O>,
  live: Subject<unknown>,
  copy: Subject<unknown>,
  seq: number,
  to: number,
): PackedBatches | undefined {
  const logs = mix.stepBatches?.get(live);
  if (logs === undefined) return undefined;
  const own = generation(logs, copy);
  const other: PackedGeneration[] = [];
  for (const log of logs)
    if (log !== own && log.seq >= seq && log.seq <= to)
      other.push({
        since: log.since,
        rebuilt: log.rebuilt,
        seq: log.seq,
        covered: log.covered,
        rows: between(log, seq - 1, to),
      });
  const known = own !== undefined && (live === copy || own.covered <= copy.ticks);
  if (!known && other.length === 0) return undefined;
  return {
    version: 3,
    covered: known && live === copy ? own.covered : copy.ticks,
    rows: known ? between(own, seq, to) : [],
    seq: known ? own.seq : undefined,
    ...(other.length === 0 ? {} : { other }),
  };
}

function between(log: StepBatches, seq: number, to: number): number[] {
  const { rows } = log;
  let first = log.head;
  while (first < rows.length && (rows[first] as number) <= seq) first += BATCH_WIDTH;
  let end = first;
  while (end < rows.length && (rows[end] as number) <= to) end += BATCH_WIDTH;
  return rows.slice(first, end);
}

export function unpackBatches<I, O>(
  mix: Mixer<I, O>,
  held: Subject<unknown>,
  packed: PackedBatches,
): void {
  const { covered, rows, version, seq, other } = packed;
  const logs: StepBatches[] =
    other?.map((log) => ({ ...log, head: 0, rows: expandedRows(log.rows, version) })) ?? [];
  if (version === undefined || seq !== undefined) {
    logs.push({
      since: held.since,
      rebuilt: held.rebuilt,
      weight: null,
      covered,
      head: 0,
      seq: seq ?? Number.NEGATIVE_INFINITY,
      rows: expandedRows(rows, version),
    });
  }
  logs.sort((a, b) => a.seq - b.seq);
  mix.stepBatches ??= new WeakMap();
  mix.stepBatches.set(held, logs);
}

function expandedRows(rows: readonly number[], version: PackedBatches['version']): number[] {
  if (version === 3) return rows.slice();
  const expanded: number[] = [];
  if (version === 2) {
    for (let i = 0; i < rows.length; i += 6) {
      const stamp = rows[i + Batch.Reduced] === 2 ? rows[i + Batch.First] : rows[i + Batch.At];
      expanded.push(...rows.slice(i, i + 6), stamp as number);
    }
  } else
    for (let i = 0; i < rows.length; i += 3)
      expanded.push(
        rows[i] as number,
        rows[i + 1] as number,
        0,
        rows[i + 2] as number,
        0,
        0,
        rows[i + 1] as number,
      );
  return expanded;
}

/** Gives a live record the reads that were paged with its older copies. */
export function rejoinBatches<I, O>(
  mix: Mixer<I, O>,
  live: Subject<unknown>,
  copies: readonly Subject<unknown>[],
): void {
  const batches = mix.stepBatches;
  if (batches === null) return;
  const logs = batches.get(live) ?? [];
  for (let i = copies.length - 1; i >= 0; i--) {
    const copy = copies[i] as Subject<unknown>;
    for (const paged of batches.get(copy) ?? []) {
      const log = logs.find(
        (candidate) => candidate.since === paged.since && candidate.rebuilt === paged.rebuilt,
      );
      if (log === undefined) {
        logs.push({ ...paged, rows: paged.rows.slice() });
        continue;
      }
      const { rows, covered } = paged;
      const last =
        rows.length === 0 ? covered : (rows[rows.length - BATCH_WIDTH + Batch.Last] as number);
      if (last < log.covered) continue;
      const first = (log.rows[log.head] as number | undefined) ?? Number.POSITIVE_INFINITY;
      log.rows = between(paged, Number.NEGATIVE_INFINITY, first - 1).concat(
        log.rows.slice(log.head),
      );
      log.head = 0;
      log.covered = Math.min(log.covered, covered);
      log.seq = Math.min(log.seq, paged.seq);
      if (log.weight !== paged.weight) log.weight = null;
    }
  }
  if (logs.length > 0) {
    logs.sort((a, b) => a.seq - b.seq);
    batches.set(live, logs);
  }
}

export function cutBatches<I, O>(
  mix: Mixer<I, O>,
  held: Subject<unknown>,
  live: Subject<unknown>,
  seq: number,
): void {
  const logs = mix.stepBatches?.get(live);
  if (logs === undefined) return;
  const kept = held === live ? logs : [];
  for (const log of logs) {
    if (log.seq > seq) break;
    const { rows, head } = log;
    let end = rows.length;
    while (end > head && (rows[end - BATCH_WIDTH] as number) > seq) end -= BATCH_WIDTH;
    if (held === live) rows.length = end;
    else kept.push({ ...log, head: 0, rows: rows.slice(head, end) });
  }
  if (held === live) {
    while ((kept[kept.length - 1]?.seq ?? -Infinity) > seq) kept.pop();
  } else mix.stepBatches?.set(held, kept);
}

/** Reads retained for this restored generation, including a known empty history. */
export function batchesOf<I, O>(mix: Mixer<I, O>, held: Subject<unknown>): StepBatches | undefined {
  const logs = mix.stepBatches?.get(held);
  if (logs === undefined) return undefined;
  const log = generation(logs, held);
  return log !== undefined && log.covered <= held.ticks ? log : undefined;
}
