import type { Mixer } from '../mix/mixer.js';
import type { Subject } from '../subject/subject.js';

// Flat rows keep the log to eight numbers per batch, without allocating per step.
export const BATCH_WIDTH = 8;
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
  /** Its place in the subject's read order, 0 from a page that kept none. Always the last column. */
  Order,
}

export interface StepBatches {
  since: number;
  rebuilt: number;
  /** First frame for which this generation's reads are known. */
  seq: number;
  covered: number;
  head: number;
  rows: number[];
  order: number;
  cursor: number;
  checkpoint?: number;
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

interface Sweep {
  cuts: number;
  frontUntil: number;
  limit: number;
}

const swept = new WeakMap<StepBatches[], Sweep>();

/** Drops generations that neither a reachable frame nor a retained snapshot can use. */
function trimGenerations<I, O>(
  mix: Mixer<I, O>,
  held: Subject<unknown>,
  logs: StepBatches[],
): void {
  const { frames, pager } = mix.transport;
  const first = pager === null ? (frames.first?.seq ?? -Infinity) : -Infinity;
  const prior = swept.get(logs);
  if (prior?.cuts === frames.cuts && first < prior.frontUntil && logs.length < prior.limit) return;
  let kept = 0;
  let frontUntil = Infinity;
  for (let i = 0; i < logs.length - 1; i++) {
    const log = logs[i] as StepBatches;
    const next = logs[i + 1] as StepBatches;
    const reachable = frames.reaches(log.seq, next.seq, pager !== null);
    if (reachable && pager === null) frontUntil = Math.min(frontUntil, next.seq);
    if (reachable || held.snaps?.some((snap) => matches(log, snap.held))) logs[kept++] = log;
  }
  logs[kept++] = logs[logs.length - 1] as StepBatches;
  logs.length = kept;
  swept.set(logs, { cuts: frames.cuts, frontUntil, limit: Math.max(16, 2 * kept) });
}

const positions = new WeakMap<Subject<unknown>, number>();

/** The last batch a fixed-step checkpoint contains, independent of its transport frame. */
export function batchPosition(copy: Subject<unknown> | undefined): number | undefined {
  return copy === undefined ? undefined : positions.get(copy);
}

export function checkpointBatches<I, O>(
  mix: Mixer<I, O>,
  live: Subject<unknown>,
  copy: Subject<unknown>,
): void {
  const log = mix.stepBatches?.get(live)?.at(-1);
  const order = log?.cursor ?? 0;
  if (log !== undefined) log.checkpoint = order;
  positions.set(copy, order);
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
    const order = (log?.cursor ?? 0) + 1;
    log = {
      since: held.since,
      rebuilt: held.rebuilt,
      seq: mix.seq,
      covered: held.ticks,
      head: 0,
      rows: [],
      order,
      cursor: order,
    };
    // No frame lands between rebuilds in the same frame. Keep an earlier generation only
    // if a checkpoint still holds it.
    const previous = logs.at(-1);
    if (previous?.seq === log.seq && !held.snaps?.some((snap) => matches(previous, snap.held)))
      logs[logs.length - 1] = log;
    else logs.push(log);
  }

  // A new generation makes earlier ones irrelevant once every retained copy is newer.
  const first = held.snaps?.[0];
  const oldest = first?.seq ?? Number.NEGATIVE_INFINITY;
  const position = batchPosition(first?.held);
  while (logs.length > 1 && (logs[1] as StepBatches).seq < oldest) logs.shift();
  if (logs.length > 1) trimGenerations(mix, held, logs);
  const { rows } = log;
  while (log.head < rows.length && byPosition(rows, log.head, oldest, position)) {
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
    (rows[prev + Batch.Order] as number) > (log.checkpoint ?? 0) &&
    rows[prev + Batch.Seq] === mix.seq &&
    rows[prev + Batch.At] === mix.sampled &&
    rows[prev + Batch.Reduced] === 0 &&
    rows[prev + Batch.Last] === first - 1 &&
    rows[prev + Batch.Weight] === weight
  )
    rows[prev + Batch.Last] = last;
  else rows.push(mix.seq, mix.sampled, first, last, weight, reduced, stamp, ++log.cursor);
}

interface PackedGeneration {
  since: number;
  rebuilt: number;
  seq: number;
  covered: number;
  rows: number[];
  order?: number;
}

/** Version 1 pages kept only triples of frame, time and ending tick. */
export interface PackedBatches {
  covered: number;
  rows: number[];
  version?: 2 | 3;
  seq?: number;
  order?: number;
  position?: number;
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
  next?: Subject<unknown>,
): PackedBatches | undefined {
  const logs = mix.stepBatches?.get(live);
  if (logs === undefined) return undefined;
  const own = generation(logs, copy);
  const position = batchPosition(copy);
  const end = batchPosition(next);
  const other: PackedGeneration[] = [];
  for (const log of logs)
    if (
      log !== own &&
      log.seq <= to &&
      (position === undefined || log.order === 0
        ? log.seq >= seq
        : log.order > position && (end === undefined || log.order <= end))
    )
      other.push({
        since: log.since,
        rebuilt: log.rebuilt,
        seq: log.seq,
        order: log.order,
        covered: log.covered,
        rows: between(log, seq - 1, to, position, end),
      });
  const known = own !== undefined && (live === copy || own.covered <= copy.ticks);
  if (!known && other.length === 0) return undefined;
  return {
    version: 3,
    covered: known && live === copy ? own.covered : copy.ticks,
    rows: known ? between(own, seq, to, position, end) : [],
    seq: known ? own.seq : undefined,
    order: known ? own.order : undefined,
    position,
    ...(other.length === 0 ? {} : { other }),
  };
}

function byPosition(
  rows: readonly number[],
  i: number,
  seq: number,
  order: number | undefined,
): boolean {
  const recorded = rows[i + Batch.Order] as number;
  return order === undefined || recorded === 0
    ? (rows[i + Batch.Seq] as number) <= seq
    : recorded <= order;
}

function between(
  log: StepBatches,
  seq: number,
  to: number,
  fromOrder?: number,
  toOrder?: number,
): number[] {
  const { rows } = log;
  let first = log.head;
  while (first < rows.length && byPosition(rows, first, seq, fromOrder)) first += BATCH_WIDTH;
  let end = first;
  while (end < rows.length && byPosition(rows, end, to, toOrder)) end += BATCH_WIDTH;
  return rows.slice(first, end);
}

function readRows(rows: readonly number[], version: PackedBatches['version']): number[] {
  if (version === 3) return rows.slice();
  const expanded: number[] = [];
  if (version === 2) {
    for (let i = 0; i < rows.length; i += 6) {
      const stamp = rows[i + Batch.Reduced] === 2 ? rows[i + Batch.First] : rows[i + Batch.At];
      expanded.push(...rows.slice(i, i + 6), stamp as number, 0);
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
        0,
      );
  return expanded;
}

function inOrder(a: StepBatches, b: StepBatches): number {
  return a.seq - b.seq || a.order - b.order;
}

export function unpackBatches<I, O>(
  mix: Mixer<I, O>,
  held: Subject<unknown>,
  packed: PackedBatches,
): void {
  const { covered, rows, version, seq, order = 0, position, other } = packed;
  const logs: StepBatches[] = [];
  if (version === undefined || seq !== undefined) {
    const expanded = readRows(rows, version);
    logs.push({
      since: held.since,
      rebuilt: held.rebuilt,
      weight: null,
      covered,
      head: 0,
      seq: seq ?? Number.NEGATIVE_INFINITY,
      order,
      cursor: Math.max(order, position ?? 0, expanded.at(-1) ?? 0),
      checkpoint: position,
      rows: expanded,
    });
  }
  for (const generation of other ?? []) {
    const expanded = readRows(generation.rows, version);
    const order = generation.order ?? 0;
    logs.push({
      ...generation,
      head: 0,
      order,
      cursor: Math.max(order, expanded.at(-1) ?? 0),
      rows: expanded,
    });
  }
  if (position !== undefined) positions.set(held, position);
  logs.sort(inOrder);
  mix.stepBatches ??= new WeakMap();
  mix.stepBatches.set(held, logs);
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
      const order = log.rows[log.head + Batch.Order];
      log.rows = between(
        paged,
        Number.NEGATIVE_INFINITY,
        first - 1,
        undefined,
        order === undefined || order === 0 ? undefined : order - 1,
      ).concat(log.rows.slice(log.head));
      log.head = 0;
      log.covered = Math.min(log.covered, covered);
      log.seq = Math.min(log.seq, paged.seq);
      log.cursor = Math.max(log.cursor, paged.cursor);
      if (log.weight !== paged.weight) log.weight = null;
    }
  }
  if (logs.length > 0) {
    logs.sort(inOrder);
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
