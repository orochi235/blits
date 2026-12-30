import type { HistoryStore, Paged, PagedStream } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import { earliestSampleSince, sampleOf } from '../time/grid.js';
import { nextPicks } from '../time/resolve.js';
import { type Announced, bookingWindow } from '../time/transport/announce.js';
import { markAt } from '../time/transport/pace.js';
import type { Frame, Transport } from '../time/transport/transport.js';
import { SUBJECT_HOST } from './host-touches.js';
import type { PackedRecord } from './pack.js';
import { lifeData } from './page-records.js';
import { endMarks } from './paged-marks.js';
import { ArchivePoses } from './pose-archive.js';
import { lastIndex } from './sorted.js';

export {
  GONE,
  isObjectSubject,
  type Key,
  Keys,
  lifeData,
  objectPage,
  PagedLives,
  pagedLives,
  pageOrder,
} from './page-records.js';

import type { Key } from './page-records.js';

/**
 * A `seek` or `project` reached past memory into records `prepare` had not loaded. Thrown before
 * anything moves, so a restore is never partial: `await prepare(at)` and ask again.
 *
 * @category mix
 */
export class HistoryMiss extends Error {
  constructor(
    /** The mix whose records were missing, by `name`. */
    readonly mix: string,
    readonly stream: string,
    /** The mix time asked for. */
    readonly at: number,
    readonly seq?: number,
  ) {
    super(
      seq !== undefined
        ? `blits: frame ${seq} reaches past memory into ${stream} records; await prepare({ frame: ${seq} }) first`
        : `blits: ${at} reaches past memory into ${stream} records of ${mix === '' ? 'the mix' : mix} that were not loaded; await prepare(${at}) first`,
    );
    this.name = 'HistoryMiss';
  }
}

/**
 * An announced mark let go of from memory: its host time, mix time, the frame it was announced in,
 * and the number that tells it apart.
 */
interface GoneMark {
  driveStart?: Announced['driveStart'];
  playedAt?: Announced['playedAt'];
  at: number;
  time: number;
  seq: number;
  order: number;
}

interface Prepared {
  t: number;
  /** The frame a numbered preparation asked for. */
  seq: number | undefined;
  now: number;
  u: number;
  records: Paged[];
  append(record: Paged): void;
}

function prepared(
  t: number,
  seq: number | undefined,
  now: number,
  u: number,
  records: Paged[],
): Prepared {
  let writes: Paged[] = [];
  return {
    t,
    seq,
    now,
    u,
    get records() {
      if (writes.length > 0) {
        records = merged(records, writes);
        writes = [];
      }
      return records;
    },
    set records(rows) {
      records = rows;
      writes = [];
    },
    append(record) {
      writes.push(record);
    },
  };
}

/** A transport's history store: what left memory, and what `prepare` loaded back. */
export class Pager {
  /**
   * What the last `prepare` loaded at mix time `now` and host time `u`, and every record paged since, until a seek or
   * read takes it, or more than memory's length of mix time or of host time passes.
   */
  loaded: Prepared | null = null;
  restoring = false;
  poses = new ArchivePoses();
  /** The latest record paged, which a miss names. */
  last: { mix: string; stream: PagedStream } | null = null;
  /** The latest numbered frame paged, including one at the time memory still reaches. */
  frame: { at: number; seq: number } | null = null;
  /** Collects writes that an asynchronous store snapshot might miss. */
  readonly pending = new Set<{
    records: Paged[];
    through: number;
    t: number;
    seq?: number;
    canceled: boolean;
  }>();
  order = 0;
  /** Announced marks paged but kept in memory, each the end of what some query could pick. */
  readonly marks = new WeakSet<Announced>();
  /** Same-frame announcements withdrawn by a seek the store can cut only by frame. */
  readonly withdrawn = new Map<number, number>();

  keepsRow(row: Paged): boolean {
    return row.stream !== 'mark' || this.withdrawn.get(row.subject as number) !== row.seq;
  }
  /**
   * The announced marks only the store has, by the slot that announced them, in order of host time:
   * those on a named score, and those only their own mix sees.
   */
  readonly markGaps = {
    scored: new Map<number, GoneMark[]>(),
    own: new Map<number, GoneMark[]>(),
  };

  constructor(readonly store: HistoryStore) {}
}

/**
 * Hands records leaving memory to the store, the last of any made in one frame, which is the one a
 * read finds. `reach` is how far back memory still reaches.
 */
export function pageOut<I, O, E extends { at: number; seq: number }>(
  mix: Mixer<I, O>,
  stream: PagedStream,
  voice: number | undefined,
  subject: Key,
  out: readonly E[],
  data: (e: E) => unknown,
  reach: number,
  order?: number,
  collect?: (r: Paged) => void,
  objectSubject = mix.keys?.weak(subject) === true,
): void {
  const pager = mix.transport.pager;
  if (pager === null || out.length === 0) return;
  const name = mix.name ?? '';
  const records: Paged[] = [];
  for (let from = 0; from < out.length; ) {
    let end = from + 1;
    const seq = (out[from] as E).seq;
    while (end < out.length && (out[end] as E).seq === seq) end++;
    const e = out[end - 1] as E;
    const payload = pageValue(stream, out, from, end, data);
    const r: Paged = {
      mix: name,
      stream,
      at: e.at,
      seq,
      data: objectSubject
        ? { order: order ?? 0, value: payload, objectSubject: true }
        : order === undefined
          ? payload
          : { order, value: payload },
    };
    if (voice !== undefined) r.voice = voice;
    if (subject !== undefined) r.subject = subject;
    records.push(r);
    from = end;
  }
  if (collect === undefined) page(mix.transport, records, reach);
  else for (const r of records) collect(r);
}

/** A store keeps one record per frame key. Pack the entries that convey separate events together. */
function pageValue<E>(
  stream: PagedStream,
  entries: readonly E[],
  from: number,
  end: number,
  data: (e: E) => unknown,
): unknown {
  const last = data(entries[end - 1] as E);
  if (stream === 'sent' && typeof last === 'number' && last > 0) {
    for (let i = end - 2; i >= from; i--) if (data(entries[i] as E) === 0) return [0, last];
  }
  if (stream === 'controls' && !(last as { sync?: boolean }).sync) {
    for (let i = end - 2; i >= from; i--) {
      const early = data(entries[i] as E) as { sync?: boolean };
      if (early.sync) return [early, last];
    }
  }
  return last;
}

/** Gives records to the store; memory now reaches back no further than `reach`. */
export function page(transport: Transport, records: Paged[], reach: number): void {
  const pager = transport.pager as Pager;
  pager.store.page(records);
  const loaded = pager.loaded;
  for (const r of records) {
    pager.poses.paged(r);
    loaded?.append(r);
    for (const pending of pager.pending) pending.records.push(r);
    if (r.stream === 'frame' && (pager.frame === null || r.seq > pager.frame.seq))
      pager.frame = { at: r.at, seq: r.seq };
  }
  const last = records[records.length - 1] as Paged;
  pager.last = { mix: last.mix, stream: last.stream };
  if (reach > transport.floor) transport.floor = reach;
}

function loadedExpired(transport: Transport, loaded: NonNullable<Pager['loaded']>): boolean {
  const ms = transport.history?.ms ?? 0;
  return Math.max(transport.now - loaded.now, transport.u - loaded.u) > ms;
}

function noteGone(
  pager: Pager,
  { score, slot, at, seq, order, driveStart, playedAt }: Announced,
  time: number,
): void {
  const bySlot = score === undefined ? pager.markGaps.own : pager.markGaps.scored;
  const list = bySlot.get(slot);
  const mark = { at, time, seq, order, driveStart, playedAt };
  if (list === undefined) bySlot.set(slot, [mark]);
  else list.splice(lastIndex(list, at, true) + 1, 0, mark);
}

/**
 * With a store, hands it what the transport itself keeps from before memory's reach: announced
 * marks, changes of its rate, and frames, the last at or before the reach staying.
 */
export function pageTransport(transport: Transport): void {
  const history = transport.history;
  const pager = transport.pager;
  if (history === undefined || pager === null) return;
  // While mix time is held the host clock still ages out the prepared copy.
  if (pager.loaded !== null && loadedExpired(transport, pager.loaded)) pager.loaded = null;
  const reach = transport.now - history.ms;
  const records: Paged[] = [];
  const frames = transport.frames.outgoing(reach);
  for (const f of frames)
    records.push({
      mix: '',
      stream: 'frame',
      at: f.at,
      seq: f.seq,
      data: { u: f.u, k: f.k, end: f.end, ...(f.passed === true && { passed: true }) },
    });
  const pace = transport.pace;
  const timeOf = (a: Announced) => markAt(pace, a, transport.u);
  // Whether that is its time for good, not a guess by a clock set since, the one then being paged.
  const timed = (a: Announced) =>
    a.t !== undefined || pace === null || pace.holds(a.placeAt ?? a.at);
  // One paged with a guess goes again once the clocks are back, now with its time.
  const isPaged = (a: Announced) => pager.marks.has(a) && (a.t !== undefined || !timed(a));
  const old = (a: Announced) => !(a.at > transport.u) && timeOf(a) < reach;
  let kept: Announced[] | undefined;
  const marked: Announced[] = [];
  const pruned: { a: Announced; time: number }[] = [];
  if (transport.announced.some((a) => old(a) && (frames.length > 0 || !isPaged(a)))) {
    const { from: bookFrom, through, before } = bookingWindow(transport);
    const first = transport.frames.at(reach) ?? transport.frames.first;
    const firstSeq = first?.seq ?? transport.seq;
    const samplingFloor = earliestSampleSince(transport.members, first?.at ?? reach, transport.now);
    const ends = endMarks(transport.announced, timeOf, firstSeq);
    // Placement and span floor queries can still use marks from before memory's reach.
    for (const m of transport.members) {
      if (m.anchored === 0 && m.owners === null) continue;
      const firstSample = sampleOf(m, first?.at ?? reach);
      for (const v of m.cued) nextPicks(m, v, reach, firstSeq, firstSample, timeOf, ends);
    }
    kept = [];
    for (const a of transport.announced) {
      const t = timeOf(a);
      if (a.at > transport.u || !(t < reach)) {
        kept.push(a);
        continue;
      }
      // Kept endpoints also have a fixed time. Their live copy can be unfrozen by a seek.
      const paged = isPaged(a);
      const saved = paged ? a : timed(a) ? { ...a, t } : { ...a };
      if (!paged)
        records.push({
          mix: '',
          stream: 'mark',
          subject: a.order,
          at: t,
          seq: a.seq,
          data: { ...saved, tags: [...saved.tags] },
        });
      if (
        ends.has(a) ||
        t >= samplingFloor ||
        a.at >= bookFrom ||
        a.at > through ||
        a.order >= before
      ) {
        marked.push(saved);
        kept.push(saved);
      } else {
        pruned.push({ a, time: t });
      }
    }
  }
  const paces = pace?.outgoing(reach) ?? [];
  const byFrame = new Map<number, typeof paces>();
  for (const c of paces) {
    const group = byFrame.get(c.seq);
    if (group === undefined) byFrame.set(c.seq, [c]);
    else group.push(c);
  }
  for (const [seq, clocks] of byFrame) {
    const first = clocks[0];
    if (first !== undefined)
      records.push({ mix: '', stream: 'pace', at: first.anchorElapsed, seq, data: clocks });
  }
  if (records.length === 0) return;
  page(transport, records, reach);
  if (frames.length > 0) transport.frames.shed(reach);
  if (paces.length > 0) pace?.shed(reach, paces.length);
  if (kept !== undefined) {
    for (const { a, time } of pruned) noteGone(pager, a, time);
    transport.announced = kept;
    for (const a of marked) pager.marks.add(a);
  }
}

/** The frame numbered `seq` where a seek or read to it needs nothing loaded, else undefined. */
export function residentFrame(transport: Transport, seq: number): Frame | undefined {
  const frame = transport.frames.numbered(seq);
  return frame !== undefined && transport.reaches(frame.at) ? frame : undefined;
}

/** Loads what a seek or read to `t` needs where it reaches past memory. */
export async function prepare(
  transport: Transport,
  to: number | { readonly frame: number },
): Promise<void> {
  const seq = typeof to === 'number' ? undefined : to.frame;
  if (typeof to !== 'number' && (!Number.isInteger(to.frame) || to.frame < 1))
    throw new RangeError(`blits: a frame is a number \`seq\` read, not ${to.frame}`);
  const frame = seq === undefined ? undefined : transport.frames.numbered(seq);
  const t = typeof to === 'number' ? to : (frame?.at ?? Number.NEGATIVE_INFINITY);
  if (Number.isNaN(t)) throw new RangeError('blits: prepare takes a mix time, not NaN');
  const pager = transport.pager;
  if (pager === null) return;
  // A bare time shared with a paged frame may mean that one; a number says which.
  if (
    seq === undefined
      ? transport.reaches(t) && (pager.frame === null || t > pager.frame.at)
      : residentFrame(transport, seq) !== undefined
  )
    return;
  const pending = {
    records: [] as Paged[],
    through: Number.POSITIVE_INFINITY,
    t,
    seq,
    canceled: false,
  };
  pager.pending.add(pending);
  try {
    let records = await pager.store.load(t, seq);
    if (pending.canceled) throw new HistoryMiss('', 'history', t, seq);
    if (alreadyLoaded(transport, pager.loaded, t, seq)) return;
    const since = scopedHistoryFrom(records, t, seq, pending.through);
    if (since !== undefined) {
      const interval = await pager.store.load(since);
      if (pending.canceled) throw new HistoryMiss('', 'history', t, seq);
      if (alreadyLoaded(transport, pager.loaded, t, seq)) return;
      // A load by time may leave out the record a frame bound named.
      records = seq === undefined ? interval : [...records, ...interval];
    }
    const rows = merged(
      records.filter((r) => r.seq <= pending.through && pager.keepsRow(r)),
      pending.records,
    );
    const at =
      seq === undefined || frame !== undefined
        ? t
        : (rows.find((r) => r.stream === 'frame' && r.mix === '' && r.seq === seq)?.at ?? t);
    pager.loaded = prepared(at, seq, transport.now, transport.u, rows);
  } finally {
    pager.pending.delete(pending);
  }
}

/** Whether an earlier or concurrent preparation already holds what one for `t`, or frame `seq`, needs. */
function alreadyLoaded(
  transport: Transport,
  loaded: Prepared | null,
  t: number,
  seq: number | undefined,
): boolean {
  return (
    loaded !== null &&
    loaded.t <= t &&
    (seq === undefined
      ? loaded.seq === undefined
      : loaded.seq !== undefined && loaded.seq <= seq) &&
    !loadedExpired(transport, loaded)
  );
}

/**
 * A minimal store may only give the latest scoped read. Find the oldest checkpoint any of
 * those subjects could step from, so the next load also gives changes after the checkpoint.
 * A numbered preparation picks its records by frame, as its load did. Undefined where the first load is enough.
 */
function scopedHistoryFrom(
  records: readonly Paged[],
  t: number,
  seq: number | undefined,
  through: number,
): number | undefined {
  const within = (r: Paged) => r.seq <= through && (seq === undefined ? r.at <= t : r.seq <= seq);
  const later = (a: Paged, b: Paged) =>
    seq === undefined && a.at !== b.at ? a.at > b.at : a.seq > b.seq;
  const key = (r: Paged) => JSON.stringify([r.mix, r.subject]);
  const subjects = new Map<string, { host: number; snaps: Map<number | undefined, Paged> }>();
  for (const r of records) {
    if (r.stream !== 'host' || r.voice !== SUBJECT_HOST || !within(r)) continue;
    const id = key(r);
    const subject = subjects.get(id);
    if (subject === undefined) subjects.set(id, { host: r.at, snaps: new Map() });
    else subject.host = Math.max(subject.host, r.at);
  }
  if (subjects.size === 0) return undefined;
  for (const r of records) {
    if (r.stream !== 'snap' || !within(r)) continue;
    const snaps = subjects.get(key(r))?.snaps;
    if (snaps === undefined) continue;
    const prev = snaps.get(r.voice);
    if (prev === undefined || later(r, prev)) snaps.set(r.voice, r);
  }
  let since: number | undefined;
  for (const { host, snaps } of subjects.values()) {
    if (snaps.size === 0) return -Infinity;
    for (const snap of snaps.values()) {
      const stepped = (lifeData(snap).data as PackedRecord).stepped;
      if (stepped < host || (seq !== undefined && stepped === host))
        since = Math.min(stepped, since ?? stepped);
    }
  }
  return since;
}

/** A store may include writes that arrived while it loaded. Keep one record per key and frame. */
function merged(records: readonly Paged[], pending: readonly Paged[]): Paged[] {
  const byKey = new Map<string, Paged>();
  for (const list of [records, pending])
    for (const r of list)
      byKey.set(JSON.stringify([r.mix, r.stream, r.voice, r.subject, r.seq]), r);
  return [...byKey.values()];
}
