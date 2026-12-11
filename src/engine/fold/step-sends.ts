import { type LivesLog, pageSent } from '../history/sent-pages.js';
import type { Mixer } from '../mix/mixer.js';
import type { Subject } from '../subject/subject.js';
import type { Voice } from '../voice/voice.js';

interface Rebuild {
  seq: number;
  at: number;
}

/** Count triples with the last rebuild before their retained entries. */
export type SendLog = LivesLog & { priorRebuild?: Rebuild };

/** Archived counts carry their rebuild even when the store returns only this frame. */
export interface SentCount {
  n: number;
  rebuilt?: Rebuild;
}

export function sentRows(log: SendLog, from: number, to: number) {
  const out: { seq: number; at: number; count: SentCount }[] = [];
  let rebuilt = log.priorRebuild;
  for (let i = from; i < to; i += 3) {
    const seq = log[i] as number;
    const at = log[i + 1] as number;
    const n = log[i + 2] as number;
    if (n === 0) rebuilt = { seq, at };
    out.push({ seq, at, count: { n, rebuilt } });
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
  // A rebuild stands as its own entry, a count of 0, which a seek reads.
  if (log.length > 0 && log[log.length - 3] === seq && n !== 0 && log[log.length - 1] !== 0) {
    log[log.length - 1] = n;
    return;
  }
  log.push(seq, mix.sampled, n);
  trimHeldFrames(log, mix);
  // The latest frame before memory's reach stays, for a seek to a frame between it and the next;
  // those before it give way to a mark, frame -1 and then the first frame it sent in, before which
  // it had sent nothing, and between which and the frames kept its count is not known but to a
  // store, which `prepare` loads back.
  const reach = mix.transport.memoryFrom();
  const head = log[0] === -1 ? 3 : 0;
  let cut = head;
  while (log.length - cut > 3 && (log[cut + 4] as number) < reach) cut += 3;
  while (cut > head && log[cut - 3] === log[cut]) cut -= 3;
  if (cut === head) return;
  if (mix.transport.pager !== null) {
    const out = sentRows(log, head, cut);
    pageSent(mix, voice, subject, held, log, out, (e) => e.count, reach);
  }
  const reset = lastRebuild(log, head, cut);
  if (reset >= head) log.priorRebuild = { seq: log[reset] as number, at: log[reset + 1] as number };
  log.splice(0, cut, -1, head === 3 ? (log[1] as number) : (log[0] as number), Number.NaN);
}

/** Keeps the final seed before the surviving frames at a time the mix was paused. */
function trimHeldFrames<I, O>(log: number[], mix: Mixer<I, O>): void {
  const first = mix.transport.frames.firstAt(mix.sampled);
  if (first === undefined) return;
  const head = log[0] === -1 ? 3 : 0;
  let i = log.length - 3;
  while (i >= head && log[i + 1] === mix.sampled && (log[i] as number) >= first.seq) i -= 3;
  if (i < head || log[i + 1] !== mix.sampled) return;
  const seed = log[i] as number;
  while (i > head && log[i - 3] === seed) i -= 3;
  let before = i;
  while (before > head && log[before - 2] === mix.sampled) before -= 3;
  if (before < i) {
    const rebuild = lastRebuild(log, before, i);
    if (rebuild < before) log.splice(before, i - before);
    else log.splice(before, i - before, log[rebuild] as number, log[rebuild + 1] as number, 0);
  }
}

function lastRebuild(log: readonly number[], from: number, to: number): number {
  let i = to - 3;
  while (i >= from && log[i + 2] !== 0) i -= 3;
  return i;
}
