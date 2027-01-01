import { childTimeFor } from '../../values/motion/easing/remap.js';
import { checkpointBatches, packBatchesAfter } from '../fold/step-batches.js';
import { scoreTouched } from '../marks/scored.js';
import { clone, cloneApart, copySample } from '../mix/debug/clone.js';
import type { Mixer } from '../mix/mixer.js';
import type { Reads } from '../mix/signals/taps.js';
import type { BandMark, InputEntry, Snap, Subject } from '../subject/subject.js';
import { elapsedWith } from '../time/clock.js';
import { nowSoFar } from '../time/now.js';
import { schedule } from '../voice/due.js';
import { packControls } from '../voice/gone/controls.js';
import type { WholeRecord } from '../voice/records/record.js';
import { clearReserved } from '../voice/stagger/delay.js';
import { journalOf } from '../voice/stagger/ledger.js';
import { type Controls, none, type Voice } from '../voice/voice.js';
import type { Frames } from './frames.js';
import { logHost, packLogged, pruneHostTouches, recordHostTouch } from './host-touches.js';
import { watchLeavings } from './leave-expiry.js';
import { packHeld } from './pack.js';
import { pageOut } from './paging.js';
import { beforeRead, type Cut, clockOf, within } from './seek/cut.js';
import { Leavings } from './seek/leavings.js';
import { sampledIndex } from './sorted.js';
import { beforeVoiceBand } from './tape/outstanding.js';
import { placeOn } from './tape/stagger-branches.js';

/**
 * The last entry of a list kept in the order it was made that falls inside `cut`, an entry made
 * before its frame was read counting as `early`.
 */
export function lastWithin<T extends { seq: number; sync?: boolean; dropOrder?: number }>(
  list: readonly T[],
  cut: Cut,
): T | undefined {
  let lo = 0;
  let hi = list.length - 1;
  let found: T | undefined;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const e = list[mid] as T;
    if (within(cut, e.seq, e.sync, e.dropOrder)) {
      found = e;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

/** A voice's controls as they stood by frame `cut`: the first it had where none is that early. */
export function controlsAt(log: readonly Controls[], cut: Cut): Controls {
  return lastWithin(log, cut) ?? (log[0] as Controls);
}

/** A voice's elapsed at an earlier mix time, by the controls it had then. */
export function elapsedThen<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, t: number): number {
  const log = voice.log;
  const c = log === null ? undefined : log[sampledIndex(log, t)];
  const on = voice.owner === null ? t : ownerThen(mix, voice.owner, t);
  return elapsedWith(c ?? voice, Math.min(on, (c ?? voice).stopsAt ?? Infinity));
}

/** What an owner's clock read at an earlier mix time; apart, so `elapsedThen` stays small. */
function ownerThen<I, O>(mix: Mixer<I, O>, owner: Voice<I, O>, t: number): number {
  return childTimeFor(owner, elapsedThen(mix, owner, t));
}

/** Records a change to a voice's controls under `history`, and lets go of what it no longer reaches. */
export function noted<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  scoreTouched(mix, voice, true);
  mix.stir();
  schedule(mix, voice);
  noteControls(mix, voice);
}

const owedControls = new WeakMap<object, Set<Voice<never, never>>>();

/** Records controls without moving the score or changing when the voice next wakes. */
export function noteControls<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  const log = voice.log;
  if (log === null) return;
  voice.note(nowSoFar(mix), mix.transport.seq, beforeRead(mix), mix.transport.dropOrder);
  // A move can still be walking the entries appended since the one it saw on entry.
  if (!mix.moving) {
    sweepControls(mix, voice);
    return;
  }
  let owed = owedControls.get(mix);
  if (owed === undefined) {
    owed = new Set();
    owedControls.set(mix, owed);
  }
  owed.add(voice as unknown as Voice<never, never>);
}

/** Compacts and archives controls after the move releases its view of them. */
export function sweepMovedControls<I, O>(mix: Mixer<I, O>): void {
  const owed = owedControls.get(mix);
  if (owed === undefined) return;
  const sweep = () => {
    for (const voice of owed) {
      sweepControls(mix, voice as unknown as Voice<I, O>);
      owed.delete(voice);
    }
    owedControls.delete(mix);
  };
  const effects = mix.transport.seekEffects;
  if (effects === null) sweep();
  else effects.defer(sweep);
}

function sweepControls<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  const log = voice.log;
  if (log === null || log.length === 0) return;
  const latest = log[log.length - 1] as Controls;
  let keep = log.length - 1;
  while (
    keep > 0 &&
    log[keep - 1]?.seq === latest.seq &&
    log[keep - 1]?.sync === latest.sync &&
    (log[keep - 1]?.dropOrder ?? 0) === (latest.dropOrder ?? 0)
  )
    keep--;
  log[keep] = latest;
  log.length = keep + 1;
  const frames = mix.transport.frames;
  if (!journalChanged(log, frames, true)) return;
  const reach = mix.transport.memoryFrom();
  trimJournal(
    log,
    frames,
    (from, to) =>
      pageOut(mix, 'controls', voice.id, undefined, log.slice(from, to), pagedControls, reach),
    true,
  );
}

const pagedControls = (c: Controls) => packControls(c);

export interface ReducedFrame {
  seq: number;
  at: number;
  value: boolean;
}

/** Keeps only switches in the reducer's frame answers. */
export function noteFrameReduction<I, O>(mix: Mixer<I, O>, at: number): void {
  if (
    (mix.opts.history === undefined && mix.transport.past === undefined) ||
    typeof mix.opts.reduce !== 'function'
  )
    return;
  let log = mix.reducedFrames;
  if ((log?.at(-1)?.value ?? false) !== mix.reducedNow) {
    if (log === null) {
      log = [];
      mix.reducedFrames = log;
    }
    log.push({ seq: mix.seq, at, value: mix.reducedNow });
  }
  const frames = mix.transport.frames;
  if (log !== null && journalChanged(log, frames)) trimJournal(log, frames, () => {});
}

type JournalEntry = { seq: number; sync?: boolean };
const sweptJournal = new WeakMap<object, { cuts: number; limit: number }>();

function journalChanged(log: readonly JournalEntry[], frames: Frames, controls = false): boolean {
  const first = frames.first;
  if (first === undefined || log.length < 2) return false;
  if ((log[0] as JournalEntry).seq < first.seq) {
    let i = 1;
    if (controls) while (log[i]?.seq === log[0]?.seq) i++;
    const next = log[i];
    if (next !== undefined && next.seq + (controls && !next.sync ? 1 : 0) <= first.seq) return true;
  }
  if (frames.cuts === 0) return false;
  const swept = sweptJournal.get(log);
  return swept?.cuts !== frames.cuts || log.length > swept.limit;
}

/**
 * Each frame group supplies the retained frames before its successor. A late control successor
 * also leaves the previous group visible to its own frame's strict read.
 */
function trimJournal<T extends JournalEntry>(
  log: T[],
  frames: Frames,
  archive: (from: number, to: number) => void,
  controls = false,
): void {
  const first = frames.first?.seq ?? -Infinity;
  let prefix = 0;
  let next = 1;
  while (next < log.length) {
    const successor = log[next] as T;
    if ((log[next - 1] as T).seq === successor.seq) {
      next++;
      continue;
    }
    if (successor.seq + (controls && !successor.sync ? 1 : 0) > first) break;
    prefix = next++;
  }
  if (prefix > 0) {
    archive(0, prefix);
    if (prefix === 1) log.shift();
    else log.splice(0, prefix);
  }
  if (frames.cuts === 0) return;
  const swept = sweptJournal.get(log);
  if (swept?.cuts === frames.cuts && log.length <= swept.limit) return;

  // Work backwards so each removed range can be paged while all its successors are still known.
  // Keep any adjacent discarded range together, including both phases of each control frame.
  let end = log.length;
  let removeTo = end;
  let removeFrom = end;
  while (end > 0) {
    let from = end - 1;
    const seq = (log[from] as T).seq;
    while (from > 0 && (log[from - 1] as T).seq === seq) from--;
    const successor = log[end];
    if (
      successor !== undefined &&
      !frames.landsBetween(
        Math.max(first, seq),
        successor.seq + (controls && !successor.sync ? 1 : 0),
      )
    ) {
      if (removeFrom === removeTo) removeTo = end;
      removeFrom = from;
    } else if (removeFrom < removeTo) {
      archive(removeFrom, removeTo);
      log.splice(removeFrom, removeTo - removeFrom);
      removeFrom = removeTo;
    }
    end = from;
  }
  if (removeFrom < removeTo) {
    archive(removeFrom, removeTo);
    log.splice(removeFrom, removeTo - removeFrom);
  }
  sweptJournal.set(log, { cuts: frames.cuts, limit: Math.max(log.length * 2, 64) });
}

/**
 * Whether a record put back or read back for mix time `t` had rested by then, from `restedAt`, when
 * the live one did: a subject may have rested and moved on since, so a probe at `t` would not find
 * it at rest again. The cut comes as its fields: an object made for it each record cost `seek`
 * 10,000×3 1.2 MB a frame.
 */
export function restedBy(
  h: Subject<unknown>,
  restedAt: number,
  restedSeq: number,
  rests: Subject<unknown>['rests'],
  t: number,
  cutSeq: number,
  strict: boolean,
): void {
  h.rests = rests;
  const wasRested = restedSeq <= cutSeq && restedAt <= t;
  h.restedAt = wasRested ? restedAt : Number.NaN;
  h.restedSeq = wasRested ? restedSeq : Number.POSITIVE_INFINITY;
  if (wasRested || rests === undefined) return;
  restedIn(h, rests, t, cutSeq, strict);
}

/**
 * `restedBy`'s search of the spells a subject rested and rose from, apart so that `restedBy` stays
 * small enough to inline: called, it boxed the doubles it was handed, `seek` 10,000×3 1.4 MB a frame.
 */
function restedIn(
  h: Subject<unknown>,
  rests: NonNullable<Subject<unknown>['rests']>,
  t: number,
  cutSeq: number,
  strict: boolean,
): void {
  for (let i = rests.length - 1; i >= 0; i--) {
    const r = rests[i] as NonNullable<Subject<unknown>['rests']>[number];
    const at = r[0];
    const until = r[1];
    const from = r[4] ?? Number.NEGATIVE_INFINITY;
    if (from > cutSeq || at > t) continue;
    if (until <= t && within({ seq: cutSeq, strict }, r[2], r[3])) break;
    h.restedAt = at;
    h.restedSeq = from;
    break;
  }
}

/** A copy of the state a voice's patch keeps for a subject. */
export function copyState<I, O>(voice: Voice<I, O>, state: unknown): unknown {
  const patch = voice.patch;
  return patch.clone ? patch.clone(state) : clone(state);
}

/**
 * A copy of a subject's record that shares nothing a read could change; with `shared`, its state is
 * the record's own, for a copy that takes one of its own before it steps.
 */
export function copyHeld<I, O>(
  voice: Voice<I, O>,
  h: Subject<unknown>,
  shared = false,
  band: Pick<Subject<unknown>, 'bands' | 'bandLog'> = h,
): Subject<unknown> {
  const { kept, unkept } = keepsOf(h);
  // Every field in `record`'s order, written out: a spread with fields after it costs a third more.
  return unread({
    reaches: h.reaches,
    delay: h.delay,
    since: h.since,
    shown: h.shown,
    weight: h.weight,
    restedAt: h.restedAt,
    restedSeq: h.restedSeq,
    rests: h.rests,
    bands: band.bands?.slice() ?? null,
    state: h.state === undefined || shared ? h.state : copyState(voice, h.state),
    metSeq: h.metSeq,
    lifeOrder: h.lifeOrder,
    stepped: h.stepped,
    stepping: false,
    steppedFrom: Number.NaN,
    steppedFromAt: Number.NaN,
    steppedFromSeq: -1,
    ticks: h.ticks,
    probed: h.probed,
    provisional: false,
    delta: h.delta,
    deltaWeight: h.deltaWeight,
    stepWeight: h.stepWeight,
    stepWeightAt: h.stepWeightAt,
    phase: h.phase,
    seeks: h.seeks,
    rebuilt: h.rebuilt,
    copied: h.copied,
    base: h.base === undefined ? undefined : (copySample(h.base) as typeof h.base),
    slope: h.slope === undefined ? undefined : (copySample(h.slope) as typeof h.slope),
    keyLeaving: undefined,
    kept,
    unkept,
    keepSpans: h.keepSpans === undefined ? undefined : new Map(h.keepSpans),
    unkeptSpans: h.unkeptSpans?.slice(),
    snaps: h.snaps,
    bandLog: band.bandLog,
    from: h.from,
    unknown: h.unknown,
    inputs: h.inputs,
    replay: h.replay,
    voice: h.voice,
    next: h.next,
    version: h.version,
    roles: h.roles,
    probeRow: -1,
    probeEpoch: -1,
    held: null,
    heldEpoch: -1,
    probeOther: null,
    slot: h.slot,
    run: h.run,
    freed: h.freed,
    // In no store, so stamped by none: a store trusts its stamp to say a record is still its own.
    restored: null,
    followersMoving: 0,
  } satisfies WholeRecord);
}

/** A copy of what a record keeps through `setting.keep`. */
function keepsOf(h: Subject<unknown>): Pick<Subject<unknown>, 'kept' | 'unkept'> {
  if (h.kept === null && h.unkept === undefined) return noKeeps;
  const owners = h.kept?.keys();
  const values = h.kept === null ? null : Array.from(h.kept.values());
  const copied = clone({ values, unkept: h.unkept });
  let kept: Subject<unknown>['kept'] = null;
  if (owners !== undefined && copied.values !== null) {
    kept = new Map();
    let i = 0;
    for (const owner of owners) kept.set(owner, copied.values[i++]);
  }
  return { kept, unkept: copied.unkept };
}

const noKeeps = { kept: null, unkept: undefined };

/**
 * As `copyHeld`, written over `into`, a record nothing else holds, so a copy made in its place
 * leaves nothing new to collect. test/engine/history/history.test.ts holds this to `copyHeld` field by field.
 */
export function copyHeldInto<I, O>(
  voice: Voice<I, O>,
  h: Subject<unknown>,
  into: Subject<unknown>,
  shared = false,
): Subject<unknown> {
  into.reaches = h.reaches;
  into.delay = h.delay;
  into.since = h.since;
  into.shown = h.shown;
  into.weight = h.weight;
  into.restedAt = h.restedAt;
  into.restedSeq = h.restedSeq;
  into.rests = h.rests;
  into.bands = h.bands === null ? null : h.bands.slice();
  into.state = h.state === undefined || shared ? h.state : copyState(voice, h.state);
  into.metSeq = h.metSeq;
  into.lifeOrder = h.lifeOrder;
  into.stepped = h.stepped;
  into.stepWeight = h.stepWeight;
  into.stepWeightAt = h.stepWeightAt;
  into.ticks = h.ticks;
  into.rebuilt = h.rebuilt;
  into.copied = h.copied;
  into.base = h.base === undefined ? undefined : (copySample(h.base) as typeof h.base);
  into.slope = h.slope === undefined ? undefined : (copySample(h.slope) as typeof h.slope);
  into.keyLeaving = undefined;
  const { kept, unkept } = keepsOf(h);
  into.kept = kept;
  into.unkept = unkept;
  into.keepSpans = h.keepSpans === undefined ? undefined : new Map(h.keepSpans);
  into.unkeptSpans = h.unkeptSpans?.slice();
  into.bandLog = h.bandLog;
  into.from = h.from;
  into.unknown = h.unknown;
  into.replay = h.replay;
  into.voice = h.voice;
  into.probeRow = -1;
  into.probeEpoch = -1;
  into.held = null;
  into.heldEpoch = -1;
  into.probeOther = null;
  into.slot = h.slot;
  into.run = h.run;
  into.freed = h.freed;
  into.restored = null;
  into.followersMoving = 0;
  // `probed`, `delta`, `phase`, `seeks`, `snaps`, `inputs`, `next`, `version` and `roles` as
  // `unread` leaves them.
  return unread(into);
}

/**
 * Lets go of what a record holds from its last probe and its place in a chain, as a copy of it
 * starts: a seek puts back a record nothing else holds this way, in place of a copy.
 */
export function unread(h: Subject<unknown>): Subject<unknown> {
  h.probed = Number.NaN;
  h.provisional = false;
  h.steppedFrom = Number.NaN;
  h.steppedFromAt = Number.NaN;
  h.steppedFromSeq = -1;
  h.delta = null;
  h.deltaWeight = Number.NaN;
  h.phase = 0;
  h.seeks = 0;
  h.snaps = undefined;
  h.inputs = undefined;
  h.next = null;
  h.version = Number.NaN;
  h.roles = null;
  return h;
}

/** Under `history` with `inputs`, copies the host fields any voice reads, once a frame, when they changed. */
export function recordHost<I, O>(mix: Mixer<I, O>, subject: I, now: number): void {
  const log = mix.hostLog;
  const seq = mix.transport.seq;
  const reach = now - (mix.opts.history as { ms: number }).ms;
  pruneHostTouches(mix, reach);
  const scoped = mix.hostTouches.size > 0 && recordHostTouch(mix, subject, () => hostFields(mix));
  if (!scoped && mix.hostRead !== seq) {
    logHost(log, now, seq, hostFields(mix));
    mix.hostRead = seq;
  }
  const frames = mix.transport.frames;
  if (journalChanged(log, frames))
    trimJournal(log, frames, (from, to) =>
      pageOut(
        mix,
        'host',
        undefined,
        undefined,
        log.slice(from, to),
        packLogged,
        mix.transport.memoryFrom(),
      ),
    );
}

function hostFields<I, O>(mix: Mixer<I, O>): Record<string, unknown> {
  const host = mix.opts.host as Record<string, unknown>;
  const fields: Record<string, unknown> = Object.create(null);
  for (const v of mix.cued)
    for (const f of v.patch.reads ?? none) if (!Object.hasOwn(fields, f)) fields[f] = host[f];
  return Object.assign(Object.create(null), cloneApart(fields));
}

function sameRead(a: number | Reads, b: number | Reads): boolean {
  if (a === b) return true;
  if (typeof a === 'number' || typeof b === 'number' || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** Whether the newest entry already says a read of `value` at `at`: one of its own frame says when, too. */
function standsAs(
  prev: InputEntry | undefined,
  seq: number,
  at: number,
  value: number | Reads,
): boolean {
  return prev !== undefined && sameRead(prev.value, value) && (prev.seq !== seq || prev.at === at);
}

/** Puts an entry in, over one of its own frame. Entries are shared among records, so never written to. */
function putEntry(inputs: InputEntry[], entry: InputEntry): void {
  if (inputs[inputs.length - 1]?.seq === entry.seq) inputs[inputs.length - 1] = entry;
  else inputs.push(entry);
}

/** The last entry each mix made for a weight split into its inputs, which the next subject takes if it read the same. */
const lastSplit = new WeakMap<object, InputEntry>();

/**
 * An entry for a list of inputs' reads, one for every subject in a row that read the same.
 */
function splitEntry(mix: object, at: number, seq: number, reads: Reads): InputEntry {
  const e = lastSplit.get(mix);
  if (e !== undefined && e.seq === seq && e.at === at && sameRead(e.value, reads)) return e;
  const made = { at, seq, value: reads.slice() };
  lastSplit.set(mix, made);
  return made;
}

/** Under `history` with `inputs`, keeps what an input signal read, each time it changes; copies a list of reads. */
export function recordInput<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  value: number | Reads,
): void {
  const history = mix.opts.history;
  if (!history?.inputs || mix.projecting) return;
  const inputs = held.inputs ?? [];
  held.inputs = inputs;
  const prev = inputs[inputs.length - 1];
  const seq = mix.transport.seq;
  if (!standsAs(prev, seq, mix.sampled, value)) {
    const at = mix.sampled;
    const entry = typeof value === 'number' ? { at, seq, value } : splitEntry(mix, at, seq, value);
    putEntry(inputs, entry);
  }
  trimInputs(mix, voice, subject, held, inputs);
}

/** `recordInput` for an entry made already, which other records may hold. */
export function recordEntry<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  entry: InputEntry,
): void {
  const inputs = held.inputs ?? [];
  held.inputs = inputs;
  if (!standsAs(inputs[inputs.length - 1], entry.seq, entry.at, entry.value))
    putEntry(inputs, entry);
  trimInputs(mix, voice, subject, held, inputs);
}

function trimInputs<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  inputs: InputEntry[],
): void {
  const { frames, pager } = mix.transport;
  if (!journalChanged(inputs, frames)) return;
  // With no store, copying out what is let go cost a tenth of the frame (bench/inputs.mjs `level+rec`).
  trimJournal(
    inputs,
    frames,
    pager === null
      ? letGo
      : (from, to) =>
          pageOut(
            mix,
            'input',
            voice.id,
            mix.keys?.key(subject),
            inputs.slice(from, to),
            (e) => e.value,
            mix.transport.memoryFrom(),
            held.lifeOrder,
          ),
  );
}

const letGo = (): void => {};

/**
 * Under `history`, keeps a record's band state as this frame leaves it, once it has changed: its
 * own, and with `role`, its role's; without, the role's as last kept.
 */
export function recordBands<I, O>(
  mix: Mixer<I, O>,
  subject: I,
  held: Subject<unknown>,
  role?: Uint8Array | null,
): void {
  const history = mix.opts.history;
  if (history === undefined || mix.projecting) return;
  beforeVoiceBand(mix, held);
  const log = held.bandLog ?? [];
  held.bandLog = log;
  const prev = log[log.length - 1];
  const bands = held.bands === null ? null : held.bands.slice();
  const kept = role === undefined ? (prev?.role ?? null) : role === null ? null : role.slice();
  const seq = mix.transport.seq;
  if (prev !== undefined && prev.seq === seq) {
    prev.at = mix.sampled;
    prev.bands = bands;
    prev.role = kept;
  } else log.push({ at: mix.sampled, seq, bands, role: kept });
  const frames = mix.transport.frames;
  if (journalChanged(log, frames))
    trimJournal(log, frames, (from, to) =>
      pageOut(
        mix,
        'band',
        (held.voice as Voice<I, O>).id,
        mix.keys?.key(subject),
        log.slice(from, to),
        (e) => [e.bands && Array.from(e.bands), e.role && Array.from(e.role)],
        mix.transport.memoryFrom(),
        held.lifeOrder,
      ),
    );
}

/** The role band state this member last kept, under `history`; undefined for none. */
export function roleKept(held: Subject<unknown>): Uint8Array | null | undefined {
  const log = held.bandLog;
  return log === undefined ? undefined : log[log.length - 1]?.role;
}

/**
 * Puts a record's band state back as its log had it at the end of frame `seq`, with the log cut
 * there; a record with no log keeps what it has.
 */
export function bandsAt(h: Subject<unknown>, log: Subject<unknown>['bandLog'], seq: number): void {
  if (log === undefined) return;
  let n = log.length;
  while (n > 0 && (log[n - 1] as BandMark).seq > seq) n--;
  const mark = log[n - 1];
  h.bands = mark?.bands ? mark.bands.slice() : null;
  h.bandLog = n === 0 ? undefined : log.slice(0, n);
}

/** How far apart, in mix ms, a record's copies are kept. */
export function apart(history: { readonly every?: number }): number {
  return history.every ?? 200;
}

/**
 * A copy of a record to keep now, written over a spare the latest seek back cut, or one just let go
 * of, where it has one.
 */
function snapOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  held: Subject<unknown>,
  gone: Snap<unknown> | undefined,
): Snap<unknown> {
  const spare = voice.spares?.pop() ?? gone;
  const copied =
    spare === undefined ? copyHeld(voice, held) : copyHeldInto(voice, held, spare.held);
  // The seeks it had seen, so a record put back from the copy is checked for one sent back only
  // where a seek came after the copy, as the record it copies would be.
  copied.seeks = held.seeks;
  if (voice.patch.step !== undefined) checkpointBatches(mix, held, copied);
  // A sampler may have already advanced kept state to produce this delta.
  if (held.kept !== null && held.delta !== null) {
    copied.delta = copySample(held.delta) as typeof held.delta;
    copied.deltaWeight = held.deltaWeight;
    copied.steppedFrom = held.steppedFrom;
    copied.steppedFromAt = held.steppedFromAt;
    copied.steppedFromSeq = held.steppedFromSeq;
  }
  if (spare === undefined)
    return {
      at: mix.sampled,
      seq: mix.transport.seq,
      dropOrder: mix.transport.dropOrder,
      held: copied,
    };
  spare.at = mix.sampled;
  spare.seq = mix.transport.seq;
  spare.dropOrder = mix.transport.dropOrder;
  return spare;
}

/** Under `history`, keeps a copy of a stateful voice's record for this subject every so often. */
export function remember<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
): void {
  const history = mix.opts.history;
  if (!history || mix.projecting) return;
  if (held.metSeq === Number.POSITIVE_INFINITY) held.metSeq = mix.transport.seq;
  if (
    voice.patch.step === undefined &&
    voice.patch.state === undefined &&
    (held.kept === null || held.kept.size === 0) &&
    held.base === undefined
  )
    return;
  const snaps = held.snaps ?? [];
  held.snaps = snaps;
  const prev = snaps[snaps.length - 1];
  if (prev !== undefined && mix.sampled >= prev.at && mix.sampled - prev.at < apart(history))
    return;
  const frames = mix.transport.frames;
  let gone: Snap<unknown> | undefined;
  if (journalChanged(snaps, frames)) {
    try {
      trimJournal(snaps, frames, (from, to) => {
        if (mix.transport.pager !== null)
          pageSnaps(mix, voice, subject, held, from, to, mix.transport.memoryFrom());
        gone ??= reusable(snaps, to, from);
      });
    } catch (error) {
      // The probe has already committed its sample. Keep its checkpoint even if an older
      // checkpoint could not be archived, so reading the cached sample leaves the same history.
      try {
        keepSnap(mix, voice, held, snaps, prev, gone);
      } catch {
        // The archive error is the one that interrupted this probe.
      }
      throw error;
    }
  }
  keepSnap(mix, voice, held, snaps, prev, gone);
}

function keepSnap<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  held: Subject<unknown>,
  snaps: Snap<unknown>[],
  prev: Snap<unknown> | undefined,
  gone: Snap<unknown> | undefined,
): void {
  if (prev?.seq === mix.transport.seq && (prev.dropOrder ?? 0) === mix.transport.dropOrder) {
    const index = snaps.length - 1;
    const spare = prev.shared ? gone : reusable(snaps, snaps.length, index);
    snaps[index] = snapOf(mix, voice, held, spare);
  } else snaps.push(snapOf(mix, voice, held, gone));
}

/** Pages a record's copies from `start` to before `end`, each with the reads made up to the next. */
function pageSnaps<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  start: number,
  end: number,
  reach: number,
): void {
  const snaps = held.snaps as Snap<unknown>[];
  pageOut(
    mix,
    'snap',
    voice.id,
    mix.keys?.key(subject),
    snaps.slice(start, end),
    (e) => {
      const p = packHeld(voice, e.held, true, mix.transport.pager?.poses);
      if (e.dropOrder !== undefined) p.snapDrop = e.dropOrder;
      const next = snaps[snaps.indexOf(e) + 1];
      const batches = packBatchesAfter(mix, held, e.held, e.seq, next?.seq ?? Infinity, next?.held);
      if (batches !== undefined) p.batches = batches;
      return p;
    },
    reach,
    held.lifeOrder,
  );
}

/** The first of a list's first `n` copies no other record's list holds, made ready to be written over. */
function reusable(
  snaps: readonly Snap<unknown>[],
  n: number,
  start = 0,
): Snap<unknown> | undefined {
  for (let i = start; i < n; i++) {
    const snap = snaps[i] as Snap<unknown>;
    if (snap.shared) continue;
    snap.ahead = undefined;
    return snap;
  }
  return undefined;
}

/**
 * Under history, keeps the record a subject had when it left a voice, faded out of it or dropped,
 * for a seek or a read back to before then; without history, keeps nothing.
 */
export function leave<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown> | undefined,
  departing = true,
  drop = false,
): void {
  if (departing && !mix.projecting) {
    clearReserved(mix.transport, voice, subject);
    const journal = journalOf(mix, voice, 'write');
    if (journal !== null) {
      const { transport } = mix;
      journal.leave(
        subject,
        mix.sampled,
        transport.seq,
        transport.pager === null ? transport.memoryFrom() : -Infinity,
        transport.pager === null ? transport.frames.first?.seq : undefined,
        held?.reaches === true,
        placeOn(transport),
        drop,
      );
    }
  }
  const history = mix.opts.history;
  if (history === undefined) return;
  const ramp = voice.parts?.get(subject) ?? null;
  const parted = voice.parted?.get(subject) ?? null;
  if (held === undefined && ramp === null && parted === null) return;
  const left = voice.left ?? new Leavings<I>();
  voice.left = left;
  watchLeavings(mix, voice);
  const pager = mix.transport.pager;
  left.push({
    subject,
    order: pager === null || mix.projecting ? undefined : ++pager.order,
    at: nowSoFar(mix),
    seq: mix.transport.seq,
    sync: beforeRead(mix),
    dropOrder: mix.transport.dropOrder,
    held: held ?? null,
    ramp,
    parted,
  });
}

/**
 * The mix time a motion patch keeps a released subject from, how far back, the frame, and whether
 * the release came before anything read it, and the frames memory still holds.
 */
export function releasing<I, O>(
  mix: Mixer<I, O>,
): [at?: number, reach?: number, seq?: number, early?: boolean, frames?: Frames, clock?: object] {
  const history = mix.opts.history;
  if (history === undefined || Number.isNaN(mix.sampled)) return [];
  return [
    mix.sampled,
    mix.sampled - history.ms,
    mix.transport.seq,
    beforeRead(mix),
    mix.transport.frames,
    clockOf(mix.transport),
  ];
}
