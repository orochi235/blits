import { childTimeFor } from '../../values/motion/easing/remap.js';
import { packBatchesAfter } from '../fold/step-batches.js';
import { scoreTouched } from '../marks/scored.js';
import { clone, cloneApart, copySample } from '../mix/debug/clone.js';
import type { Mixer } from '../mix/mixer.js';
import type { BandMark, Snap, Subject } from '../subject/subject.js';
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
import { beforeRead, type Cut, within } from './seek/cut.js';
import { Leavings, type Paused } from './seek/leavings.js';
import { last, lastIndex } from './sorted.js';
import { placeOn } from './tape/stagger-branches.js';

/**
 * The last entry of a list kept in the order it was made that falls inside `cut`, an entry made
 * before its frame was read counting as `early`.
 */
export function lastWithin<T extends { seq: number; sync?: boolean }>(
  list: readonly T[],
  cut: Cut,
): T | undefined {
  let lo = 0;
  let hi = list.length - 1;
  let found: T | undefined;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const e = list[mid] as T;
    if (within(cut, e.seq, e.sync)) {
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

/** Deep equality over plain data, for telling whether a host field changed. */
export function same(a: unknown, b: unknown): boolean {
  return equal(a, b);
}

function equal(a: unknown, b: unknown, pairs?: Map<object, Set<object>>): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) ? !Array.isArray(b) || a.length !== b.length : Array.isArray(b))
    return false;
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  pairs ??= new Map();
  let seen = pairs.get(a);
  if (seen?.has(b)) return true;
  if (seen === undefined) {
    seen = new Set();
    pairs.set(a, seen);
  }
  seen.add(b);
  for (const k of ka)
    if (
      !Object.prototype.propertyIsEnumerable.call(b, k) ||
      !equal((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], pairs)
    )
      return false;
  return true;
}

/** A voice's elapsed at an earlier mix time, by the controls it had then. */
export function elapsedThen<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, t: number): number {
  const log = voice.log;
  const c = log === null ? undefined : last(log, t, true);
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

/** Records controls without moving the score or changing when the voice next wakes. */
export function noteControls<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  const log = voice.log;
  if (log === null) return;
  voice.note(nowSoFar(mix), mix.transport.seq, beforeRead(mix));
  const reach = mix.sampled - (mix.opts.history as { ms: number }).ms;
  prunePaused(log, mix.sampledPause(), true);
  let drop = past(log, reach);
  while (drop > 0 && log[drop - 1]?.seq === log[drop]?.seq) drop--;
  if (drop > 0) {
    pageOut(mix, 'controls', voice.id, undefined, log.slice(0, drop), pagedControls, reach);
    log.splice(0, drop);
  }
}

const pagedControls = (c: Controls) => packControls(c);

/** Lets go of unreadable frames within a pause, keeping the latest value that can seed a read. */
function prunePaused<T extends { at: number; seq: number }>(
  log: T[],
  first: Paused | undefined,
  wholeFrame = false,
): void {
  if (first === undefined) return;
  const at = first.at;
  const start = lastIndex(log, at, (e) => e.seq <= first.before) + 1;
  const end = lastIndex(
    log,
    at,
    (e) => (wholeFrame ? e.seq < first.seq : e.seq <= first.seq),
    start,
  );
  if (end > start) log.splice(start, end - start);
}

/** How many entries at the front of a list kept by time a read back to `reach` no longer needs. */
function past<T extends { at: number }>(list: readonly T[], reach: number): number {
  let n = 0;
  while (n + 1 < list.length && (list[n + 1] as T).at <= reach) n++;
  return n;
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
  const wasRested = restedAt < t || (restedAt === t && restedSeq <= cutSeq);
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
    if (until < t || (until === t && within({ seq: cutSeq, strict }, r[2], r[3]))) break;
    const from = r[4] ?? Number.NEGATIVE_INFINITY;
    if (at < t || (at === t && from <= cutSeq)) {
      h.restedAt = at;
      h.restedSeq = from;
      break;
    }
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
    bands: h.bands === null ? null : h.bands.slice(),
    state: h.state === undefined || shared ? h.state : copyState(voice, h.state),
    metSeq: h.metSeq,
    lifeOrder: h.lifeOrder,
    stepped: h.stepped,
    steppedFrom: h.steppedFrom,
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
    bandLog: h.bandLog,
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
  let refreshed: Record<string, unknown> | undefined;
  if (mix.hostTouches.size > 0) recordHostTouch(mix, subject, () => (refreshed = hostFields(mix)));
  if (mix.hostRead !== seq) {
    logHost(log, now, seq, refreshed ?? hostFields(mix));
    mix.hostRead = seq;
  }
  prunePaused(log, mix.sampledPause(now));
  const drop = past(log, reach);
  if (drop > 0) {
    pageOut(mix, 'host', undefined, undefined, log.slice(0, drop), packLogged, reach);
    log.splice(0, drop);
  }
}

function hostFields<I, O>(mix: Mixer<I, O>): Record<string, unknown> {
  const host = mix.opts.host as Record<string, unknown>;
  const fields: Record<string, unknown> = Object.create(null);
  for (const v of mix.cued)
    for (const f of v.patch.reads ?? none) if (!Object.hasOwn(fields, f)) fields[f] = host[f];
  return Object.assign(Object.create(null), cloneApart(fields));
}

/** Under `history` with `inputs`, keeps what an input signal read, each time it changes. */
export function recordInput<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  value: number,
): void {
  const history = mix.opts.history;
  if (!history?.inputs || mix.projecting) return;
  const inputs = held.inputs ?? [];
  held.inputs = inputs;
  const prev = inputs[inputs.length - 1];
  const seq = mix.transport.seq;
  if (prev?.seq === seq) prev.value = value;
  else if (prev?.value !== value) inputs.push({ at: mix.sampled, seq, value });
  prunePaused(inputs, mix.sampledPause());
  const reach = mix.sampled - history.ms;
  const drop = past(inputs, reach);
  if (drop > 0) {
    pageOut(
      mix,
      'input',
      voice.id,
      mix.keys?.key(subject),
      inputs.slice(0, drop),
      (e) => e.value,
      reach,
      held.lifeOrder,
    );
    inputs.splice(0, drop);
  }
}

/**
 * Under `history`, keeps a record's band state as this frame leaves it, once it has changed: its
 * own, and with `role`, its role's, for a role's first member; without, the role's as last kept.
 */
export function recordBands<I, O>(
  mix: Mixer<I, O>,
  subject: I,
  held: Subject<unknown>,
  role?: Uint8Array | null,
): void {
  const history = mix.opts.history;
  if (history === undefined || mix.projecting) return;
  const log = held.bandLog ?? [];
  held.bandLog = log;
  const prev = log[log.length - 1];
  const bands = held.bands === null ? null : held.bands.slice();
  const kept = role === undefined ? (prev?.role ?? null) : role === null ? null : role.slice();
  const seq = mix.transport.seq;
  if (prev !== undefined && prev.seq === seq) {
    prev.bands = bands;
    prev.role = kept;
  } else log.push({ at: mix.sampled, seq, bands, role: kept });
  prunePaused(log, mix.sampledPause());
  const reach = mix.sampled - history.ms;
  const drop = past(log, reach);
  if (drop > 0) {
    pageOut(
      mix,
      'band',
      (held.voice as Voice<I, O>).id,
      mix.keys?.key(subject),
      log.slice(0, drop),
      (e) => [e.bands && Array.from(e.bands), e.role && Array.from(e.role)],
      reach,
      held.lifeOrder,
    );
    log.splice(0, drop);
  }
}

/** The role band state a role's first member last kept, under `history`; undefined for none. */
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
  // A sampler may have already advanced kept state to produce this delta.
  if (held.kept !== null && held.delta !== null) {
    copied.delta = copySample(held.delta) as typeof held.delta;
    copied.deltaWeight = held.deltaWeight;
    copied.steppedFrom = held.steppedFrom;
  }
  if (spare === undefined) return { at: mix.sampled, seq: mix.transport.seq, held: copied };
  spare.at = mix.sampled;
  spare.seq = mix.transport.seq;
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
    (held.kept === null || held.kept.size === 0) &&
    held.base === undefined
  )
    return;
  const snaps = held.snaps ?? [];
  held.snaps = snaps;
  const prev = snaps[snaps.length - 1];
  if (prev !== undefined && mix.sampled - prev.at < apart(history)) return;
  // What falls out is the same before the push as after it, since the copy pushed is newer.
  const reach = mix.sampled - history.ms;
  const n = past(snaps, reach);
  // Keep the last snapshot before the oldest retained paused frame as its seed. Snapshots at
  // earlier mix times can still be read, even after numbered frames at this mix time expire.
  // Only snapshots at the frame's time or later can go, so most calls skip the search.
  const top = snaps[snaps.length - 1];
  const first = top !== undefined && top.at >= mix.sampled ? mix.sampledPause() : undefined;
  const start =
    first === undefined
      ? n
      : Math.max(n, lastIndex(snaps, first.at, (e) => e.seq <= first.before) + 1);
  const end =
    first === undefined ? start : lastIndex(snaps, first.at, (e) => e.seq < first.seq, start);
  if (end > start) {
    if (mix.transport.pager !== null) pageSnaps(mix, voice, subject, held, start, end, reach);
    snaps.splice(start, end - start);
  }
  let gone: Snap<unknown> | undefined;
  if (n > 0) {
    if (mix.transport.pager !== null) pageSnaps(mix, voice, subject, held, 0, n, reach);
    gone = reusable(snaps, n);
    // `shift` moves the list's start where `splice` copies what it keeps and allocates what it cuts.
    if (n === 1) snaps.shift();
    else snaps.splice(0, n);
  }
  snaps.push(snapOf(mix, voice, held, gone));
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
      const p = packHeld(voice, e.held, true);
      const to = snaps[snaps.indexOf(e) + 1]?.seq ?? Number.POSITIVE_INFINITY;
      const batches = packBatchesAfter(mix, held, e.held, e.seq, to);
      if (batches !== undefined) p.batches = batches;
      return p;
    },
    reach,
    held.lifeOrder,
  );
}

/** The first of a list's first `n` copies no other record's list holds, made ready to be written over. */
function reusable(snaps: readonly Snap<unknown>[], n: number): Snap<unknown> | undefined {
  for (let i = 0; i < n; i++) {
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
        transport.memoryFrom(),
        transport.frames.first?.seq,
        held?.reaches === true,
        placeOn(transport),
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
): [at?: number, reach?: number, seq?: number, early?: boolean, frames?: Frames] {
  const history = mix.opts.history;
  if (history === undefined || Number.isNaN(mix.sampled)) return [];
  return [
    mix.sampled,
    mix.sampled - history.ms,
    mix.transport.seq,
    beforeRead(mix),
    mix.transport.frames,
  ];
}
