import type { Described, OffLane, VoiceSpec } from '../../../types.js';
import type { BorrowedVelocity, MotionOwner, Run } from '../../../values/motion/laws/stretch.js';
import { historyPatch, motionOf } from '../../../values/motion/motion.js';
import type { Motions } from '../../../values/motion/motions.js';
import { pageSends, watchLeavings } from '../../history/leave-expiry.js';
import { type PackedRecord, packWhole, unpackHeld } from '../../history/pack.js';
import {
  GONE,
  isObjectSubject,
  type Key,
  type Keys,
  PagedLives,
  page,
  pageOut,
} from '../../history/paging.js';
import {
  type Cut,
  cuedEarly,
  doneEarly,
  noteCue,
  noteDone,
  within,
} from '../../history/seek/cut.js';
import { Leavings } from '../../history/seek/leavings.js';
import { Store } from '../../history/seek/store.js';
import { SentPages } from '../../history/sent-pages.js';
import { handle, readHandle } from '../../mix/hosts.js';
import type { Mixer } from '../../mix/mixer.js';
import { askIn } from '../../mix/refuse.js';
import { checkWithin, confine } from '../../mix/signals/bound.js';
import { Named } from '../../subject/named.js';
import type { Parted, Parting } from '../../subject/subject.js';
import { readSpec } from '../../time/anchor.js';
import type { Claim } from '../../time/fit.js';
import { type Past, stintsLeft } from '../../time/old-clocks.js';
import { packedSwitches, type ReducedSwitch, unpackedSwitches } from '../../time/reduced.js';
import type { Bounds, BoundsChange } from '../../time/span-staggers.js';
import { pairsOf, stallsOf } from '../../time/stalls.js';
import { restoredOrders, type Stint, stintCount } from '../../time/stints.js';
import type { StopChange } from '../../time/stops.js';
import type { DrivePoint } from '../../time/transport/drive.js';
import { motionChannel, namedOf, playable, roleOf } from '../cue.js';
import { takesOf, VoiceHandle } from '../handle.js';
import { PartedSubjects } from '../parted.js';
import { end } from '../phase.js';
import { freshOf, rememberKey } from '../records/held.js';
import { restoreStaggers } from '../stagger/ledger.js';
import { type PackedStaggers, Staggers } from '../stagger/staggers.js';
import { motionOwner } from '../stagger/strays.js';
import { type Ramp, type Release, type Rise, Voice } from '../voice.js';
import { type PackedControls, packControls, unpackControls } from './controls.js';
import { pageVoiceReleases, subjectsOf, unpageRun } from './lives.js';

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
  openingElapsed?: number;
  pendingKeep?: boolean;
  clockSince?: number;
  lastWay?: number;
  opensBack?: boolean;
  clockRebuilds?: number;
  laneDecision?: true | OffLane;
  ramp: Stint['ramp'];
  weight: number;
  /** The cue’s mute setting. Older stores omitted this for audible voices. */
  muted?: boolean;
  out: Ramp | null;
  back: Rise | null;
  /** Absent from a store written before a voice kept them. */
  stalls?: readonly number[] | null;
  outAt: number;
  outOver: number;
  outSet: boolean;
  outOnDrive?: DrivePoint;
  rebuilds: number;
  /** Absent with no rebuild, and from a store written before it was kept. */
  rebuiltAt?: number;
  hold: number;
  /** Absent for one its arc never holds, and from a store written before a voice kept it. */
  stopsAt?: number;
  stopChanges?: readonly StopChange[];
  /** Absent with no release, and from a store written before an arc kept it. */
  released?: Release | null;
  /** Absent with motion never reduced, and from a store written before an arc kept it. */
  stilled?: readonly ReducedSwitch[] | null;
  /** Absent from a store 2.0.0 or before wrote, which has the three after them in their place. */
  stints?: Stint[] | null;
  given?: number;
  stint?: number;
  past?: number;
  clocks?: Past[] | null;
  originPrefix?: Past[] | null;
  cuedAt: number;
  cuedOnDrive?: DrivePoint;
  cueOwnerTime?: number;
  cuedAfter?: number;
  joinedPlaying?: boolean;
  cuedSeq: number;
  cuedDrop?: number;
  /** Absent from a store written before a voice kept it. */
  cuedEarly?: boolean;
  /** Absent from a store written before a voice kept it. */
  begunSeq?: number;
  doneAt: number;
  doneReading?: number | undefined;
  doneSeq: number;
  doneDrop?: number;
  /** Absent from a store written before a voice kept it. */
  doneEarly?: boolean;
  /** Absent from a store written before a voice kept it. */
  decidedAt?: number;
  opened: number;
  /** Absent from a store written before a voice kept it. */
  waitedShown?: boolean;
  pinned: number;
  hostStart?: number;
  hostOut?: number;
  /** Absent from a store written before a voice kept it. */
  offset?: number;
  latest: number;
  /** Absent from a store written before a voice kept it. */
  soonest?: number;
  /** Absent for none, and from a store written before a voice kept them. */
  boundsHistory?: readonly BoundsChange[];
  fitBounds?: Bounds;
  fitLimit?: Claim['limit'];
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
  namedDelays?: [Key, number | string][];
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
    { doneAt: number; doneSeq: number; early: boolean; handle: WeakRef<object> }
  >();
  private readonly gone = new FinalizationRegistry<number>((id) => {
    if (this.out.get(id)?.handle.deref() === undefined) this.out.delete(id);
  });

  /** Notes a paged voice's handle, and the latest mix time a seek finds that voice playing. */
  add(id: number, doneAt: number, doneSeq: number, early: boolean, h: object): void {
    this.out.set(id, { doneAt, doneSeq, early, handle: new WeakRef(h) });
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
  missing(t: number, cut: Cut | undefined, has: (id: number) => boolean): number | undefined {
    for (const [id, e] of this.out)
      if ((cut === undefined ? e.doneAt > t : !within(cut, e.doneSeq, e.early)) && !has(id))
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
  const data = packVoice(mix, voice, keys);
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
    read: pagedRead(mix, voice, data, keys),
  });
  (mix.outs as Outs).add(voice.id, voice.reachedTo, voice.doneSeq, doneEarly(voice), h);
  return true;
}

/** Keeps only what a surviving shared motion needs to answer for a paged handle. */
function pagedRead<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, data: PackedVoice, keys: Keys) {
  const motion = voice.motion;
  if (motion === undefined) return undefined;
  const ref = new WeakRef(motion);
  const target = voice.spec.target;
  const named = voice.named !== null;
  const parted = voice.parted;
  const back = voice.directionAt(voice.doneAt) < 0;
  const reach = new Store<I, boolean>();
  for (const subject of voice.named?.list ?? []) reach.set(subject, true);
  for (const [key] of data.records) {
    const subject = keys.subject(key);
    if (subject !== GONE) reach.set(subject as I, true);
  }
  for (const [key] of data.rejected ?? []) {
    const subject = keys.subject(key);
    if (subject !== GONE) reach.set(subject as I, false);
  }
  return (subject: I, at: number) => {
    const shared = ref.deref();
    if (shared === undefined || parted?.has(subject) || !shared.playedElsewhere(subject, null, -1))
      return undefined;
    return readHandle(mix, () => {
      const reaches =
        reach.get(subject) ?? (!named && (target === undefined || askIn(mix, target, subject)));
      return reaches ? shared.read(subject, at, back) : undefined;
    });
  };
}

function packVoice<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, keys: Keys): PackedVoice {
  const subjectOf = (key: Key) => keys.subject(key) as I;
  const records: [Key, PackedRecord][] = [];
  let rejected: PackedVoice['rejected'];
  for (const key of voice.keyed ?? []) {
    const held = voice.subjects.get(subjectOf(key));
    if (held?.reaches) records.push([key, packWhole(mix, voice, held)]);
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
  const named = voice.named;
  const ordered = named?.ordered;
  const namedDelays =
    named && ordered
      ? named.list.map((subject, i): [Key, number | string] => {
          const delay = ordered[i] as number;
          return [keyOf(subject), Number.isFinite(delay) ? delay : String(delay)];
        })
      : undefined;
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
    openingElapsed: voice.openingElapsed,
    pendingKeep: voice.pendingKeep,
    clockSince: voice.clockSince,
    lastWay: voice.lastWay,
    opensBack: voice.opensBack,
    clockRebuilds: voice.clockRebuilds,
    laneDecision: voice.laneDecision,
    ramp: voice.ramp,
    weight: voice.weight,
    muted: voice.muted,
    out: voice.out,
    back: voice.back,
    stalls: pairsOf(voice.stalls),
    outAt: voice.outAt,
    outOver: voice.outOver,
    outSet: voice.outSet,
    ...(voice.outOnDrive === undefined ? {} : { outOnDrive: voice.outOnDrive }),
    rebuilds: voice.rebuilds,
    ...(voice.rebuiltAt > -Infinity ? { rebuiltAt: voice.rebuiltAt } : {}),
    hold: voice.hold,
    ...(voice.stopsAt < Infinity ? { stopsAt: voice.stopsAt } : {}),
    ...(voice.stopChanges === null ? {} : { stopChanges: voice.stopChanges }),
    ...(voice.released === null ? {} : { released: voice.released }),
    ...(voice.stilled === null ? {} : { stilled: packedSwitches(voice.stilled) }),
    stints: voice.stints,
    given: stintCount(voice.stints),
    stint: voice.stint,
    cuedAt: voice.cuedAt,
    ...(voice.cuedOnDrive === undefined ? {} : { cuedOnDrive: voice.cuedOnDrive }),
    cueOwnerTime: voice.cueOwnerTime,
    cuedAfter: voice.cuedAfter,
    joinedPlaying: voice.joinedPlaying,
    cuedSeq: voice.cuedSeq,
    cuedDrop: voice.cuedDrop,
    cuedEarly: cuedEarly(voice),
    begunSeq: voice.begunSeq,
    doneAt: voice.doneAt,
    doneReading: voice.doneReading,
    doneSeq: voice.doneSeq,
    doneDrop: voice.doneDrop,
    doneEarly: doneEarly(voice),
    decidedAt: voice.decidedAt,
    opened: voice.opened,
    waitedShown: voice.waitedShown,
    pinned: voice.pinned,
    ...(voice.hostStart !== undefined && { hostStart: voice.hostStart }),
    ...(voice.hostOut !== undefined && { hostOut: voice.hostOut }),
    offset: voice.offset,
    latest: voice.latest,
    soonest: voice.soonest,
    ...(voice.boundsHistory !== null && { boundsHistory: voice.boundsHistory }),
    ...(voice.fitBounds !== null && { fitBounds: voice.fitBounds }),
    ...(voice.fitLimit !== undefined && { fitLimit: voice.fitLimit }),
    keeping: voice.keeping,
    first: voice.first && packControls(voice.first, voice),
    log: voice.log?.map((c) => packControls(c, voice)) ?? null,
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
      e.held === null ? null : packWhole(mix, voice, e.held),
      e.sync,
      e.ramp,
      e.parted,
      e.order,
      e.dropOrder,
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
    namedDelays,
    weakKeys: [...weak],
  };
}

export interface RevivalMotions<I> {
  owner(owner: MotionOwner): MotionOwner;
  copy(motion: Motions<I>): Motions<I>;
}

/** A voice a history store paged out, rebuilt from its descriptor and put back as it left. */
export function reviveVoice<I, O>(
  mix: Mixer<I, O>,
  id: number,
  d: PackedVoice,
  claimed: Set<Motions<unknown>>,
  detached?: RevivalMotions<I>,
): {
  voice: Voice<I, O>;
  install: () => void;
} {
  const revive = mix.opts.history?.revive;
  if (revive === undefined) throw new Error('blits: a paged voice needs history.revive');
  let spec = roleOf(mix, { ...readSpec(revive(d.as) as VoiceSpec<I, O>), as: d.as });
  const supplied = motionOf<I>(spec.patch);
  const shared =
    supplied !== undefined &&
    (claimed.has(supplied as Motions<unknown>) ||
      (supplied.pagedBy !== null &&
        ((detached?.owner(supplied.pagedBy) ?? supplied.pagedBy) !== mix.owner ||
          supplied.ownerId !== id)));
  if (d.muted !== undefined) spec = { ...spec, muted: d.muted };
  if (supplied !== undefined) {
    if (!shared) claimed.add(supplied as Motions<unknown>);
    const copy = shared ? supplied.copyForHistory(false) : detached?.copy(supplied);
    if (copy !== undefined) spec = { ...spec, patch: historyPatch(spec.patch, copy) };
  }
  playable(mix, spec);
  motionChannel(mix.kit, spec.patch, false);
  checkWithin(mix, spec);
  const keys = mix.keys as Keys;
  const weak = new Set(d.weakKeys);
  const subjectOf = (key: Key) => keys.subject(key, weak.has(key)) as I;
  let named: Named<I> | null;
  if (spec.subjects && d.namedDelays !== undefined) {
    const delays = new Map(d.namedDelays.map(([key, delay]) => [subjectOf(key), Number(delay)]));
    named = new Named(
      spec.subjects,
      (subject) => delays.get(subject) ?? spec.stagger?.(subject) ?? 0,
      mix.recent,
      mix,
    );
  } else named = namedOf(mix, spec);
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
    named,
  );
  confine(mix, voice);
  voice.stints = d.given === undefined ? stintsLeft(d) : (d.stints ?? null);
  restoredOrders(voice.stints);
  const stalls = stallsOf(d.stalls);
  const own = { stalls, stilled: unpackedSwitches(d.stilled) };
  const log = d.log?.map((c) => unpackControls(c, own)) ?? null;
  voice.take({ ...d, ...own }, log);
  voice.laneDecision = d.laneDecision;
  voice.cuedAt = d.cuedAt;
  voice.cuedOnDrive = d.cuedOnDrive;
  voice.cueOwnerTime = d.cueOwnerTime;
  voice.cuedAfter = d.cuedAfter;
  voice.cuedSeq = d.cuedSeq;
  voice.cuedDrop = d.cuedDrop ?? 0;
  noteCue(voice, d.cuedEarly ?? true);
  voice.begunSeq = d.begunSeq ?? Number.POSITIVE_INFINITY;
  voice.joinedPlaying = d.joinedPlaying ?? voice.begunSeq === voice.cuedSeq;
  voice.doneAt = d.doneAt;
  voice.doneReading = d.doneReading;
  voice.doneSeq = d.doneSeq;
  voice.doneDrop = d.doneDrop ?? 0;
  noteDone(voice, d.doneEarly ?? true);
  voice.decidedAt = d.decidedAt ?? Number.NEGATIVE_INFINITY;
  voice.opened = d.opened;
  voice.waitedShown = d.waitedShown ?? false;
  voice.pinned = d.pinned;
  voice.hostStart = d.hostStart;
  voice.hostOut = d.hostOut;
  const anchor = spec.anchor;
  voice.placing = anchor !== undefined && (anchor.start !== undefined || anchor.in !== undefined);
  voice.offset = d.offset ?? 0;
  voice.latest = d.latest;
  voice.soonest = d.soonest ?? 0;
  const legacy = d.cueStaggers ?? d.fitStaggers;
  voice.boundsHistory =
    d.boundsHistory ??
    (legacy === undefined
      ? null
      : [{ ...legacy, place: { k: -Number.MAX_VALUE, t: d.cuedAt, u: d.cuedAt, seq: d.cuedSeq } }]);
  voice.fitBounds = d.fitBounds ?? d.fitStaggers ?? null;
  voice.keeping = d.keeping;
  voice.first = d.first && unpackControls(d.first, own);
  voice.log = log;
  end(voice);
  if (d.played !== undefined) voice.play(d.played, d.playedAt, d.playedSeq);
  voice.resolve();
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
    voice.subjects.set(subject, unpackHeld(voice, p, mix));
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
    entries(d.left).map(
      ([key, at, seq, p, sync, ramp = null, parted = null, order, dropOrder]) => ({
        subject: subjectOf(key),
        at,
        seq,
        order,
        dropOrder,
        sync,
        held: p === null ? null : unpackHeld(voice, p, mix),
        ramp,
        parted,
      }),
    ),
  );
  if (d.parts.length > 0)
    voice.parts = new Map(
      entries(d.parts).map(([key, at, over, seq, early]) => [
        subjectOf(key),
        { at, over, seq, early: early ?? undefined },
      ]),
    );
  if (d.parted.length > 0)
    voice.parted = new PartedSubjects(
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
      if (motion !== undefined) {
        mix.owner ??= motionOwner(new WeakRef(mix));
        if (motion.owner === null) motion.ownedBy(mix.owner, voice.id);
        else motion.joinedBy(mix.owner);
      }
      if (motion !== undefined) {
        mix.playedMotions.add(motion);
        for (const [key, run] of runs) motion.unpack(subjectOf(key), unpageRun(run));
        for (const [key, loan] of loans)
          motion.lend(new Map([[subjectOf(key), loan.velocity]]), loan.rotations);
      }
      restoreStaggers(mix, voice);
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
