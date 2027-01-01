import type { Paged } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import type { Subject } from '../subject/subject.js';
import type { Voice } from '../voice/voice.js';
import { type Life, putLife } from './page-records.js';
import { page, pageOut } from './paging.js';

/** A record's send counts, with the rows other lives of its subject paged for frames it still holds. */
export type LivesLog = number[] & {
  lives?: Map<number, Life[]>;
  /** Rebuilds known only from another frame’s metadata, without their own send counts. */
  partial?: Set<number>;
};

/**
 * Updates shared counts only once the archive has accepted all that pages with them, so a page
 * that fails partway is assembled the same when it is tried again.
 */
export class SentPages {
  private readonly staged = new Map<LivesLog, Map<number, Life[] | undefined>>();

  get(log: LivesLog, seq: number): Life[] | undefined {
    const staged = this.staged.get(log);
    return staged?.has(seq) ? staged.get(seq) : log.lives?.get(seq);
  }

  /** The lives `log` carries for a frame, with `life` among them once. */
  with(log: LivesLog, seq: number, life: Life): Life[] {
    const lives = [...(this.get(log, seq) ?? [])];
    putLife(lives, life);
    return lives;
  }

  set(log: LivesLog, seq: number, value: Life[] | undefined): void {
    let rows = this.staged.get(log);
    if (rows === undefined) {
      rows = new Map();
      this.staged.set(log, rows);
    }
    rows.set(seq, value);
  }

  commit(): void {
    for (const [log, rows] of this.staged) {
      for (const [seq, lives] of rows) {
        if (lives === undefined) log.lives?.delete(seq);
        else {
          log.lives ??= new Map();
          log.lives.set(seq, lives);
        }
      }
    }
    this.staged.clear();
  }
}

/**
 * Pages one subject life's send counts. A frame two lives of one subject sent in has one store
 * key, and they page at different times, so each row carries every life paged for that frame so
 * far, and leaves its own on the other lives still holding the frame, for their rows to carry.
 */
export function pageSent<I, O, E extends { at: number; seq: number }>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  log: LivesLog,
  rows: readonly E[],
  data: (e: E) => unknown,
  reach: number,
  batch?: { collect: (r: Paged) => void; sent: SentPages },
): void {
  const records: Paged[] = [];
  const key = mix.keys?.key(subject);
  pageOut(mix, 'sent', voice.id, key, rows, data, reach, held.lifeOrder, (r) => records.push(r));
  if (records.length === 0) return;
  const others = otherLogs(mix, voice, subject, held);
  const sent = batch?.sent ?? new SentPages();
  const out = records.map((r) => {
    const own = { at: r.at, data: r.data };
    for (const other of others)
      if (holds(other, r.seq)) sent.set(other, r.seq, sent.with(other, r.seq, own));
    if (sent.get(log, r.seq) === undefined) return r;
    const lives = sent.with(log, r.seq, own);
    sent.set(log, r.seq, undefined);
    return { ...r, data: { lives } };
  });
  if (batch === undefined) {
    page(mix.transport, out, reach);
    sent.commit();
  } else for (const r of out) batch.collect(r);
}

function otherLogs<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
): LivesLog[] {
  const out: LivesLog[] = [];
  const add = (h: Subject<unknown> | null | undefined) => {
    const log = h == null || h === held ? undefined : mix.sends?.get(h);
    if (log !== undefined) out.push(log);
  };
  add(voice.subjects.get(subject));
  for (const e of voice.left?.of(subject) ?? []) add(e.held);
  return out;
}

/** Whether a send log still holds a frame's count, which it pages later. */
function holds(log: LivesLog, seq: number): boolean {
  if (log.partial?.has(seq)) return false;
  for (let i = log[0] === -1 ? 3 : 0; i < log.length; i += 3) if (log[i] === seq) return true;
  return false;
}
