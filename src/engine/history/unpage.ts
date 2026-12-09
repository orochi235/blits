import type { Paged } from '../../types.js';
import type { Run } from '../../values/motion/laws/stretch.js';
import { scoredLeft } from '../marks/scored.js';
import type { Mixer } from '../mix/mixer.js';
import type { Parted, Parting, Subject } from '../subject/subject.js';
import type { Announced } from '../time/transport/announce.js';
import type { Paced } from '../time/transport/pace.js';
import type { Frame, Transport } from '../time/transport/transport.js';
import { type PackedVoice, reviveVoice } from '../voice/gone/revive.js';
import type { Controls, Voice } from '../voice/voice.js';
import { watchLeavings } from './leave-expiry.js';
import { type PackedRecord, unpackHeld } from './pack.js';
import {
  GONE,
  HistoryMiss,
  type Keys,
  lifeData,
  objectPage,
  type Pager,
  pagedLives,
  pageOrder,
} from './paging.js';
import { Leavings } from './seek/leavings.js';

type Member = Mixer<unknown, unknown>;

/**
 * Makes memory reach mix time `t` for a seek or read there, from what `prepare` loaded; true where
 * it took records from the store. Throws before anything moves where it cannot.
 */
export function cover(transport: Transport, t: number, seq?: number): boolean {
  if (transport.reaches(t)) return false;
  restore(transport, covering(transport, t, seq));
  return true;
}

function restore(transport: Transport, loaded: NonNullable<Pager['loaded']>): void {
  unpage(transport, loaded.records);
  const pager = transport.pager as Pager;
  pager.loaded = null;
  if (pager.markGap !== null && loaded.t <= pager.markGap.time) pager.markGap = null;
  transport.floor = Math.min(transport.floor, loaded.t);
}

/**
 * The frame numbered `seq` for a seek or read to it, memory made to reach it from what `prepare`
 * loaded. Throws before anything moves for a frame history does not hold.
 */
export function coverFrame(transport: Transport, seq: number): Frame {
  whole(seq);
  let frame = transport.frames.numbered(seq);
  const pager = transport.pager;
  if (frame === undefined && pager !== null && seq <= transport.seq) {
    const paged = preparedFrame(transport, seq);
    if (paged !== undefined) {
      restore(transport, covering(transport, paged.at, seq));
      frame = transport.frames.numbered(seq);
    }
  }
  if (frame === undefined) throw unheld(seq);
  cover(transport, frame.at, seq);
  return frame;
}

/** What `prepare` loaded that reaches mix time `t`, out of memory's reach; throws where none does. */
function covering(transport: Transport, t: number, seq?: number): NonNullable<Pager['loaded']> {
  const pager = transport.pager;
  if (pager === null) throw new Error(`blits: ${t} is older than this mix's history reaches`);
  const loaded = pager.loaded;
  if (loaded === null || loaded.t > t) {
    const last = pager.last;
    throw new HistoryMiss(last?.mix ?? '', last?.stream ?? 'history', t);
  }
  if (
    seq === undefined &&
    t < transport.now &&
    transport.frames.at(t) === undefined &&
    !loaded.records.some((r) => r.stream === 'frame' && r.mix === '' && r.at <= t)
  )
    throw new HistoryMiss('', 'frame', t);
  for (const m of [...transport.members, ...transport.dropped.map((d) => d.mix)]) {
    const name = m.name ?? '';
    const id = m.outs?.missing(t, seq, (v) =>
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
  const frame = transport.frames.numbered(seq);
  const at = frame?.at ?? preparedFrame(transport, seq)?.at;
  if (at === undefined) throw unheld(seq);
  if (frame === undefined || !transport.reaches(at)) covering(transport, at, seq);
  return at;
}

function preparedFrame(transport: Transport, seq: number): Paged | undefined {
  const pager = transport.pager;
  if (pager === null || seq > transport.seq) return undefined;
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

/** A seek back to frame `seq`: what the store and `prepare` hold after it is from a future the tape makes again. */
export function cut(transport: Transport, seq: number): void {
  const pager = transport.pager;
  if (pager === null) return;
  pager.store.cut(seq);
  for (const load of pager.pending) {
    load.through = Math.min(load.through, seq);
    load.records = load.records.filter((r) => r.seq <= seq);
    load.canceled ||= load.seq === undefined ? load.t > transport.now : load.seq > seq;
  }
  if (pager.frame !== null && pager.frame.seq > seq) pager.frame = { at: transport.now, seq };
  const loaded = pager.loaded;
  if (loaded !== null) loaded.records = loaded.records.filter((r) => r.seq <= seq);
}

/** Puts records a store gave back into memory ahead of what it still holds, as if never paged. */
function unpage(transport: Transport, records: readonly Paged[]): void {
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
  // A restore callback may read any member, but none has its archived state yet.
  for (const m of mixes.values()) m.readDepth++;
  try {
    for (const [m, list] of by) install.push(stageMix(m, list));
    unpageTransport(transport, records);
    for (const apply of install) apply();
  } finally {
    for (const m of mixes.values()) m.endRead();
  }
}

/** The transport's own records: its rate changes, the frames it played and the marks announced on it. */
function unpageTransport(transport: Transport, records: readonly Paged[]): void {
  const own = records.filter((r) => r.mix === '' && r.voice === undefined);
  const paces = own
    .filter((r) => r.stream === 'pace')
    .flatMap((r) => (Array.isArray(r.data) ? (r.data as Paced[]) : [r.data as Paced]));
  if (paces.length > 0) transport.pace?.unshed(paces);
  const frames = own
    .filter((r) => r.stream === 'frame')
    .map((r) => {
      // A frame paged as its host time alone predates `k`, and a seek back finds it by host time.
      const d = r.data as number | { u: number; k: number };
      return typeof d === 'number'
        ? { seq: r.seq, at: r.at, u: d, k: Number.NaN }
        : { seq: r.seq, at: r.at, u: d.u, k: d.k };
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

function stageMix(mix: Member, records: readonly Paged[]): () => void {
  const voices = new Map<number, Voice<unknown, unknown>>();
  for (const v of [...mix.cued, ...mix.gone]) voices.set(v.id, v);
  const revived: ReturnType<typeof reviveVoice<unknown, unknown>>[] = [];
  for (const r of records)
    if (r.stream === 'voice' && r.voice !== undefined && !voices.has(r.voice)) {
      const stage = reviveVoice(mix, r.voice, r.data as PackedVoice);
      revived.push(stage);
      voices.set(r.voice, stage.voice);
    }
  const byVoice = new Map<number, Paged[]>();
  for (const r of records) {
    if (r.voice === undefined) continue;
    const list = byVoice.get(r.voice);
    if (list === undefined) byVoice.set(r.voice, [r]);
    else list.push(r);
  }
  const keys = mix.keys as Keys;
  const staged: (() => void)[] = [];
  for (const [id, list] of byVoice) {
    const voice = voices.get(id);
    if (voice === undefined) continue;
    const packed = new Map<Paged, Subject<unknown>>();
    const left = list.filter((r) => r.stream === 'left').flatMap(pagedLives);
    for (const r of [...left, ...list.filter((r) => r.stream === 'snap')]) {
      if (keys.subject(r.subject, objectPage(r)) === GONE) continue;
      const data = lifeData(r).data;
      const held = (
        r.stream === 'left' ? (data as [PackedRecord | null])[0] : data
      ) as PackedRecord | null;
      if (held !== null) packed.set(r, unpackHeld(voice, held));
    }
    staged.push(() => unpageVoice(mix, voice, list, left, keys, packed));
  }
  return () => {
    for (const { voice, install } of revived) {
      install();
      mix.gone.push(voice);
      mix.markIx.add(mix, voice);
      scoredLeft(mix, voice);
    }
    const host = records.filter((r) => r.stream === 'host');
    mix.hostLog = before(
      host.map((r) => ({ at: r.at, seq: r.seq, fields: r.data as Record<string, unknown> })),
      mix.hostLog,
    );
    for (const apply of staged) apply();
  };
}

function unpageVoice(
  mix: Member,
  voice: Voice<unknown, unknown>,
  records: readonly Paged[],
  leftPages: readonly Paged[],
  keys: Keys,
  packed: ReadonlyMap<Paged, Subject<unknown>>,
): void {
  const of = (stream: Paged['stream']) =>
    records
      .filter((r) => r.stream === stream)
      .flatMap((r) => (stream === 'left' || stream === 'sent' ? pagedLives(r) : [r]))
      .filter((r) => keys.subject(r.subject, objectPage(r)) !== GONE);
  if (voice.log !== null)
    voice.log = before(
      of('controls').flatMap((r) =>
        Array.isArray(r.data) ? (r.data as Controls[]) : [r.data as Controls],
      ),
      voice.log,
      (a, b) => a.seq === b.seq && !!a.sync === !!b.sync,
    );
  const paged = leftPages.filter((r) => keys.subject(r.subject, objectPage(r)) !== GONE);
  if (paged.length > 0) {
    const left = [...(voice.left?.all() ?? [])];
    for (const r of paged) {
      const subject = keys.subject(r.subject);
      const order = pageOrder(r);
      if (
        left.some(
          (e) => e.seq === r.seq && (e.order ?? 0) === order && Object.is(e.subject, subject),
        )
      )
        continue;
      // A store written before a leaving kept its fades holds two.
      const [, sync, ramp = null, parted = null] = lifeData(r).data as [
        PackedRecord | null,
        boolean,
        (Parting | null)?,
        (Parted | null)?,
      ];
      left.push({
        subject,
        at: r.at,
        seq: r.seq,
        order,
        sync,
        held: packed.get(r) ?? null,
        ramp,
        parted,
      });
    }
    left.sort((a, b) => a.seq - b.seq || (a.order ?? 0) - (b.order ?? 0));
    voice.left = Leavings.from(left);
    watchLeavings(mix, voice);
  }
  for (const [key, list] of bySubject(of('snap'))) {
    const subject = keys.subject(key);
    for (const [held, snaps] of lives(voice, subject, list, false))
      held.snaps = before(
        snaps.map((r) => ({
          at: r.at,
          seq: r.seq,
          held: packed.get(r) as Subject<unknown>,
        })),
        held.snaps ?? [],
      );
  }
  for (const [key, list] of bySubject(of('input'))) {
    const subject = keys.subject(key);
    for (const [held, inputs] of lives(voice, subject, list))
      held.inputs = before(
        inputs.map((r) => ({ at: r.at, seq: r.seq, value: r.data as number })),
        held.inputs ?? [],
      );
  }
  for (const [key, list] of bySubject(of('band'))) {
    const subject = keys.subject(key);
    for (const [held, marks] of lives(voice, subject, list))
      held.bandLog = before(
        marks.map((r) => {
          const [bands, role] = r.data as [number[] | null, number[] | null];
          return {
            at: r.at,
            seq: r.seq,
            bands: bands === null ? null : Uint8Array.from(bands),
            role: role === null ? null : Uint8Array.from(role),
          };
        }),
        held.bandLog ?? [],
      );
  }
  for (const [key, list] of bySubject(of('sent'))) {
    const subject = keys.subject(key);
    for (const [held, sent] of lives(voice, subject, list)) unlog(mix, held, sent);
  }
  const met = of('met');
  if (met.length > 0) {
    const read = voice.metRead ?? [];
    const first = read[0]?.seq ?? Number.POSITIVE_INFINITY;
    const present = new Set(read.filter((r) => r.seq === first).map((r) => r.subject));
    const back = met
      .map((r) => ({ subject: keys.subject(r.subject), seq: r.seq }))
      .filter((r) => r.seq < first || (r.seq === first && !present.has(r.subject)));
    voice.metRead = [...back, ...read];
  }
  const motion = voice.motion;
  if (motion === undefined) return;
  for (const r of of('released'))
    motion.reclaim(
      keys.subject(r.subject),
      r.at,
      r.seq,
      lifeData(r).data as Run,
      mix.owner,
      voice.id,
    );
  for (const [key, list] of bySubject(of('stretch')))
    motion.restretch(keys.subject(key), list.map(lifeData));
}

/**
 * A record's step counts by frame a store gave back, into `mix.sends` ahead of the frames memory
 * kept and after its mark of the first frame it sent in. A frame can rebuild and send again.
 */
function unlog(mix: Member, held: Subject<unknown>, records: readonly Paged[]): void {
  const log = mix.sends?.get(held) ?? [];
  const head = log[0] === -1 ? 3 : 0;
  const first = (log[head] as number | undefined) ?? Number.POSITIVE_INFINITY;
  const back: number[] = [];
  for (const r of records) {
    if (!(r.seq < first)) continue;
    while (back[back.length - 3] === r.seq) back.length -= 3;
    const counts = Array.isArray(r.data) ? (r.data as number[]) : [r.data as number];
    for (const n of counts) back.push(r.seq, r.at, n);
  }
  if (back.length === 0) return;
  mix.sends ??= new WeakMap();
  mix.sends.set(held, [...log.slice(0, head), ...back, ...log.slice(head)]);
}

function bySubject(records: readonly Paged[]): Map<string | number | undefined, Paged[]> {
  const out = new Map<string | number | undefined, Paged[]>();
  for (const r of records) {
    const list = out.get(r.subject);
    if (list === undefined) out.set(r.subject, [r]);
    else list.push(r);
  }
  return out;
}

/**
 * A subject's records in a voice, each with the paged entries from its life: one ends when the
 * subject leaves the voice, and the record it has now began after its last leaving.
 */
function lives(
  voice: Voice<unknown, unknown>,
  subject: unknown,
  records: readonly Paged[],
  unpack = true,
): [Subject<unknown>, Paged[]][] {
  const payload = (r: Paged) => (unpack ? lifeData(r) : r);
  const left = voice.left?.of(subject) ?? [];
  const out: [Subject<unknown>, Paged[]][] = [];
  let after = (_r: Paged): boolean => true;
  for (const e of left) {
    const within = (r: Paged): boolean =>
      r.seq < e.seq || (r.seq === e.seq && pageOrder(r) <= (e.order ?? 0));
    if (e.held !== null)
      out.push([e.held, records.filter((r) => after(r) && within(r)).map(payload)]);
    after = (r) => !within(r);
  }
  const live = voice.subjects.get(subject);
  if (live?.reaches) out.push([live, records.filter(after).map(payload)]);
  return out;
}

/**
 * `loaded`, in the order it was made, ahead of `list`: those older than its first entry, the last
 * of any that share a frame, which is the one a read finds.
 */
function before<T extends { seq: number }>(
  loaded: readonly T[],
  list: T[],
  same: (a: T, b: T) => boolean = (a, b) => a.seq === b.seq,
): T[] {
  const first = list[0]?.seq ?? Number.POSITIVE_INFINITY;
  const out: T[] = [];
  for (const e of loaded) {
    if (!(e.seq < first)) continue;
    if (out.length > 0 && same(out[out.length - 1] as T, e)) out[out.length - 1] = e;
    else out.push(e);
  }
  return out.length === 0 ? list : [...out, ...list];
}
