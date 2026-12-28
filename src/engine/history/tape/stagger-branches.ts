import type { Tape } from '../../../types.js';
import type { Mixer } from '../../mix/mixer.js';
import { above, type Stamp } from '../../time/transport/stamps.js';
import type { Transport } from '../../time/transport/transport.js';
import { trackStaggers, writesStaggers } from '../../voice/stagger/ledger.js';
import {
  Future,
  madeBy,
  type Place,
  placedBefore,
  type Staggers,
} from '../../voice/stagger/staggers.js';
import { calling, madeTo, nextStamp, stampEntry } from './tape.js';

type Member = Mixer<unknown, unknown>;

/** Answers taken off the voices' journals, by journal. */
type Answers = ReadonlyMap<
  Staggers<unknown>,
  { readonly mix: Member; readonly future: Future<unknown> }
>;

/**
 * The answers given after one tape entry and before any call past it, which every branch there
 * that starts later shares, but for those the live journals hold: by the place their own branch starts.
 */
interface Stretch {
  answers: Answers;
}

/** A branch the live journals do not stand for: its answers from its first call on, and the stretch before. */
interface Filed {
  readonly own: Answers;
  readonly stretch: Stretch;
}

/**
 * Each branch the live journals do not stand for, by its first stamp, whose lifetime follows the
 * tape's eviction. Of the branches at one entry, the one with none here owns the journals'
 * future, whichever the tape has selected since: a host's `switchBranch` tells no one.
 */
const detached = new WeakMap<Stamp, Filed>();

const NONE: Answers = new Map();

/** The transports that ever had a branch in `detached`, so one with none pays nothing to ask. */
const branched = new WeakSet<Transport>();

/** The entry each transport's next recorded call is to replace, its answers already filed. */
const starting = new WeakMap<Transport, Stamp>();

function file(t: Transport, branch: Stamp, filed: Filed | undefined): void {
  t.seekEffects?.keep(branch, () => {
    const was = detached.get(branch);
    return () => {
      if (was === undefined) detached.delete(branch);
      else detached.set(branch, was);
    };
  });
  if (filed === undefined) detached.delete(branch);
  else {
    detached.set(branch, filed);
    branched.add(t);
  }
}

/** Has `stretch` hold `answers`. */
function pool(t: Transport, stretch: Stretch, answers: Answers): void {
  t.seekEffects?.keep(stretch, () => {
    const was = stretch.answers;
    return () => {
      stretch.answers = was;
    };
  });
  stretch.answers = answers;
}

/** Takes what the live journals have ahead from `parting` off them. */
function detach(t: Transport, parting: Place): Answers {
  const out = new Map<Staggers<unknown>, { mix: Member; future: Future<unknown> }>();
  for (const mix of t.members)
    for (const journal of mix.staggerJournals) {
      writesStaggers(mix, journal);
      const future = journal.fork(parting);
      if (future !== undefined) out.set(journal, { mix, future });
    }
  return out;
}

/** Puts `answers` back ahead of where the live journals stand. */
function rejoin(answers: Answers): void {
  for (const [journal, { mix, future }] of answers) {
    writesStaggers(mix, journal);
    journal.rejoin(future);
    // A journal a fork emptied is let go of.
    trackStaggers(mix, journal);
  }
}

/** Splits `answers` into those made by `parting` and those made after. */
function split(answers: Answers, parting: Place): [by: Answers, after: Answers] {
  if (answers.size === 0) return [NONE, NONE];
  const by = new Map<Staggers<unknown>, { mix: Member; future: Future<unknown> }>();
  const after = new Map<Staggers<unknown>, { mix: Member; future: Future<unknown> }>();
  for (const [journal, { mix, future }] of answers) {
    const [b, a] = future.split(parting);
    if (b.entries.length > 0) by.set(journal, { mix, future: b });
    if (a.entries.length > 0) after.set(journal, { mix, future: a });
  }
  return [by, after];
}

/** `first`'s answers and then `then`'s. */
function joined(first: Answers, then: Answers): Answers {
  if (first.size === 0) return then;
  if (then.size === 0) return first;
  const out = new Map(first);
  for (const [journal, { mix, future }] of then) {
    const had = first.get(journal);
    out.set(journal, {
      mix,
      future: had === undefined ? future : new Future([...had.future.entries, ...future.entries]),
    });
  }
  return out;
}

/**
 * At the tape's current entry, whose selected branch is `next`: the branch the live journals stand for,
 * undefined where it is gone from the tape or yet to be on it, and the stretch its branches share.
 */
function forkAt(
  t: Transport,
  tape: Tape,
  next: Stamp,
): { owner: Stamp | undefined; stretch: Stretch } {
  const filed = detached.get(next);
  let owner = filed === undefined ? next : undefined;
  let stretch = filed?.stretch;
  const prev = madeTo(tape);
  for (const branch of tape.branches()) {
    if (owner !== undefined && stretch !== undefined) break;
    if (branch.current) continue;
    const id = tape.idAt === undefined ? undefined : branch.id;
    const other = t.stamps.entry(prev, branch.timestamp, id)?.s;
    if (other === undefined) continue;
    const at = detached.get(other);
    if (at === undefined) owner ??= other;
    else stretch ??= at.stretch;
  }
  return { owner, stretch: stretch ?? { answers: NONE } };
}

/** The stamp of the last call the tape has made, one it has let go of included. */
function lastCall(t: Transport): number {
  const k = madeTo(t.tape);
  return k === Number.NEGATIVE_INFINITY ? t.stamps.floor : k;
}

/** Where a voice's `stagger` answer made on `t` now is on its tape; past the last call made, inside one. */
export function placeOn(t: Transport): Place {
  const k = lastCall(t);
  return { k: t.replaying || calling.has(t) ? above(k) : k, t: t.now, u: t.u, seq: t.seq };
}

/** Where a branch from the tape's current entry starts, its first call made at `s`. */
const startOf = (t: Transport, s: Stamp): Place => ({
  k: lastCall(t),
  t: s.at,
  u: s.u,
  seq: s.seq,
});

/** Where the branch `to` starts and the live journals' part: they were one until the earlier one's first call. */
const partingOf = (owner: Place | undefined, to: Place): Place =>
  owner !== undefined && placedBefore(owner, to, true) ? owner : to;

/**
 * Has the live journals leave the branch they stand for and hold what a branch starting at `to` shares
 * of the stretch before it. What that branch has past its first call is the caller's to put back.
 */
function leaveFor(t: Transport, tape: Tape, next: Stamp, to: Place, synced = true): void {
  const { owner, stretch } = forkAt(t, tape, next);
  const start = owner === undefined || !synced ? undefined : startOf(t, owner);
  retainAnswers(t);
  const off = detach(t, partingOf(start, to));
  let shared = NONE;
  if (owner !== undefined && start !== undefined) {
    const [by, own] = split(off, start);
    shared = by;
    file(t, owner, { own, stretch });
  }
  const [by, after] = split(joined(shared, stretch.answers), to);
  pool(t, stretch, after);
  rejoin(by);
}

/** Files the live journals' future under the branch it belongs to, for a host call that starts a new one. */
export function forkBranch(t: Transport, tape: Tape, next: Stamp): void {
  if (starting.get(t) === next) return;
  // Calls recorded before the first sync have no stamp of their own to file it under.
  const synced = stampEntry(t, tape, tape.undoDepth()) !== undefined;
  leaveFor(t, tape, next, { k: lastCall(t), t: t.now, u: t.u, seq: t.seq }, synced);
  starting.set(t, next);
}

/**
 * A host call is over. One that forked and was not recorded, since it threw or found nothing to do, left
 * the tape on its branch, so the next answer asked for puts that branch's back.
 */
export function forkEnded(t: Transport): void {
  if (t.hushed === 0) starting.delete(t);
}

/** The call that starts a branch is on the tape, so the live journals stand for it. */
export function branchStarted(t: Transport): void {
  starting.delete(t);
}

/** Has the live journals stand for the branch starting at `next`, the tape's selected one. */
export function selectBranch(t: Transport, tape: Tape, next: Stamp): void {
  const filed = detached.get(next);
  if (filed === undefined) return;
  starting.delete(t);
  leaveFor(t, tape, next, startOf(t, next));
  file(t, next, undefined);
  rejoin(filed.own);
}

/** As `selectBranch` before a live voice's answers are read, which a host's `switchBranch` may have changed. */
export function settleBranch(t: Transport): void {
  if (!branched.has(t) || t.tape === undefined) return;
  const next = nextStamp(t);
  // A call under way has left that branch, though the tape holds it until the call is recorded.
  if (next !== undefined && starting.get(t) !== next) selectBranch(t, t.tape, next);
}

interface LiveAnswers {
  readonly live: true;
  answers?: Answers;
}

/** Each projection shares the journals' current view until the journals change owners. */
const liveAnswers = new WeakMap<Transport, LiveAnswers>();

export function projectionBranch(t: Transport): BranchAhead | undefined {
  if (t.tape === undefined) return undefined;
  let live = liveAnswers.get(t);
  if (live === undefined) {
    live = { live: true };
    liveAnswers.set(t, live);
  }
  return branchAhead(t, nextStamp(t), live);
}

function retainAnswers(t: Transport): void {
  const live = liveAnswers.get(t);
  if (live === undefined) return;
  const answers = new Map<Staggers<unknown>, { mix: Member; future: Future<unknown> }>();
  for (const mix of t.members)
    for (const journal of mix.staggerJournals) {
      const future = journal.future();
      if (future !== undefined) answers.set(journal, { mix, future });
    }
  live.answers = answers;
  liveAnswers.delete(t);
}

/**
 * The branch a read ahead plays where the live journals stand for another, which it leaves alone:
 * `up` is the one it parted from, at `parting`, on the way. It starts at `start`.
 */
interface SavedAnswers {
  readonly next: Stamp;
  readonly up: BranchAhead | undefined;
  readonly parting: Place;
  readonly start: Place;
  readonly own: Answers;
  readonly stretch: Answers;
}

export type BranchAhead = LiveAnswers | SavedAnswers;

/** The branch a read ahead on `on` plays once the tape's next call is `next`. */
export function branchAhead(
  t: Transport,
  next: Stamp | undefined,
  on: BranchAhead | undefined,
): BranchAhead | undefined {
  const filed = next === undefined ? undefined : detached.get(next);
  if (next === undefined || filed === undefined || (on && 'next' in on && on.next === next))
    return on;
  const { owner } = forkAt(t, t.tape as Tape, next);
  const start = startOf(t, next);
  const parting = partingOf(owner === undefined ? undefined : startOf(t, owner), start);
  return { next, up: on, parting, start, own: filed.own, stretch: filed.stretch.answers };
}

/** What `journal` has ahead for `subject` on the branch `on`. */
export function queuedOn<I>(
  journal: Staggers<I>,
  subject: I,
  on: BranchAhead | undefined,
): ReturnType<Staggers<I>['queued']> {
  if (on === undefined) return journal.queued(subject);
  const of = (answers: Answers) =>
    (answers.get(journal as Staggers<unknown>)?.future as Future<I> | undefined)?.of(subject) ?? [];
  if ('live' in on) return on.answers === undefined ? journal.queued(subject) : of(on.answers);
  return [
    ...madeBy(queuedOn(journal, subject, on.up), on.parting),
    ...madeBy(of(on.stretch), on.start),
    ...of(on.own),
  ];
}
