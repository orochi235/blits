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

/** Count triples with the last rebuild before their retained entries. */
export type SendLog = LivesLog & { priorRebuild?: Rebuild; heldThrough?: number };

/** Archived counts carry their rebuild even when the store returns only this frame. */
export interface SentCount {
  n: number;
  rebuilt?: Rebuild;
}

interface SentRow {
  seq: number;
  at: number;
  count: SentCount;
}

/** The entries `from` up to `to` as a store keeps them, each with the last rebuild by then. */
export function sentRows(log: SendLog, from: number, to: number): SentRow[] {
  const out: SentRow[] = [];
  const head = log[0] === -1 ? 3 : 0;
  const before = lastRebuild(log, head, from);
  let rebuilt = before < head ? log.priorRebuild : rebuildAt(log, before);
  for (let i = from; i < to; i += 3) {
    const seq = log[i] as number;
    const at = log[i + 1] as number;
    const n = log[i + 2] as number;
    if (isRebuild(n)) rebuilt = { seq, at, n };
    out.push({ seq, at, count: { n: isRebuild(n) ? 0 : n, rebuilt } });
  }
  return out;
}

/**
 * Notes that a record's step `n` sent in this frame, letting go of frames memory no longer reaches,
 * which a history store is given.
 */
export function logSend<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  n: number,
): void {
  mix.sends ??= new WeakMap();
  let log = mix.sends.get(held);
  if (log === undefined) {
    log = [];
    mix.sends.set(held, log);
  }
  const seq = mix.transport.seq;
  // A frame holds at most its last rebuild, which a seek reads, and then one count.
  if (isRebuild(n)) while (log.length > 0 && log[log.length - 3] === seq) log.length -= 3;
  else if (log.length > 0 && log[log.length - 3] === seq && !isRebuild(log[log.length - 1])) {
    log[log.length - 1] = n;
    return;
  }
  log.push(seq, mix.sampled, n);
  trimSendLog(mix, voice, subject, held, log);
}

/** Keeps the active record’s send history within the same reach as the transport. */
export function trimSendLog<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  log: SendLog,
): void {
  const head = log[0] === -1 ? 3 : 0;
  if (log.length - head <= 3) return;
  if (log[log.length - 2] === mix.sampled) trimHeldFrames(mix, voice, subject, held, log, head);
  // The latest frame before memory's reach stays, for a seek to a frame between it and the next;
  // those before it give way to a mark, frame -1 and then the first frame it sent in, before which
  // it had sent nothing, and between which and the frames kept its count is not known but to a
  // store, which `prepare` loads back.
  const reach = mix.transport.memoryFrom();
  if ((log[head + 4] as number) >= reach) return;
  let cut = head;
  while (log.length - cut > 3 && (log[cut + 4] as number) < reach) cut += 3;
  while (cut > head && log[cut - 3] === log[cut]) cut -= 3;
  if (cut === head) return;
  if (mix.transport.pager !== null)
    pageSent(mix, voice, subject, held, log, sentRows(log, head, cut), countOf, reach);
  const reset = lastRebuild(log, head, cut);
  if (reset >= head) log.priorRebuild = rebuildAt(log, reset);
  log.splice(0, cut, -1, head === 3 ? (log[1] as number) : (log[0] as number), Number.NaN);
}

const countOf = (row: SentRow): SentCount => row.count;

/**
 * Lets go of the frames at a time the mix was paused that came before the frames memory still holds
 * there, keeping the last of them, which a seek to the first frame held reads its count from, and
 * the one that last rebuilt. Each goes or stays whole, as a store keeps one row a frame.
 */
function trimHeldFrames<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  log: SendLog,
  head: number,
): void {
  const first = mix.transport.frames.firstAt(mix.sampled);
  if (first === undefined || log.heldThrough === first.seq) return;
  let end = log.length - 3;
  while (end >= head && log[end + 1] === mix.sampled && (log[end] as number) >= first.seq) end -= 3;
  if (end >= head && log[end + 1] === mix.sampled) {
    end = frameStart(log, head, end);
    let start = end;
    while (start > head && log[start - 2] === mix.sampled) start -= 3;
    if (start < end) {
      const rebuild = lastRebuild(log, start, end);
      const kept = rebuild < start ? end : frameStart(log, start, rebuild);
      let after = kept;
      while (after < end && log[after] === log[kept]) after += 3;
      if (mix.transport.pager !== null) {
        const out = [...sentRows(log, start, kept), ...sentRows(log, after, end)];
        pageSent(mix, voice, subject, held, log, out, countOf, mix.transport.memoryFrom());
      }
      log.splice(after, end - after);
      log.splice(start, kept - start);
    }
  }
  // Noted once a store has taken them, so a page that threw is tried again.
  log.heldThrough = first.seq;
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
