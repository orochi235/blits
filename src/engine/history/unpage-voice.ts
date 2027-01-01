import type { Paged } from '../../types.js';
import type { Run } from '../../values/motion/laws/stretch.js';
import type { Motions } from '../../values/motion/motions.js';
import { rejoinBatches } from '../fold/step-batches.js';
import type { SendLog, SentCount } from '../fold/step-sends.js';
import { scoredLeft } from '../marks/scored.js';
import type { Mixer } from '../mix/mixer.js';
import type { Reads } from '../mix/signals/taps.js';
import type { Left, Parted, Parting, Snap, Subject } from '../subject/subject.js';
import { type BoundsChange, restoreBounds, trackBounds } from '../time/span-staggers.js';
import { type PackedControls, unpackControls } from '../voice/gone/controls.js';
import { type PackedVoice, type RevivalMotions, reviveVoice } from '../voice/gone/revive.js';
import { type PagedStagger, type StaggerKey, trackStaggers } from '../voice/stagger/ledger.js';
import { Staggers } from '../voice/stagger/staggers.js';
import type { MetRead, Voice } from '../voice/voice.js';
import { restoreHostTouch, SUBJECT_HOST, unpackLogged } from './host-touches.js';
import { watchLeavings } from './leave-expiry.js';
import { type PackedRecord, unpackHeld } from './pack.js';
import {
  GONE,
  type Keys,
  type Life,
  lifeData,
  livesIn,
  objectPage,
  pagedLives,
  pageOrder,
} from './page-records.js';
import { clockOf } from './seek/cut.js';
import { Leavings } from './seek/leavings.js';
import { Store } from './seek/store.js';

type Member = Mixer<unknown, unknown>;

export function stageMix(
  mix: Member,
  records: readonly Paged[],
  claimed: Set<Motions<unknown>>,
  detached?: RevivalMotions<unknown>,
): () => void {
  const voices = new Map<number, Voice<unknown, unknown>>();
  for (const v of [...mix.cued, ...mix.gone]) voices.set(v.id, v);
  const revived: ReturnType<typeof reviveVoice<unknown, unknown>>[] = [];
  for (const r of records)
    if (r.stream === 'voice' && r.voice !== undefined && !voices.has(r.voice)) {
      const stage = reviveVoice(mix, r.voice, r.data as PackedVoice, claimed, detached);
      revived.push(stage);
      voices.set(r.voice, stage.voice);
    }
  const byVoice = new Map<number, Paged[]>();
  for (const r of records) {
    if (r.voice === undefined || r.stream === 'host') continue;
    const list = byVoice.get(r.voice);
    if (list === undefined) byVoice.set(r.voice, [r]);
    else list.push(r);
  }
  const keys = mix.keys as Keys;
  const staged: (() => void)[] = [];
  for (const [id, list] of byVoice) {
    const voice = voices.get(id);
    if (voice === undefined) continue;
    staged.push(stageVoice(mix, voice, list, keys));
  }
  return () => {
    for (const { voice, install } of revived) {
      install();
      mix.gone.push(voice);
      mix.markIx.add(mix, voice);
      scoredLeft(mix, voice);
    }
    const host = records.filter((r) => r.stream === 'host' && r.voice === undefined);
    for (const r of records)
      if (r.stream === 'host' && r.voice === SUBJECT_HOST) restoreHostTouch(mix, r);
    mix.hostLog = before(host.map(unpackLogged), mix.hostLog);
    for (const apply of staged) apply();
  };
}

type PlannedLeaving =
  | Left<unknown>
  | (Omit<Left<unknown>, 'held'> & {
      held: LifeRecord | null;
      archived: PackedRecord | null;
    });

function stageVoice(
  mix: Member,
  voice: Voice<unknown, unknown>,
  records: readonly Paged[],
  keys: Keys,
): () => void {
  const available = (r: Paged) => keys.subject(r.subject, objectPage(r)) !== GONE;
  // A detached archive view carries subjects lazily from the live mix. Resolve the ones
  // its archive will merge while callbacks are still allowed.
  if (mix.projecting)
    for (const r of records)
      if (
        (r.stream === 'snap' ||
          r.stream === 'input' ||
          r.stream === 'band' ||
          r.stream === 'sent') &&
        available(r)
      )
        voice.subjects.get(keys.subject(r.subject));
  const leavings = stageLeavings(
    voice,
    records
      .filter((r) => r.stream === 'left')
      .flatMap(pagedLives)
      .filter(available),
    keys,
  );
  const bySubjectLeft = new Store<unknown, PlannedLeaving[]>();
  for (const entry of leavings ?? []) {
    const entries = bySubjectLeft.get(entry.subject);
    if (entries === undefined) bySubjectLeft.set(entry.subject, [entry]);
    else entries.push(entry);
  }
  const snapshots = new Set<Paged>();
  for (const [key, list] of bySubject(records.filter((r) => r.stream === 'snap' && available(r)))) {
    const subject = keys.subject(key);
    const left = leavings === null ? voice.left?.of(subject) : bySubjectLeft.get(subject);
    const live = voice.subjects.peek(subject);
    for (const [held, rows] of rowsByLife(
      left ?? [],
      live?.reaches ? live : undefined,
      list,
      false,
    )) {
      const resident = new Set(held.snaps?.map((snap) => snap.seq));
      const selected = new Map<number, Paged>();
      for (const row of rows) if (!resident.has(row.seq)) selected.set(row.seq, row);
      for (const row of selected.values()) snapshots.add(row);
    }
  }
  const left =
    leavings === null
      ? null
      : Leavings.from(
          leavings.map((entry) => {
            if (!('archived' in entry)) return entry;
            const { archived, ...rest } = entry;
            return { ...rest, held: archived === null ? null : unpackHeld(voice, archived, mix) };
          }),
        );
  const packed = new Map<Paged, Subject<unknown>>();
  for (const row of snapshots)
    packed.set(row, unpackHeld(voice, lifeData(row).data as PackedRecord, mix));
  const staggers = stageStaggers(
    voice,
    records.filter((r) => r.stream === 'stagger' && available(r)),
    keys,
  );
  return () => unpageVoice(mix, voice, records, left, keys, packed, staggers);
}

function stageLeavings(
  voice: Voice<unknown, unknown>,
  paged: readonly Paged[],
  keys: Keys,
): PlannedLeaving[] | null {
  if (paged.length === 0) return null;
  const left: PlannedLeaving[] = [...(voice.left?.all() ?? [])];
  const seen = new Map<unknown, Set<string>>();
  const negativeZero = Symbol();
  const take = (subject: unknown, seq: number, order: number): boolean => {
    // Preserve Object.is equality for numeric subjects.
    const key = Object.is(subject, -0) ? negativeZero : subject;
    let rows = seen.get(key);
    if (rows === undefined) {
      rows = new Set();
      seen.set(key, rows);
    }
    const frame = `${seq}:${order}`;
    if (rows.has(frame)) return false;
    rows.add(frame);
    return true;
  };
  for (const e of left) take(e.subject, e.seq, e.order ?? 0);
  for (const r of paged) {
    const subject = keys.subject(r.subject);
    const order = pageOrder(r);
    if (!take(subject, r.seq, order)) continue;
    // A store written before a leaving kept its fades holds two.
    const [archived, sync, ramp = null, parted = null, dropOrder] = lifeData(r).data as [
      PackedRecord | null,
      boolean,
      (Parting | null)?,
      (Parted | null)?,
      number?,
    ];
    left.push({
      subject,
      at: r.at,
      seq: r.seq,
      order,
      dropOrder,
      sync,
      held:
        archived === null
          ? null
          : { lifeOrder: archived.lifeOrder, snaps: archived.snaps?.map(([, seq]) => ({ seq })) },
      archived,
      ramp,
      parted,
    });
  }
  left.sort((a, b) => a.seq - b.seq || (a.order ?? 0) - (b.order ?? 0));
  return left;
}

function stageStaggers(
  voice: Voice<unknown, unknown>,
  staggerRows: readonly Paged[],
  keys: Keys,
): Staggers<unknown> | undefined {
  if (staggerRows.length !== 0) {
    const current = voice.staggers?.pack<StaggerKey>((subject) => {
      const key = keys.key(subject);
      return [key ?? null, keys.weak(key)];
    });
    const inMemory = new Set(current?.entries.map((e) => JSON.stringify(e)));
    const entries = staggerRows
      .flatMap((r) => r.data as PagedStagger[])
      .filter(
        (e) =>
          !inMemory.has(JSON.stringify(e)) &&
          keys.subject(e.key[0] ?? undefined, e.key[1]) !== GONE,
      );
    if (entries.length !== 0) {
      entries.push(...(current?.entries ?? []));
      return Staggers.unpack({ entries, sought: current?.sought }, ([key, weak]) =>
        keys.subject(key ?? undefined, weak),
      );
    }
  }
  return undefined;
}

function unpageVoice(
  mix: Member,
  voice: Voice<unknown, unknown>,
  records: readonly Paged[],
  left: Leavings<unknown> | null,
  keys: Keys,
  packed: ReadonlyMap<Paged, Subject<unknown>>,
  staggers: Staggers<unknown> | undefined,
): void {
  const of = (stream: Paged['stream']) =>
    records
      .filter((r) => r.stream === stream)
      .flatMap((r) => (stream === 'left' || stream === 'sent' ? pagedLives(r) : [r]))
      .filter((r) => keys.subject(r.subject, objectPage(r)) !== GONE);
  if (staggers !== undefined) {
    voice.staggers = staggers;
    trackStaggers(mix, voice.id, staggers);
  }
  const bounds = of('span-bounds');
  if (bounds.length > 0) {
    restoreBounds(
      voice,
      bounds.flatMap((r) => r.data as BoundsChange[]),
    );
    if (voice.state !== 'done') trackBounds(mix, voice);
  }
  if (voice.log !== null)
    voice.log = before(
      of('controls')
        .flatMap((r) => (Array.isArray(r.data) ? r.data : [r.data]) as PackedControls[])
        .map((c) => unpackControls(c)),
      voice.log,
      (a, b) =>
        a.seq === b.seq && !!a.sync === !!b.sync && (a.dropOrder ?? 0) === (b.dropOrder ?? 0),
    );
  if (left !== null) {
    voice.left = left;
    watchLeavings(mix, voice);
  }
  for (const [key, list] of bySubject(of('snap').filter((row) => packed.has(row)))) {
    const subject = keys.subject(key);
    for (const [held, snaps] of lives(voice, subject, list, false)) {
      const copies = snaps.map(
        (r): Snap<unknown> => ({
          at: r.at,
          seq: r.seq,
          dropOrder: (lifeData(r).data as PackedRecord).snapDrop,
          held: packed.get(r) as Subject<unknown>,
        }),
      );
      const all = before(copies, held.snaps ?? []);
      held.snaps = all;
      // The page of a copy memory still holds may have reads made after it that a seek back discarded.
      const back = copies.filter((c) => all.includes(c)).map((c) => c.held);
      rejoinBatches(mix, held, back);
    }
  }
  for (const [key, list] of bySubject(of('input'))) {
    const subject = keys.subject(key);
    for (const [held, inputs] of lives(voice, subject, list))
      held.inputs = before(
        inputs.map((r) => ({ at: r.at, seq: r.seq, value: r.data as number | Reads })),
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
  const shared = new Map<Paged['subject'], Map<number, Life[]>>();
  for (const r of records) {
    const rows = r.stream === 'sent' ? livesIn(r) : undefined;
    if (rows === undefined) continue;
    const frames = shared.get(r.subject);
    if (frames === undefined) shared.set(r.subject, new Map([[r.seq, rows]]));
    else frames.set(r.seq, rows);
  }
  for (const [key, list] of bySubject(of('sent'))) {
    const subject = keys.subject(key);
    for (const [held, sent] of lives(voice, subject, list)) unlog(mix, held, sent, shared.get(key));
  }
  const met = of('met');
  if (met.length > 0) {
    const read = voice.metRead ?? [];
    const first = read[0]?.seq ?? Number.POSITIVE_INFINITY;
    const present = new Set(read.filter((r) => r.seq === first).map((r) => r.subject));
    const back: MetRead<unknown>[] = [];
    for (const r of met) {
      // An object subject collected since can never be probed again, so it is not met again.
      const subject = keys.subject(r.subject, objectPage(r));
      if (subject === GONE) continue;
      if (r.seq < first || (r.seq === first && !present.has(subject)))
        back.push({ subject, seq: r.seq, met: -1 });
    }
    voice.metRead = [...back, ...read];
  }
  const motion = voice.motion;
  if (motion === undefined) return;
  // A detached copy of a mix has no owner, so the transport names the clock.
  const clock = clockOf(mix.transport);
  const released = of('released');
  for (const r of released)
    motion.reclaim(
      keys.subject(r.subject),
      r.at,
      r.seq,
      lifeData(r).data as Run,
      mix.owner,
      voice.id,
      clock,
    );
  if (released.length !== 0 && motion.released.length !== 0) mix.releasedMotions.add(motion);
  const stretches = bySubject(of('stretch'));
  const versions = bySubject(of('stretch-version'));
  for (const key of new Set([...stretches.keys(), ...versions.keys()]))
    motion.restretch(
      keys.subject(key),
      stretches.get(key)?.map(lifeData) ?? [],
      clock,
      versions.get(key)?.map(lifeData),
    );
}

/**
 * A record's step counts by frame a store gave back, into `mix.sends` among the frames memory
 * kept and after its mark of the first frame it sent in: a paused mix pages frames from between two
 * it keeps. A frame memory kept, it kept whole. A frame can rebuild and send again. The
 * rows it shared with other lives come back too, as those lives may not: the row it pages next
 * takes the place of the one in the store.
 */
function unlog(
  mix: Member,
  held: Subject<unknown>,
  records: readonly Paged[],
  shared?: ReadonlyMap<number, Life[]>,
): void {
  const log: SendLog = mix.sends?.get(held) ?? [];
  const head = log[0] === -1 ? 3 : 0;
  const kept = new Set<number>();
  for (let i = head; i < log.length; i += 3) {
    const seq = log[i] as number;
    if (!log.partial?.has(seq)) kept.add(seq);
  }
  // `reset` is a rebuild's mark, 0 from a store that kept none.
  const frames = new Map<
    number,
    { at: number; reset?: number; n?: number; through?: number; complete?: true }
  >();
  const reset = (seq: number, at: number, mark = 0) => {
    if (kept.has(seq)) return;
    const frame = frames.get(seq);
    if (frame === undefined) frames.set(seq, { at, reset: mark });
    else frame.reset = mark;
  };
  for (const r of records) {
    if (kept.has(r.seq)) continue;
    const data = r.data as number | number[] | SentCount;
    if (typeof data === 'object' && !Array.isArray(data)) {
      const rebuilt = data.rebuilt;
      if (rebuilt !== undefined) reset(rebuilt.seq, rebuilt.at, rebuilt.n);
      const resetMark = frames.get(r.seq)?.reset;
      // A frame-based read's row says how far it stepped, and its 0 is no rebuild.
      const { through } = data;
      const rebuiltOnly = data.n === 0 && through === undefined;
      frames.set(r.seq, {
        at: r.at,
        reset: rebuiltOnly ? (resetMark ?? 0) : resetMark,
        n: rebuiltOnly ? undefined : through === undefined ? data.n : Infinity,
        through,
        complete: true,
      });
    } else {
      const counts = Array.isArray(data) ? data : [data];
      const n = counts.at(-1);
      frames.set(r.seq, {
        at: r.at,
        reset: counts.includes(0) ? 0 : undefined,
        n: n === 0 ? undefined : n,
        complete: true,
      });
    }
  }
  if (frames.size === 0) return;
  const prior = log.priorRebuild;
  if (prior !== undefined) reset(prior.seq, prior.at, prior.n);
  const back: number[] = [];
  const partial = new Set(log.partial);
  let from = head;
  const keptTo = (seq: number) => {
    let to = from;
    while (to < log.length && (log[to] as number) < seq) to += 3;
    for (; from < to; from++) back.push(log[from] as number);
  };
  for (const [seq, frame] of [...frames].sort(([a], [b]) => a - b)) {
    keptTo(seq);
    while (log[from] === seq) from += 3;
    if (frame.complete === true) partial.delete(seq);
    else partial.add(seq);
    if (frame.reset !== undefined) back.push(seq, frame.at, frame.reset);
    if (frame.n !== undefined) back.push(seq, frame.at, frame.n);
  }
  keptTo(Number.POSITIVE_INFINITY);
  mix.sends ??= new WeakMap();
  const restored: SendLog = [...log.slice(0, head), ...back];
  if (partial.size > 0) restored.partial = partial;
  restored.through = log.through;
  for (const [seq, frame] of frames)
    if (frame.through !== undefined) {
      restored.through ??= new Map();
      restored.through.set(seq, frame.through);
    }
  if (log.lives !== undefined) restored.lives = log.lives;
  if (shared !== undefined)
    for (const r of records) {
      const rows = kept.has(r.seq) ? undefined : shared.get(r.seq);
      if (rows === undefined) continue;
      restored.lives ??= new Map();
      restored.lives.set(r.seq, rows);
    }
  mix.sends.set(held, restored);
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
  const live = voice.subjects.peek(subject);
  return rowsByLife(
    voice.left?.of(subject) ?? [],
    live?.reaches ? live : undefined,
    records,
    unpack,
  );
}

type LifeRecord = {
  lifeOrder?: number;
  snaps?: readonly { seq: number }[];
};

function rowsByLife<T extends LifeRecord>(
  left: readonly { seq: number; order?: number; held: T | null }[],
  live: T | undefined,
  records: readonly Paged[],
  unpack: boolean,
): [T, Paged[]][] {
  const payload = (r: Paged) => (unpack ? lifeData(r) : r);
  const out: [T, Paged[]][] = [];
  const rowsFor = (held: T, fallback: (r: Paged) => boolean) =>
    records
      .filter((r) => {
        const order = pageOrder(r);
        return held.lifeOrder !== undefined && order !== 0 ? held.lifeOrder === order : fallback(r);
      })
      .map(payload);
  let after = (_r: Paged): boolean => true;
  for (const e of left) {
    const within = (r: Paged): boolean =>
      r.seq < e.seq || (r.seq === e.seq && pageOrder(r) <= (e.order ?? 0));
    if (e.held !== null) {
      const rows = rowsFor(e.held, (r) => after(r) && within(r));
      if (rows.length > 0) out.push([e.held, rows]);
    }
    after = (r) => !within(r);
  }
  if (live !== undefined) {
    const rows = rowsFor(live, after);
    if (rows.length > 0) out.push([live, rows]);
  }
  return out;
}

/**
 * Restores archived entries into gaps in the resident journal. A resident frame wins as a
 * whole, and within the archive the last entry for each frame and phase wins.
 */
export function before<T extends { seq: number }>(
  loaded: readonly T[],
  list: T[],
  same: (a: T, b: T) => boolean = (a, b) => a.seq === b.seq,
): T[] {
  const out: T[] = [];
  let next = 0;
  let restored = false;
  for (const entry of loaded) {
    while (next < list.length && (list[next] as T).seq < entry.seq) {
      out.push(list[next++] as T);
    }
    if (list[next]?.seq === entry.seq) continue;
    const previous = out[out.length - 1];
    if (previous !== undefined && same(previous, entry)) out[out.length - 1] = entry;
    else out.push(entry);
    restored = true;
  }
  return restored ? out.concat(list.slice(next)) : list;
}
