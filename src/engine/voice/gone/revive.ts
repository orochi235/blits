import type { Described, OffLane, VoiceSpec } from '../../../types.js';
import type { BorrowedVelocity, Run } from '../../../values/motion/laws/stretch.js';
import { historyPatch, motionOf } from '../../../values/motion/motion.js';
import type { Motions } from '../../../values/motion/motions.js';
import { pageSends, watchLeavings } from '../../history/leave-expiry.js';
import { type PackedRecord, packHeld, unpackHeld } from '../../history/pack.js';
import {
  GONE,
  isObjectSubject,
  type Key,
  type Keys,
  PagedLives,
  page,
  pageOut,
} from '../../history/paging.js';
import { cuedEarly, doneEarly, noteCue, noteDone } from '../../history/seek/cut.js';
import { Leavings } from '../../history/seek/leavings.js';
import { SentPages } from '../../history/sent-pages.js';
import { handle } from '../../mix/hosts.js';
import type { Mixer } from '../../mix/mixer.js';
import { checkWithin, confine } from '../../mix/signals/bound.js';
import type { Parted, Parting } from '../../subject/subject.js';
import { readSpec } from '../../time/anchor.js';
import { type Past, stintsLeft } from '../../time/old-clocks.js';
import type { Bounds } from '../../time/span-staggers.js';
import { pairsOf, type Stalls, stallsOf } from '../../time/stalls.js';
import { type Stint, stintCount } from '../../time/stints.js';
import { motionChannel, namedOf, playable, roleOf } from '../cue.js';
import { takesOf, VoiceHandle } from '../handle.js';
import { end } from '../phase.js';
import { freshOf, rememberKey } from '../records/held.js';
import { trackStaggers } from '../stagger/ledger.js';
import { type PackedStaggers, Staggers } from '../stagger/staggers.js';
import { motionOwner } from '../stagger/strays.js';
import { type Controls, type Ramp, type Release, type Rise, Voice } from '../voice.js';
import { pageVoiceReleases, subjectsOf } from './lives.js';

/**
 * A voice's controls as plain data. Its stalls are how many of the voice's own it had by then, or its
 * own pairs where a seek back put the voice on others, as every one is in an older store.
 */
type PackedControls = Omit<Controls, 'stalls'> & { stalls?: readonly number[] | number | null };

function packControls(c: Controls, stalls: Stalls | null): PackedControls {
  if (c.stalls == null) return c as PackedControls;
  const shared = c.stalls.list === stalls?.list && c.stalls.n <= stalls.n;
  return { ...c, stalls: shared ? c.stalls.n : pairsOf(c.stalls) };
}

function unpackControls(c: PackedControls, stalls: Stalls | null): Controls {
  if (c.stalls == null) return c as Controls;
  const own =
    typeof c.stalls === 'number' ? { list: stalls?.list ?? [], n: c.stalls } : stallsOf(c.stalls);
  return { ...c, stalls: own };
}

/** A voice that has left, as plain data: the descriptor it was cued with, its controls and its records. */
interface PackedVoice {
  as: Described;
  start: number;
  anchorNow: number;
  anchorElapsed: number;
  rate: number;
  rateWritten?: boolean;
  skipped?: boolean;
  pendingSeek?: boolean;
  pendingKeep?: boolean;
  clockSince?: number;
  lastWay?: number;
  clockRebuilds?: number;
  laneDecision?: true | OffLane;
  ramp: { from: number; to: number; over: number } | null;
  weight: number;
  out: Ramp | null;
  back: Rise | null;
  /** Absent from a store written before a voice kept them. */
  stalls?: readonly number[] | null;
  outAt: number;
  outOver: number;
  outSet: boolean;
  rebuilds: number;
  /** Absent with no rebuild, and from a store written before it was kept. */
  rebuiltAt?: number;
  hold: number;
  /** Absent for one its arc never holds, and from a store written before a voice kept it. */
  stopsAt?: number;
  /** Absent with no release, and from a store written before an arc kept it. */
  released?: Release | null;
  /** Absent with motion never reduced, and from a store written before an arc kept it. */
  stilled?: readonly number[] | null;
  /** Absent from a store 2.0.0 or before wrote, which has the three after them in their place. */
  stints?: Stint[] | null;
  given?: number;
  stint?: number;
  past?: number;
  clocks?: Past[] | null;
  originPrefix?: Past[] | null;
  cuedAt: number;
  cueOwnerTime?: number;
  cuedSeq: number;
  /** Absent from a store written before a voice kept it. */
  cuedEarly?: boolean;
  /** Absent from a store written before a voice kept it. */
  begunSeq?: number;
  doneAt: number;
  doneSeq: number;
  /** Absent from a store written before a voice kept it. */
  doneEarly?: boolean;
  /** Absent from a store written before a voice kept it. */
  decidedAt?: number;
  opened: number;
  /** Absent from a store written before a voice kept it. */
  waitedShown?: boolean;
  pinned: number;
  /** Absent from a store written before a voice kept it. */
  offset?: number;
  latest: number;
  /** Absent from a store written before a voice kept it. */
  soonest?: number;
  /** Absent for none, and from a store written before a voice kept them. */
  cueStaggers?: Bounds;
  fitStaggers?: Bounds;
  keeping: boolean;
  first: PackedControls | null;
  log: PackedControls[] | null;
  played: boolean | undefined;
  playedAt: number;
  playedSeq: number;
  records: [Key, PackedRecord][];
  rejected?: [Key, number][];
  runs: [Key, Run, boolean?][];
  /** Borrowed velocities whose subjects had yet to acquire a numbered run. */
  loans?: [Key, BorrowedVelocity, boolean?][];
  weakKeys?: Key[];
  /** The fades are absent from a store written before a leaving kept them. */
  left: [
    Key,
    number,
    number,
    PackedRecord | null,
    boolean,
    (Parting | null)?,
    (Parted | null)?,
    number?,
  ][];
  parts: [Key, number, number, number, boolean?][];
  /** With the ramp that took the subject out; absent from a store written before a voice kept it. */
  parted: [Key, number, number, (Parting | null)?, boolean?][];
  /** Subjects met inside their stagger and unread; absent from a store written before a voice kept them. */
  met?: Key[] | null;
  /** Those read since, with the frame; absent from a store written before a voice kept them. */
  /** Each leaving's subject, frame, and the frame of its meeting, which older archives lack. */
  metRead?: [Key, number, number?][] | null;
  staggers?: PackedStaggers<Key>;
}

/**
 * Voices a history store holds whose handles something still holds, by id: a seek that revives
 * one puts it behind its handle, and needs it back if it left after the moment sought.
 */
export class Outs {
  private readonly out = new Map<
    number,
    { doneAt: number; doneSeq: number; handle: WeakRef<object> }
  >();
  private readonly gone = new FinalizationRegistry<number>((id) => {
    if (this.out.get(id)?.handle.deref() === undefined) this.out.delete(id);
  });

  /** Notes a paged voice's handle, and the latest mix time a seek finds that voice playing. */
  add(id: number, doneAt: number, doneSeq: number, h: object): void {
    this.out.set(id, { doneAt, doneSeq, handle: new WeakRef(h) });
    // A handle paged again after a seek revived it is registered once, not once a paging.
    this.gone.unregister(h);
    this.gone.register(h, id, h);
  }

  /** Takes a revived voice's handle back, undefined where none is held. */
  take(id: number): object | undefined {
    const e = this.out.get(id);
    this.out.delete(id);
    const h = e?.handle.deref();
    if (h !== undefined) this.gone.unregister(h);
    return h;
  }

  /** The id of a voice that left after `t` and that `has` lacks; undefined for none. */
  missing(t: number, seq: number | undefined, has: (id: number) => boolean): number | undefined {
    for (const [id, e] of this.out)
      if ((e.doneAt > t || (e.doneAt === t && seq !== undefined && e.doneSeq > seq)) && !has(id))
        return id;
    return undefined;
  }
}

/** Whether a voice can leave memory: it was cued with `as`, and nothing else in the mix holds it. */
function pageable<I, O>(voice: Voice<I, O>): boolean {
  return (
    voice.spec.as !== undefined &&
    voice.owner === null &&
    voice.holding === null &&
    voice.blend === null &&
    voice.answers === null &&
    voice.fitting === null
  );
}

/** A former voice's runs, saved before a later cue takes ownership of the patch. */
const archived = new WeakMap<object, Pick<PackedVoice, 'runs' | 'loans'>>();

export function archiveRuns<I, O>(mix: Mixer<I, O>, id: number): void {
  const { keys, owner } = mix;
  if (keys === null || owner === null) return;
  const voice = mix.gone.find((v) => v.id === id) ?? mix.retired.find((v) => v.id === id);
  if (voice === undefined || voice.motion === undefined || !pageable(voice)) return;
  archived.set(voice, { runs: runsOf(voice, keys), loans: loansOf(voice, keys) });
  pageVoiceReleases(voice.motion, owner, id);
}

/** A rewind made this voice own the live patch again. */
export function unarchiveRuns(voice: object): void {
  archived.delete(voice);
}

function runsOf<I, O>(voice: Voice<I, O>, keys: Keys): PackedVoice['runs'] {
  const motion = voice.motion;
  const runs: PackedVoice['runs'] = [];
  if (motion !== undefined)
    for (const subject of subjectsOf(motion)) {
      const run = motion.pack(subject);
      if (run !== undefined) runs.push([keys.key(subject), run, isObjectSubject(subject)]);
    }
  return runs;
}

function loansOf<I, O>(voice: Voice<I, O>, keys: Keys): PackedVoice['loans'] {
  const motion = voice.motion;
  let loans: NonNullable<PackedVoice['loans']> | undefined;
  if (motion !== undefined && voice.named !== null)
    for (const subject of voice.named.list) {
      const loan = motion.loanFor(subject);
      if (loan !== undefined && motion.known(subject) === undefined) {
        loans ??= [];
        loans.push([keys.key(subject), loan, isObjectSubject(subject)]);
      }
    }
  return loans;
}

/** Pages out a voice that left before `reach`; false for one that has to stay in memory. */
export function pageVoice<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, reach: number): boolean {
  if (!pageable(voice)) return false;
  const keys = mix.keys as Keys;
  let sent: SentPages | undefined;
  if (mix.sends !== null) {
    sent = new SentPages();
    const pages = new PagedLives();
    const batch = { collect: pages.add, sent };
    for (const e of voice.left?.all() ?? []) pageSends(mix, voice, e.subject, e.held, reach, batch);
    for (const key of voice.keyed ?? []) {
      const subject = keys.subject(key) as I;
      pageSends(mix, voice, subject, voice.subjects.get(subject), reach, batch);
    }
    const records = pages.packed();
    if (records.length > 0) page(mix.transport, records, reach);
  }
  const motion = voice.motion;
  if (motion !== undefined && mix.owner !== null)
    pageVoiceReleases(motion, mix.owner, voice.id, true);
  const data = packVoice(voice, keys);
  pageOut(
    mix,
    'voice',
    voice.id,
    undefined,
    [{ at: voice.doneAt, seq: voice.doneSeq }],
    () => data,
    reach,
  );
  sent?.commit();
  const h = voice.handle as VoiceHandle<I, O>;
  VoiceHandle.page(h, {
    weight: voice.weight,
    rate: h.rate,
    played: voice.settled.played === true,
    takes: takesOf(voice),
  });
  (mix.outs as Outs).add(voice.id, voice.reachedTo, voice.doneSeq, h);
  return true;
}

function packVoice<I, O>(voice: Voice<I, O>, keys: Keys): PackedVoice {
  const subjectOf = (key: Key) => keys.subject(key) as I;
  const records: [Key, PackedRecord][] = [];
  let rejected: PackedVoice['rejected'];
  for (const key of voice.keyed ?? []) {
    const held = voice.subjects.get(subjectOf(key));
    if (held?.reaches) records.push([key, packHeld(voice, held)]);
    else if (held !== undefined) {
      rejected ??= [];
      rejected.push([key, held.metSeq]);
    }
  }
  const saved = archived.get(voice);
  const { runs, loans } = saved ?? { runs: runsOf(voice, keys), loans: loansOf(voice, keys) };
  const weak = new Set<Key>();
  for (const key of voice.keyed ?? []) if (keys.weak(key)) weak.add(key);
  for (const [key, , object] of runs) if (object) weak.add(key);
  for (const [key, , object] of loans ?? []) if (object) weak.add(key);
  const keyOf = (subject: unknown) => {
    const key = keys.key(subject);
    if (isObjectSubject(subject)) weak.add(key);
    return key;
  };
  const settled = voice.settled;
  return {
    as: voice.spec.as as Described,
    start: voice.start,
    anchorNow: voice.anchorNow,
    anchorElapsed: voice.anchorElapsed,
    rate: voice.rate,
    rateWritten: voice.rateWritten,
    skipped: voice.skipped,
    pendingSeek: voice.pendingSeek,
    pendingKeep: voice.pendingKeep,
    clockSince: voice.clockSince,
    lastWay: voice.lastWay,
    clockRebuilds: voice.clockRebuilds,
    laneDecision: voice.laneDecision,
    ramp: voice.ramp,
    weight: voice.weight,
    out: voice.out,
    back: voice.back,
    stalls: pairsOf(voice.stalls),
    outAt: voice.outAt,
    outOver: voice.outOver,
    outSet: voice.outSet,
    rebuilds: voice.rebuilds,
    ...(voice.rebuiltAt > -Infinity ? { rebuiltAt: voice.rebuiltAt } : {}),
    hold: voice.hold,
    ...(voice.stopsAt < Infinity ? { stopsAt: voice.stopsAt } : {}),
    ...(voice.released === null ? {} : { released: voice.released }),
    ...(voice.stilled === null ? {} : { stilled: voice.stilled }),
    stints: voice.stints,
    given: stintCount(voice.stints),
    stint: voice.stint,
    cuedAt: voice.cuedAt,
    cueOwnerTime: voice.cueOwnerTime,
    cuedSeq: voice.cuedSeq,
    cuedEarly: cuedEarly(voice),
    begunSeq: voice.begunSeq,
    doneAt: voice.doneAt,
    doneSeq: voice.doneSeq,
    doneEarly: doneEarly(voice),
    decidedAt: voice.decidedAt,
    opened: voice.opened,
    waitedShown: voice.waitedShown,
    pinned: voice.pinned,
    offset: voice.offset,
    latest: voice.latest,
    soonest: voice.soonest,
    ...(voice.cueStaggers !== null && { cueStaggers: { ...voice.cueStaggers } }),
    ...(voice.fitStaggers !== null && { fitStaggers: voice.fitStaggers }),
    keeping: voice.keeping,
    first: voice.first && packControls(voice.first, voice.stalls),
    log: voice.log?.map((c) => packControls(c, voice.stalls)) ?? null,
    played: settled.played,
    playedAt: settled.at,
    playedSeq: settled.seq,
    records,
    rejected,
    runs,
    loans,
    left: (voice.left?.all() ?? []).map((e) => [
      keyOf(e.subject),
      e.at,
      e.seq,
      e.held === null ? null : packHeld(voice, e.held),
      e.sync,
      e.ramp,
      e.parted,
      e.order,
    ]),
    parts: [...(voice.parts ?? [])].map(([s, r]) => [keyOf(s), r.at, r.over, r.seq, r.early]),
    parted: [...(voice.parted ?? [])].map(([s, p]) => [
      keyOf(s),
      p.at,
      p.seq,
      p.ramp ?? null,
      p.early,
    ]),
    met: voice.met === null ? null : [...voice.met].map((s) => keyOf(s)),
    metRead: voice.metRead?.map((e) => [keyOf(e.subject), e.seq, e.met]) ?? null,
    staggers: voice.staggers?.pack((subject) => keyOf(subject)),
    weakKeys: [...weak],
  };
}

/** A voice a history store paged out, rebuilt from its descriptor and put back as it left. */
export function reviveVoice<I, O>(
  mix: Mixer<I, O>,
  id: number,
  d: PackedVoice,
  claimed: Set<Motions<unknown>>,
): {
  voice: Voice<I, O>;
  install: () => void;
} {
  const revive = mix.opts.history?.revive;
  if (revive === undefined) throw new Error('blits: a paged voice needs history.revive');
  let spec = readSpec(roleOf(mix, { ...(revive(d.as) as VoiceSpec<I, O>), as: d.as }));
  const supplied = motionOf<I>(spec.patch);
  const shared =
    supplied !== undefined &&
    (claimed.has(supplied as Motions<unknown>) ||
      (supplied.owner !== null && (supplied.owner !== mix.owner || supplied.ownerId !== id)));
  if (supplied !== undefined) claimed.add(supplied as Motions<unknown>);
  if (shared) spec = { ...spec, patch: historyPatch(spec.patch, supplied.copyForHistory(false)) };
  playable(mix, spec);
  motionChannel(mix.kit, spec.patch, false);
  checkWithin(mix, spec);
  const voice = new Voice<I, O>(
    id,
    spec,
    spec.patch,
    spec.fade ?? {},
    Number.NEGATIVE_INFINITY,
    d.start,
    mix.slotOf,
    mix.channels,
    mix.opts.host,
    mix.send,
    null,
    namedOf(mix, spec),
  );
  confine(mix, voice);
  voice.stints = d.given === undefined ? stintsLeft(d) : (d.stints ?? null);
  const stalls = stallsOf(d.stalls);
  voice.take({ ...d, stalls });
  voice.laneDecision = d.laneDecision;
  voice.cuedAt = d.cuedAt;
  voice.cueOwnerTime = d.cueOwnerTime;
  voice.cuedSeq = d.cuedSeq;
  noteCue(voice, d.cuedEarly ?? true);
  voice.begunSeq = d.begunSeq ?? Number.POSITIVE_INFINITY;
  voice.doneAt = d.doneAt;
  voice.doneSeq = d.doneSeq;
  noteDone(voice, d.doneEarly ?? true);
  voice.decidedAt = d.decidedAt ?? Number.NEGATIVE_INFINITY;
  voice.opened = d.opened;
  voice.waitedShown = d.waitedShown ?? false;
  voice.pinned = d.pinned;
  const anchor = spec.anchor;
  voice.placing = anchor !== undefined && (anchor.start !== undefined || anchor.in !== undefined);
  voice.offset = d.offset ?? 0;
  voice.latest = d.latest;
  voice.soonest = d.soonest ?? 0;
  voice.cueStaggers = d.cueStaggers === undefined ? null : { ...d.cueStaggers };
  voice.fitStaggers = d.fitStaggers ?? null;
  voice.keeping = d.keeping;
  voice.first = d.first && unpackControls(d.first, stalls);
  voice.log = d.log?.map((c) => unpackControls(c, stalls)) ?? null;
  end(voice);
  if (d.played !== undefined) voice.play(d.played, d.playedAt, d.playedSeq);
  voice.resolve();
  const keys = mix.keys as Keys;
  const weak = new Set(d.weakKeys);
  const subjectOf = (key: Key) => keys.subject(key, weak.has(key)) as I;
  const live = (key: Key) => keys.subject(key, weak.has(key)) !== GONE;
  const entries = <T extends [Key, ...unknown[]]>(rows: readonly T[]) =>
    rows.filter(([key]) => live(key));
  voice.keyed = new Set();
  if (d.staggers !== undefined) {
    voice.staggers = Staggers.unpack(
      { ...d.staggers, entries: d.staggers.entries.filter(({ key }) => live(key)) },
      subjectOf,
    );
  }
  for (const [key, p] of entries(d.records)) {
    const subject = subjectOf(key);
    voice.subjects.set(subject, unpackHeld(voice, p));
    rememberKey(voice, subject, key);
  }
  for (const [key, seq] of entries(d.rejected ?? [])) {
    const subject = subjectOf(key);
    const held = freshOf(voice, subject, false);
    held.metSeq = seq;
    voice.subjects.set(subject, held);
    rememberKey(voice, subject, key);
  }
  const runs = entries(d.runs);
  const loans = entries(d.loans ?? []);
  for (const [key] of runs) rememberKey(voice, subjectOf(key), key);
  voice.left = Leavings.from(
    entries(d.left).map(([key, at, seq, p, sync, ramp = null, parted = null, order]) => ({
      subject: subjectOf(key),
      at,
      seq,
      order,
      sync,
      held: p === null ? null : unpackHeld(voice, p),
      ramp,
      parted,
    })),
  );
  if (d.parts.length > 0)
    voice.parts = new Map(
      entries(d.parts).map(([key, at, over, seq, early]) => [
        subjectOf(key),
        { at, over, seq, early: early ?? undefined },
      ]),
    );
  if (d.parted.length > 0)
    voice.parted = new Map(
      entries(d.parted).map(([key, at, seq, ramp, early]) => [
        subjectOf(key),
        { at, seq, ramp: ramp ?? undefined, early: early ?? undefined },
      ]),
    );
  voice.met = d.met ? new Set(d.met.filter(live).map(subjectOf)) : null;
  voice.metRead =
    (d.metRead == null ? undefined : entries(d.metRead))?.map(([key, seq, met = -1]) => ({
      subject: subjectOf(key),
      seq,
      met,
    })) ?? null;
  return {
    voice,
    install() {
      motionChannel(mix.kit, spec.patch, true);
      const motion = voice.motion;
      if (motion !== undefined && motion.owner === null) {
        mix.owner ??= motionOwner(new WeakRef(mix));
        motion.pagedBy = mix.owner;
        motion.ownerId = voice.id;
      }
      if (motion !== undefined) {
        for (const [key, run] of runs) motion.unpack(subjectOf(key), run);
        for (const [key, loan] of loans)
          motion.lend(new Map([[subjectOf(key), loan.velocity]]), loan.rotations);
      }
      if (voice.staggers !== null && voice.staggers.size > 0) trackStaggers(mix, voice.staggers);
      watchLeavings(mix, voice);
      const h = mix.outs?.take(id) as VoiceHandle<I, O> | undefined;
      if (h === undefined) voice.handle = handle(mix, voice);
      else {
        VoiceHandle.rehome(h, voice);
        voice.handle = h;
      }
    },
  };
}

export type { PackedVoice };
