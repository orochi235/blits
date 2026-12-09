import type { HistoryStore, Paged, PagedStream } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import type { Announced } from '../time/transport/announce.js';
import type { Transport } from '../time/transport/transport.js';
import { endMarks } from './paged-marks.js';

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

/** A transport's history store: what left memory, and what `prepare` loaded back. */
export class Pager {
  /**
   * What the last `prepare` loaded at mix time `now`, and every record paged since, until a seek or
   * read takes it, or memory's length of mix time passes.
   */
  loaded: { t: number; now: number; records: Paged[] } | null = null;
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
  markGap: { from: number; to: number; time: number } | null = null;

  constructor(readonly store: HistoryStore) {}
}

interface OrderedPage {
  order: number;
  value: unknown;
  objectSubject?: true;
}

function isOrdered(data: unknown): data is OrderedPage {
  return typeof data === 'object' && data !== null && 'order' in data && 'value' in data;
}

export function pageOrder(r: Paged): number {
  return isOrdered(r.data) ? r.data.order : 0;
}

export function lifeData(r: Paged): Paged {
  return isOrdered(r.data) ? { ...r, data: r.data.value } : r;
}

export function objectPage(record: Paged): boolean {
  return isOrdered(record.data) && record.data.objectSubject === true;
}

/** A subject's key in history records; undefined for the unit subject. */
export type Key = string | number | undefined;

/** An object subject whose key survives its collection. */
export const GONE = Symbol('collected history subject');

/**
 * Object subjects by key, for a mix with a store, held weakly: a subject the host has let go of
 * can never be probed again, so nothing it kept is put back.
 */
export class Keys {
  private readonly refs = new Map<string | number, WeakRef<object>>();
  private readonly primitives = new Map<string | number, unknown>();
  private readonly gone = new FinalizationRegistry<string | number>((key) => {
    const ref = this.refs.get(key);
    if (ref !== undefined && ref.deref() === undefined) this.refs.delete(key);
  });

  constructor(private readonly of: ((subject: never) => string | number) | undefined) {}

  /** The key a subject is paged under; throws for an object subject without `keyOf`. */
  key(subject: unknown): Key {
    if (subject === undefined || typeof subject === 'string' || typeof subject === 'number')
      return subject;
    const of = this.of;
    if (of === undefined)
      throw new Error(
        'blits: a mix whose history has a store pages its subjects by key; give it keyOf for subjects that are not strings or numbers',
      );
    const key = of(subject as never);
    if (!isObjectSubject(subject)) {
      this.primitives.set(key, subject);
    } else if (this.refs.get(key)?.deref() !== subject) {
      this.refs.set(key, new WeakRef(subject));
      this.gone.register(subject, key);
    }
    return key;
  }

  /** The subject a key stands for: an object the mix met under it, else the key itself. */
  subject(key: Key, objectSubject = false): unknown {
    if (key === undefined) return undefined;
    const ref = this.refs.get(key);
    if (ref !== undefined) return ref.deref() ?? GONE;
    return objectSubject ? GONE : this.primitives.has(key) ? this.primitives.get(key) : key;
  }

  weak(key: Key): boolean {
    return key !== undefined && this.refs.has(key);
  }
}

export function isObjectSubject(subject: unknown): subject is object {
  return (typeof subject === 'object' && subject !== null) || typeof subject === 'function';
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
    const objectSubject = mix.keys?.weak(subject) === true;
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

/** Keeps distinct subject lives that share a store key. */
export class PagedLives {
  private readonly records = new Map<
    string,
    { first: Paged; lives: { at: number; data: unknown }[] }
  >();

  readonly add = (r: Paged): void => {
    const key = JSON.stringify([r.mix, r.stream, r.voice, r.subject, r.seq]);
    const row = { at: r.at, data: r.data };
    const group = this.records.get(key);
    if (group === undefined) this.records.set(key, { first: r, lives: [row] });
    else group.lives.push(row);
  };

  page(transport: Transport, reach: number): void {
    if (this.records.size === 0) return;
    const records = [...this.records.values()].map(({ first, lives }) =>
      lives.length === 1 ? first : { ...first, data: { lives } },
    );
    page(transport, records, reach);
  }
}

/** Expands packed lives while accepting the former single-life record. */
export function pagedLives(record: Paged): Paged[] {
  const data = record.data as { lives?: { at: number; data: unknown }[] } | null;
  if (data?.lives === undefined) return [record];
  return data.lives.map(({ at, data }) => ({ ...record, at, data }));
}

/** Gives records to the store; memory now reaches back no further than `reach`. */
export function page(transport: Transport, records: Paged[], reach: number): void {
  const pager = transport.pager as Pager;
  pager.store.page(records);
  const loaded = pager.loaded;
  if (loaded !== null) {
    // Left unread for longer than memory reaches, it is let go: the store still has it all.
    if (transport.now - loaded.now > (transport.history?.ms ?? 0)) pager.loaded = null;
    else for (const r of records) loaded.records.push(r);
  }
  for (const r of records) {
    for (const pending of pager.pending) pending.records.push(r);
    if (r.stream === 'frame' && (pager.frame === null || r.seq > pager.frame.seq))
      pager.frame = { at: r.at, seq: r.seq };
  }
  const last = records[records.length - 1] as Paged;
  pager.last = { mix: last.mix, stream: last.stream };
  if (reach > transport.floor) transport.floor = reach;
}

/**
 * With a store, hands it what the transport itself keeps from before memory's reach: announced
 * marks, changes of its rate, and frames, the last at or before the reach staying.
 */
export function pageTransport(transport: Transport): void {
  const history = transport.history;
  const pager = transport.pager;
  if (history === undefined || pager === null) return;
  const reach = transport.now - history.ms;
  const records: Paged[] = [];
  const frames = transport.frames.outgoing(reach);
  for (const f of frames)
    records.push({ mix: '', stream: 'frame', at: f.at, seq: f.seq, data: { u: f.u, k: f.k } });
  const pace = transport.pace;
  const timeOf = (a: Announced) => a.t ?? (pace === null ? a.at : pace.reading(a.at));
  const isPaged = (a: Announced) => a.t !== undefined && pager.marks.has(a);
  let kept: Announced[] | undefined;
  const marked: Announced[] = [];
  let gap = pager.markGap;
  if (transport.announced.some((a) => timeOf(a) < reach && (frames.length > 0 || !isPaged(a)))) {
    const first = transport.frames.at(reach) ?? transport.frames.first;
    const ends = endMarks(transport.announced, timeOf, first?.seq ?? transport.seq);
    kept = [];
    for (const a of transport.announced) {
      const t = timeOf(a);
      if (!(t < reach)) {
        kept.push(a);
        continue;
      }
      // Freeze only the archived copy. Tape replay reads the timestamp through its own clock.
      const paged = isPaged(a);
      const saved = paged ? a : { ...a, t };
      if (!paged)
        records.push({
          mix: '',
          stream: 'mark',
          subject: a.order,
          at: t,
          seq: a.seq,
          data: saved,
        });
      if (ends.has(a)) {
        marked.push(saved);
        kept.push(saved);
      } else {
        gap =
          gap === null
            ? { from: a.at, to: a.at, time: t }
            : {
                from: Math.min(gap.from, a.at),
                to: Math.max(gap.to, a.at),
                time: Math.min(gap.time, t),
              };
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
    const first = clocks[0]!;
    records.push({ mix: '', stream: 'pace', at: first.anchorElapsed, seq, data: clocks });
  }
  if (records.length === 0) return;
  page(transport, records, reach);
  if (frames.length > 0) transport.frames.shed(reach);
  if (paces.length > 0) pace?.shed(reach, paces.length);
  if (kept !== undefined) {
    pager.markGap = gap;
    transport.announced = kept;
    for (const a of marked) pager.marks.add(a);
  }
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
  if (pager === null || (transport.reaches(t) && (pager.frame === null || t > pager.frame.at)))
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
    const records = await pager.store.load(t);
    if (pending.canceled) throw new HistoryMiss('', 'history', t, seq);
    if (pager.loaded !== null && pager.loaded.t <= t) return;
    pager.loaded = {
      t,
      now: transport.now,
      records: merged(
        records.filter((r) => r.seq <= pending.through),
        pending.records,
      ),
    };
  } finally {
    pager.pending.delete(pending);
  }
}

/** A store may include writes that arrived while it loaded. Keep one record per key and frame. */
function merged(records: readonly Paged[], pending: readonly Paged[]): Paged[] {
  if (pending.length === 0) return [...records];
  const byKey = new Map<string, Paged>();
  for (const list of [records, pending])
    for (const r of list)
      byKey.set(JSON.stringify([r.mix, r.stream, r.voice, r.subject, r.seq]), r);
  return [...byKey.values()];
}
