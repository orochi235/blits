import type { Paged } from '../../types.js';
import type { Motions } from '../../values/motion/motions.js';
import { clone } from '../mix/debug/clone.js';
import type { Mixer } from '../mix/mixer.js';
import type { Announced } from '../time/transport/announce.js';
import type { Paced } from '../time/transport/pace.js';
import type { Frame, Transport } from '../time/transport/transport.js';
import type { RevivalMotions } from '../voice/gone/revive.js';
import { HistoryMiss, type Pager, residentFrame } from './paging.js';
import type { Cut } from './seek/cut.js';
import { before, stageMix } from './unpage-voice.js';

type Member = Mixer<unknown, unknown>;

/**
 * Makes memory reach mix time `t` for a seek or read there, from what `prepare` loaded; true where
 * it took records from the store. Throws before anything moves where it cannot.
 */
export function cover(transport: Transport, t: number, seq?: number, read = false): boolean {
  if (transport.reaches(t)) return false;
  restore(transport, covering(transport, t, seq, read));
  return true;
}

export function restore(
  transport: Transport,
  loaded: Pick<NonNullable<Pager['loaded']>, 't' | 'records'>,
  detached?: RevivalMotions<unknown>,
): void {
  const pager = transport.pager as Pager;
  whileRestoring(pager, () => unpage(transport, clone(loaded.records), detached));
  pager.loaded = null;
  // Each announcement has its own archive key, so a full preparation restores the whole gap.
  pager.markGaps.scored.clear();
  pager.markGaps.own.clear();
  const first = transport.frames.first?.at ?? loaded.t;
  transport.floor = Math.min(transport.floor, Math.max(first, loaded.t));
}

/** Keeps archive reads from entering a restore while its callbacks run. */
export function whileRestoring(pager: Pager, run: () => void): void {
  checkRestoring(pager);
  pager.restoring = true;
  try {
    run();
  } finally {
    pager.restoring = false;
  }
}

/** The earliest time already prepared for a reverse drive. */
export function preparedFloor(transport: Transport): number {
  const loaded = transport.pager?.loaded;
  if (loaded == null) return Number.POSITIVE_INFINITY;
  let first = transport.frames.first?.at ?? Number.POSITIVE_INFINITY;
  for (const r of loaded.records)
    if (r.stream === 'frame' && r.mix === '') first = Math.min(first, r.at);
  return Math.max(first, loaded.t);
}

/**
 * The frame numbered `seq` for a seek or read to it, memory made to reach it from what `prepare`
 * loaded. Throws before anything moves for a frame history does not hold.
 */
export function coverFrame(transport: Transport, seq: number, read = false): Frame {
  whole(seq);
  let frame = transport.frames.numbered(seq);
  const pager = transport.pager;
  if (frame === undefined && pager !== null && seq <= transport.seq) {
    const paged = preparedFrame(transport, seq);
    if (paged !== undefined) {
      restore(transport, covering(transport, paged.at, seq, read));
      frame = transport.frames.numbered(seq);
    }
  }
  if (frame === undefined) throw unheld(seq);
  cover(transport, frame.at, seq, read);
  return frame;
}

/** A prepared page needed for a read, checked without putting it back into live history. */
export function pageForRead(transport: Transport, at: number): NonNullable<Pager['loaded']> | null {
  if (
    transport.pager === null ||
    !Number.isFinite(at) ||
    !(at < transport.now) ||
    transport.reaches(at)
  )
    return null;
  return covering(transport, at, undefined, true);
}

/** What `prepare` loaded that reaches mix time `t`, out of memory's reach; throws where none does. */
function covering(
  transport: Transport,
  t: number,
  seq?: number,
  read = false,
): NonNullable<Pager['loaded']> {
  const pager = transport.pager;
  if (pager === null) throw new Error(`blits: ${t} is older than this mix's history reaches`);
  checkRestoring(pager);
  const loaded = pager.loaded;
  if (
    loaded === null ||
    loaded.t > t ||
    (seq !== undefined && (loaded.seq === undefined || seq < loaded.seq))
  ) {
    const last = pager.last;
    throw new HistoryMiss(last?.mix ?? '', last?.stream ?? 'history', t, seq);
  }
  let frame: Pick<Frame, 'seq' | 'at'> | undefined;
  if (seq === undefined) {
    frame = transport.frames.at(t);
    for (const r of loaded.records)
      if (
        r.stream === 'frame' &&
        r.mix === '' &&
        r.at <= t &&
        (frame === undefined || r.seq > frame.seq)
      )
        frame = r;
    if (frame === undefined && t < transport.now) throw new HistoryMiss('', 'frame', t);
  } else frame = { at: t, seq };
  const cut: Cut | undefined =
    frame === undefined ? undefined : { seq: frame.seq, strict: read && frame.at === t };
  for (const m of [...transport.members, ...transport.dropped.map((d) => d.mix)]) {
    const name = m.name ?? '';
    const id = m.outs?.missing(t, cut, (v) =>
      loaded.records.some((r) => r.stream === 'voice' && r.voice === v && r.mix === name),
    );
    if (id !== undefined) throw new HistoryMiss(name, 'voice', t);
  }
  return loaded;
}

/**
 * Throws, before anything moves, where a seek to mix time `t` could not be made: past history,
 * memory or what `prepare` loaded. A time ahead is checked only as the calls ahead are played.
 */
export function seekable(transport: Transport, t: number): void {
  if (t === Number.POSITIVE_INFINITY) throw new RangeError('blits: a mix seeks to a finite time');
  if (!(t >= transport.born))
    throw new Error(`blits: ${t} is older than this mix's history reaches`);
  if (!transport.reaches(t)) covering(transport, t);
  else if (t < transport.now && transport.frames.at(t) === undefined)
    throw new Error(`blits: ${t} is older than this mix's history reaches`);
}

/** The mix time of frame `seq`, validated without loading it into the live history. */
export function seekableFrame(transport: Transport, seq: number): number {
  whole(seq);
  const resident = residentFrame(transport, seq);
  if (resident !== undefined) return resident.at;
  const at = transport.frames.numbered(seq)?.at ?? preparedFrame(transport, seq)?.at;
  if (at === undefined) throw unheld(seq);
  covering(transport, at, seq);
  return at;
}

function checkRestoring(pager: Pager): void {
  if (pager.restoring)
    throw new Error('blits: history past memory cannot be read while it is being restored');
}

function preparedFrame(transport: Transport, seq: number): Paged | undefined {
  const pager = transport.pager;
  if (pager === null || seq > transport.seq) return undefined;
  checkRestoring(pager);
  const paged = pager.loaded?.records.find(
    (r) => r.stream === 'frame' && r.mix === '' && r.seq === seq,
  );
  if (paged === undefined && seq < (transport.frames.first?.seq ?? Number.POSITIVE_INFINITY))
    throw new HistoryMiss('', 'frame', Number.NaN, seq);
  return paged;
}

function whole(seq: number): void {
  if (!Number.isInteger(seq) || seq < 1)
    throw new RangeError(`blits: a frame is a number \`seq\` read, not ${seq}`);
}

/** Whether frame `seq` is one a seek could reach: held in memory, or older than it and paged. */
export function reachable(transport: Transport, seq: number): boolean {
  if (transport.frames.numbered(seq) !== undefined) return true;
  const first = transport.frames.first?.seq ?? Number.POSITIVE_INFINITY;
  return transport.pager !== null && seq <= transport.seq && seq < first;
}

export function unheld(seq: number): Error {
  return new Error(
    `blits: frame ${seq} is not one this mix's history holds: not played yet, let go, or after a moment a seek went back to`,
  );
}

/**
 * A seek back to frame `seq`: what the store and `prepare` hold after it is from a future the tape
 * makes again. `stays` says whether an announced mark is from before that future.
 */
export function cut(
  transport: Transport,
  seq: number,
  stays: (mark: { seq: number; order: number }) => boolean,
): void {
  const pager = transport.pager;
  if (pager === null) return;
  pager.poses.cut(seq);
  for (const [order, frame] of pager.withdrawn) if (frame > seq) pager.withdrawn.delete(order);
  const keepMark = (mark: { seq: number; order: number }) => {
    const kept = stays(mark);
    if (!kept && mark.seq === seq) pager.withdrawn.set(mark.order, seq);
    return kept;
  };
  for (const load of pager.pending) {
    load.through = Math.min(load.through, seq);
    load.canceled ||= load.seq === undefined ? load.t > transport.now : load.seq > seq;
  }
  for (const bySlot of Object.values(pager.markGaps))
    for (const [slot, gone] of bySlot) {
      const kept = gone.filter(keepMark);
      if (kept.length > 0) bySlot.set(slot, kept);
      else bySlot.delete(slot);
    }
  if (pager.frame !== null && pager.frame.seq > seq) pager.frame = { at: transport.now, seq };
  const keepRow = (r: Paged) => r.seq <= seq && pager.keepsRow(r);
  for (const load of pager.pending) load.records = load.records.filter(keepRow);
  const loaded = pager.loaded;
  if (loaded !== null) loaded.records = loaded.records.filter(keepRow);
}

/** Puts records a store gave back into memory ahead of what it still holds, as if never paged. */
function unpage(
  transport: Transport,
  records: readonly Paged[],
  detached?: RevivalMotions<unknown>,
): void {
  const mixes = new Map<string, Member>();
  for (const m of [...transport.members, ...transport.dropped.map((d) => d.mix)])
    mixes.set(m.name ?? '', m);
  const by = new Map<Member, Paged[]>();
  for (const r of [...records].sort((a, b) => a.seq - b.seq)) {
    const m = mixes.get(r.mix);
    if (m === undefined) continue;
    const list = by.get(m);
    if (list === undefined) by.set(m, [r]);
    else list.push(r);
  }
  const install: (() => void)[] = [];
  const claimed = new Set<Motions<unknown>>();
  // A restore callback may read any member, but none has its archived state yet.
  for (const m of mixes.values()) m.readDepth++;
  try {
    for (const [m, list] of by) install.push(stageMix(m, list, claimed, detached));
    unpageTransport(transport, records);
    for (const apply of install) apply();
  } finally {
    for (const m of mixes.values()) m.endRead();
  }
}

/** The clocks of the transport's own rate among the `records` a store gave back. */
export function pacesOf(records: readonly Paged[]): Paced[] {
  return records
    .filter((r) => r.stream === 'pace' && r.mix === '' && r.voice === undefined)
    .flatMap((r) => (Array.isArray(r.data) ? (r.data as Paced[]) : [r.data as Paced]));
}

/** The transport's own records: its rate changes, the frames it played and the marks announced on it. */
function unpageTransport(transport: Transport, records: readonly Paged[]): void {
  const own = records.filter((r) => r.mix === '' && r.voice === undefined);
  const paces = pacesOf(records);
  if (paces.length > 0) transport.pace?.unshed(paces);
  const frames = own
    .filter((r) => r.stream === 'frame')
    .map((r) => {
      // A frame paged as its host time alone predates `k`, and a seek back finds it by host time.
      const d = r.data as number | Pick<Frame, 'u' | 'k' | 'end' | 'passed'>;
      return typeof d === 'number'
        ? { seq: r.seq, at: r.at, u: d, k: Number.NaN }
        : { seq: r.seq, at: r.at, ...d };
    })
    .sort((a, b) => a.seq - b.seq);
  transport.frames.set(before(frames, transport.frames.all()));
  const held = new Set(transport.announced.map((a) => a.order));
  const marks: Announced[] = [];
  for (const r of own) {
    if (r.stream !== 'mark') continue;
    const mark = r.data as Announced;
    if (held.has(mark.order)) continue;
    held.add(mark.order);
    marks.push({ ...mark });
  }
  if (marks.length > 0)
    transport.announced = [...marks, ...transport.announced].sort((a, b) => a.order - b.order);
}
