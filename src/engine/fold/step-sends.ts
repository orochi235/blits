import type { Frames } from '../history/frames.js';
import { type LivesLog, pageSent } from '../history/sent-pages.js';
import type { Mixer } from '../mix/mixer.js';
import type { Subject } from '../subject/subject.js';
import type { Voice } from '../voice/voice.js';

interface Rebuild {
  seq: number;
  at: number;
  /** As `rebuildMark` gives it; absent from a store written before it was kept. */
  n?: number;
}

/** What a log holds in place of a count for a rebuild made when its voice's `rebuilds` stood at this. */
export const rebuildMark = (rebuilds: number): number => -1 - rebuilds;

/** Whether a logged count stands for a rebuild: a `rebuildMark`, or 0 from an older store. */
export const isRebuild = (n: number | undefined): boolean => n !== undefined && n <= 0;

/**
 * Count triples with the last rebuild before their retained entries, and what the transport's
 * `Frames.cuts` stood at when they were last looked through for frames it cut.
 */
export type SendLog = LivesLog & {
  priorRebuild?: Rebuild;
  cuts?: number;
  first?: number;
  /** Last step reached by a frame-based read, keyed by the delivering frame. */
  through?: Map<number, number>;
};

/** Archived counts carry their rebuild even when the store returns only this frame. */
export interface SentCount {
  n: number;
  rebuilt?: Rebuild;
  through?: number;
}

interface SentRow {
  seq: number;
  at: number;
  count: SentCount;
}

/** The entries `from` up to `to` as a store keeps them, each with the last rebuild by then. */
export function sentRows(
  log: SendLog,
  from: number,
  to: number,
  only?: readonly number[],
): SentRow[] {
  const out: SentRow[] = [];
  const head = log[0] === -1 ? 3 : 0;
  const before = lastRebuild(log, head, from);
  let rebuilt = before < head ? log.priorRebuild : rebuildAt(log, before);
  let pick = 0;
  for (let i = from; i < to; i += 3) {
    const seq = log[i] as number;
    const at = log[i + 1] as number;
    const n = log[i + 2] as number;
    if (isRebuild(n)) rebuilt = { seq, at, n };
    if (only !== undefined && only[pick] !== i) continue;
    pick++;
    if (log.partial?.has(seq)) continue;
    const through = isRebuild(n) ? undefined : log.through?.get(seq);
    out.push({
      seq,
      at,
      count: { n: isRebuild(n) || through !== undefined ? 0 : n, rebuilt, through },
    });
  }
  return out;
}

/**
 * Notes that a record's step `n` sent in this frame, letting go of frames memory no longer reaches,
 * which a history store is given. A rebuild logs the count it has sent again up to, `restored`, in the
 * same call, so no page is written between them; `through` is how far a frame-based read stepped.
 */
export function logSend<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  n: number,
  restored = 0,
  through?: number,
): void {
  mix.sends ??= new WeakMap();
  let log = mix.sends.get(held);
  if (log === undefined) {
    log = [];
    mix.sends.set(held, log);
  }
  const seq = mix.transport.seq;
  log.partial?.delete(seq);
  // A frame holds at most its last rebuild, which a seek reads, and then one count.
  if (isRebuild(n)) log.through?.delete(seq);
  if (through !== undefined) {
    log.through ??= new Map();
    log.through.set(seq, through);
  }
  if (isRebuild(n)) {
    while (log.length > 0 && log[log.length - 3] === seq) log.length -= 3;
  } else if (log.length > 0 && log[log.length - 3] === seq && !isRebuild(log[log.length - 1])) {
    log[log.length - 1] = n;
    return;
  }
  const at = mix.transport.now;
  log.push(seq, at, n);
  if (restored > 0) log.push(seq, at, restored);
  trimSendLog(mix, voice, subject, held, log);
}

/**
 * Keeps of the active record’s send history what a seek to a frame the transport holds reads: the
 * last frame logged by then. The entries’ frame numbers decide it. Their transport times are kept for paging.
 */
export function trimSendLog<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  log: SendLog,
): void {
  const head = log[0] === -1 ? 3 : 0;
  if (log.length - head <= 3) return;
  const frames = mix.transport.frames;
  const first = frames.first;
  if (first === undefined || (log.cuts === frames.cuts && log.first === first.seq)) return;
  // The frames before the last by the oldest held give way to a mark, frame -1 and then the first
  // frame it sent in, before which it had sent nothing, and between which and the frames kept its
  // count is not known but to a store, which `prepare` loads back.
  let cut = head;
  for (let i = head + 3; i < log.length && (log[i] as number) <= first.seq; i += 3)
    if (log[i] !== log[cut]) cut = i;
  // Frames leave from the middle only while a clock is held, so the rest is looked through only then.
  const looked = (log.cuts ?? 0) === frames.cuts;
  const gone = looked ? NONE : unread(frames, log, cut);
  if (cut > head || gone.length > 0) {
    if (mix.transport.pager !== null) {
      const out = sentRows(log, head, cut);
      const from = gone[0];
      if (from !== undefined)
        for (const row of sentRows(log, from, (gone[gone.length - 1] as number) + 3, gone))
          out.push(row);
      pageSent(mix, voice, subject, held, log, out, countOf, mix.transport.memoryFrom());
    }
    if (log.through !== undefined) {
      for (let i = head; i < cut; i += 3) log.through.delete(log[i] as number);
      for (const i of gone) log.through.delete(log[i] as number);
    }
    if (gone.length > 0) {
      let to = gone[0] as number;
      let next = 0;
      for (let i = to; i < log.length; i += 3)
        if (i === gone[next]) {
          log.partial?.delete(log[i] as number);
          next++;
        } else {
          log.copyWithin(to, i, i + 3);
          to += 3;
        }
      log.length = to;
    }
    if (cut > head) {
      const reset = lastRebuild(log, head, cut);
      if (reset >= head) log.priorRebuild = rebuildAt(log, reset);
      if (log.partial !== undefined)
        for (let i = head; i < cut; i += 3) log.partial.delete(log[i] as number);
      log.splice(0, cut, -1, head === 3 ? (log[1] as number) : (log[0] as number), Number.NaN);
    }
  }
  // Noted once a store has taken them, so a page that threw is tried again.
  log.cuts = frames.cuts;
  log.first = first.seq;
}

const NONE: readonly number[] = [];

const countOf = (row: SentRow): SentCount => row.count;

/**
 * The entries from `from` on, oldest first, of the frames no seek reads: none the transport holds
 * lies between each and the next logged. The newest stays, and so does the last that rebuilt before a
 * frame kept that did not, which `putBack` looks back for. Each goes or stays whole, as a store
 * keeps one row a frame.
 */
function unread(frames: Frames, log: readonly number[], from: number): readonly number[] {
  const gone: number[] = [];
  let next = Number.POSITIVE_INFINITY;
  let wanted = false;
  for (let end = log.length - 3; end >= from; ) {
    const start = frameStart(log, from, end);
    const seq = log[start] as number;
    const rebuilt = isRebuild(log[start + 2]);
    if (next === Number.POSITIVE_INFINITY || frames.landsBetween(seq, next)) wanted = !rebuilt;
    else if (wanted && rebuilt) wanted = false;
    else for (let i = end; i >= start; i -= 3) gone.push(i);
    next = seq;
    end = start - 3;
  }
  return gone.reverse();
}

/** Where the entries of the frame that entry `i` belongs to begin, no earlier than `from`. */
function frameStart(log: readonly number[], from: number, i: number): number {
  let start = i;
  while (start > from && log[start - 3] === log[i]) start -= 3;
  return start;
}

function rebuildAt(log: readonly number[], i: number): Rebuild {
  return { seq: log[i] as number, at: log[i + 1] as number, n: log[i + 2] as number };
}

function lastRebuild(log: readonly number[], from: number, to: number): number {
  let i = to - 3;
  while (i >= from && !isRebuild(log[i + 2])) i -= 3;
  return i;
}
