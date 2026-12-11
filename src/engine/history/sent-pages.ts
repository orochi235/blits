import type { Paged } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import type { Subject } from '../subject/subject.js';
import type { Voice } from '../voice/voice.js';
import { page, pageOut } from './paging.js';

/** One life's entry in a frame's row, as `PagedLives` packs it. */
export interface Life {
  at: number;
  data: unknown;
}

/** A record's send counts, with the rows other lives of its subject paged for frames it still holds. */
export type LivesLog = number[] & { lives?: Map<number, Life[]> };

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
  collect?: (r: Paged) => void,
): void {
  const records: Paged[] = [];
  const key = mix.keys?.key(subject);
  pageOut(mix, 'sent', voice.id, key, rows, data, reach, held.lifeOrder, (r) => records.push(r));
  if (records.length === 0) return;
  const others = otherLogs(mix, voice, subject, held);
  const out = records.map((r) => {
    const own = { at: r.at, data: r.data };
    for (const other of others)
      if (holds(other, r.seq)) {
        other.lives ??= new Map();
        const list = other.lives.get(r.seq);
        if (list === undefined) other.lives.set(r.seq, [own]);
        else list.push(own);
      }
    const earlier = log.lives?.get(r.seq);
    if (earlier === undefined) return r;
    log.lives?.delete(r.seq);
    return { ...r, data: { lives: [...earlier, own] } };
  });
  if (collect === undefined) page(mix.transport, out, reach);
  else for (const r of out) collect(r);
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
function holds(log: readonly number[], seq: number): boolean {
  for (let i = log[0] === -1 ? 3 : 0; i < log.length; i += 3) if (log[i] === seq) return true;
  return false;
}
