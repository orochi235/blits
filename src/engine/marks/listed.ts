import type { MarkName, Paged } from '../../types.js';
import { HistoryMiss } from '../history/paging.js';
import { lastIndex } from '../history/sorted.js';
import { defaults, type Mixer } from '../mix/mixer.js';
import type { Announced } from '../time/transport/announce.js';
import type { Listed } from '../time/transport/book-items.js';
import { begunOffset } from '../time/transport/drive.js';
import type { Transport } from '../time/transport/transport.js';
import { timeRounding } from '../trace/trace-time.js';
import type { Voice } from '../voice/voice.js';
import { listedMarkOf, listedVoice, voiceMarks } from './marks.js';
import { announcedAt, type Reach, reachOf, stampOf } from './stamp.js';

/** Every mark between two host timestamps, earliest first, with the order that tells each apart. */
export function listed<I, O>(
  mix: Mixer<I, O>,
  from: number,
  to: number,
  booking = false,
): Listed[] {
  const out = marksOf(mix, from, to);
  const clock = mix.clock;
  for (const a of announcedMarks(clock, mix.transport, from, to, mix.slot, booking))
    if (sees(mix, a)) out.push(a.listed);
  return sorted(out);
}

/** Whether `mix` sees a mark announced on `a`'s score from `a`'s slot. */
export function sees<I, O>(mix: Mixer<I, O>, a: Pick<Announced, 'score' | 'slot'>): boolean {
  return a.slot === mix.slot || (a.score !== undefined && mix.clock.keeps(a));
}

/** Every mark of every mix on a transport and every one announced on it, earliest first. */
export function listedAll(transport: Transport, from: number, to: number): Listed[] {
  const out: Listed[] = [];
  // One at a time: a spread of a mix's marks can pass the engine's limit on arguments.
  for (const m of transport.members) for (const k of marksOf(m, from, to)) out.push(k);
  for (const a of announcedMarks(transport, transport, from, to))
    if (transport.keeps(a)) out.push(a.listed);
  return sorted(out);
}

function sorted(out: Listed[]): Listed[] {
  return out.sort((a, b) => a.timestamp - b.timestamp || a.order - b.order);
}

/** The marks announced on a transport, or on a dropped mix's stopped copy of one, `live`. */
function announcedMarks(
  transport: Transport,
  live: Transport,
  from: number,
  to: number,
  slot?: number,
  booking = false,
): { score: string | undefined; slot: number; listed: Listed }[] {
  const out: { score: string | undefined; slot: number; listed: Listed }[] = [];
  // The pager holds marks until bookers have seen them. An already archived mark belongs to
  // history queries, whose requested window can require loading it back.
  const marks = booking ? transport.announced : announcements(transport, live, from, to, slot);
  for (const a of marks) {
    const timestamp = announcedAt(transport, a.at);
    if (timestamp >= from && timestamp <= to)
      out.push({ score: a.score, slot: a.slot, listed: listedAnnounced(a, timestamp) });
  }
  return out;
}

/** An announced mark at a host timestamp, as `marks` lists it. */
export function listedAnnounced(a: Announced, timestamp: number): Listed {
  return {
    timestamp,
    mark: undefined,
    voice: undefined,
    score: a.score,
    name: a.name,
    tags: a.tags,
    track: undefined,
    mix: a.mix,
    order: a.order,
  };
}

function announcements(
  transport: Transport,
  live: Transport,
  from: number,
  to: number,
  slot: number | undefined,
): readonly Announced[] {
  const { pager } = live;
  if (pager === null || to < from) return transport.announced;
  // Under a drive a mark goes by either of two offsets, so the search covers the window by both, and
  // what taking an offset off can round away. Each it finds is then held to the timestamp it is listed at.
  const { offset } = transport;
  const begun = begunOffset(transport);
  const most = Math.max(offset, begun);
  const least = Math.min(offset, begun);
  const lo = from - most - timeRounding(from, most);
  const hi = to - least + timeRounding(to, least);
  let missing = Number.POSITIVE_INFINITY;
  for (const [scope, bySlot] of Object.entries(pager.markGaps)) {
    for (const [origin, gone] of bySlot) {
      const visible =
        scope === 'own' && slot !== undefined
          ? origin === slot
          : origin < 0 || transport.holds(origin);
      if (!visible) continue;
      for (let i = lastIndex(gone, lo, false) + 1; i < gone.length; i++) {
        const { at, time, order } = gone[i] as (typeof gone)[number];
        if (at > hi) break;
        const timestamp = announcedAt(transport, at);
        if (timestamp < from || timestamp > to) continue;
        if (time < missing && transport.lacks(order)) missing = time;
      }
    }
  }
  if (missing === Number.POSITIVE_INFINITY) return resident(transport, live);
  const loaded = pager.loaded;
  if (loaded === null) throw new HistoryMiss('', 'mark', missing);
  return withLoaded(transport, live, loaded.records);
}

/**
 * The announced marks memory holds for a transport or a stopped copy of one, `live`. A seek puts what
 * the store had back into the transport's memory, not the copy's, so the copy finds there what it heard.
 */
function resident(transport: Transport, live: Transport): readonly Announced[] {
  if (transport === live || !transport.stored?.size) return transport.announced;
  const back = live.announced.filter((a) => transport.lacks(a.order));
  return back.length === 0 ? transport.announced : [...transport.announced, ...back];
}

/**
 * The announced marks memory holds for a transport or a stopped copy of one, `live`, and those among
 * the `records` a `prepare` loaded that it heard.
 */
export function withLoaded(
  transport: Transport,
  live: Transport,
  records: readonly Paged[],
): readonly Announced[] {
  // Every announcement has a distinct store key. Any prepared slice includes its latest row.
  const marks = new Map(resident(transport, live).map((a) => [a.order, a]));
  for (const r of records) {
    if (r.stream !== 'mark') continue;
    const mark = r.data as Announced;
    if (!marks.has(mark.order) && transport.lacks(mark.order)) marks.set(mark.order, mark);
  }
  return [...marks.values()];
}

/**
 * The marks of `mix`'s voices between two host timestamps: searched in its mark index, at a cost
 * that grows with what lies between them, or found by visiting every voice where the index cannot
 * answer (a projection, a mix clock that can run back).
 */
function marksOf<I, O>(mix: Mixer<I, O>, from: number, to: number): Listed[] {
  if (mix.projecting || mix.walkAll) return visited(mix, from, to);
  const out: Listed[] = [];
  if (!mix.markIx.query(mix, from, to, out)) return visited(mix, from, to);
  if (defaults.checkMarks) checkIndexed(mix, out, visited(mix, from, to));
  return out;
}

/** Throws where the index and a visit to every voice disagree, for the suite. */
function checkIndexed<I, O>(mix: Mixer<I, O>, indexed: Listed[], all: Listed[]): void {
  const key = (m: Listed) => `${m.timestamp} ${m.voice} ${m.mark}`;
  const a = sorted([...indexed])
    .map(key)
    .join('\n');
  const b = sorted([...all])
    .map(key)
    .join('\n');
  if (a !== b)
    throw new Error(
      `blits: ${mix.name ?? 'a mix'}'s mark index answered\n${a}\nwhere its voices list\n${b}`,
    );
}

/** Every voice's marks in the window, by visiting each. */
function visited<I, O>(mix: Mixer<I, O>, from: number, to: number): Listed[] {
  const out: Listed[] = [];
  const reach = reachOf(mix);
  for (const voice of [...mix.cued, ...mix.gone]) {
    for (const mark of voiceMarks) listOne(mix, voice, mark, reach, from, to, out);
    const inner = voice.spec.marks;
    if (inner !== undefined)
      for (const mark of Object.keys(inner)) listOne(mix, voice, mark, reach, from, to, out);
  }
  return out;
}

function listOne<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  mark: MarkName,
  reach: Reach | null,
  from: number,
  to: number,
  out: Listed[],
): void {
  const m = listedMarkOf(mix, voice, mark);
  if (m === undefined) return;
  // The window is held to the very timestamp given out: less the offset, it could round out of one that ends at it.
  const timestamp = stampOf(mix, m, reach);
  if (timestamp < from || timestamp > to || timestamp === Number.POSITIVE_INFINITY) return;
  out.push(listedVoice(mix, voice, mark, timestamp));
}
