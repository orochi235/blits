import type { Tape } from '../../../types.js';
import type { Mixer } from '../../mix/mixer.js';
import { latestOf } from '../../time/transport/joined.js';
import { above, type Stamp } from '../../time/transport/stamps.js';
import type { Transport } from '../../time/transport/transport.js';
import { trackStaggers, writesStaggers } from '../../voice/stagger/ledger.js';
import {
  Future,
  madeBy,
  type Place,
  placedBefore,
  Staggers,
} from '../../voice/stagger/staggers.js';
import { cuedById } from '../../voice/stagger/strays.js';
import { calling, madeTo, nextStamp, projectingCall, replayPosition, stampEntry } from './tape.js';

type Member = Mixer<unknown, unknown>;

interface SavedJournal {
  readonly mix: Member;
  readonly id: number;
  readonly future: Future<unknown>;
}

/** Answers by the voice's mix slot and id, which survive replay and paging. */
type Answers = ReadonlyMap<string, SavedJournal>;

const journalKey = (slot: number, id: number): string => `${slot}:${id}`;

/**
 * The answers given after one tape entry and before any call past it, which every branch there
 * that starts later shares, but for those the live journals hold: by the place their own branch starts.
 */
interface Stretch {
  answers: Answers;
}

/** A branch the live journals do not stand for: its answers from its first call on, and the stretch before. */
export interface Filed {
  readonly own: Answers;
  readonly stretch: Stretch;
}

const NONE: Answers = new Map();

/** The transports that ever had a branch filed, so one with none pays nothing to ask. */
const branched = new WeakSet<Transport>();

/** The entry each transport's next recorded call is to replace, its answers already filed. */
const starting = new WeakMap<Transport, Stamp>();

function file(t: Transport, branch: Stamp, filed: Filed | undefined): void {
  if (branch.evicted) return;
  t.seekEffects?.keep(branch, () => {
    const was = branch.stagger;
    return () => {
      if (was === undefined || branch.evicted) delete branch.stagger;
      else branch.stagger = was;
    };
  });
  if (filed === undefined) delete branch.stagger;
  else {
    branch.stagger = filed;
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
  const out = new Map<string, SavedJournal>();
  for (const mix of t.members)
    for (const [id, journal] of mix.staggerJournals) {
      writesStaggers(mix, journal);
      const future = journal.fork(parting);
      if (future !== undefined) out.set(journalKey(mix.slot, id), { mix, id, future });
    }
  return out;
}

/** Puts `answers` back ahead of where the live journals stand. */
function rejoin(t: Transport, answers: Answers): void {
  for (const { mix: was, id, future } of answers.values()) {
    const mix = latestOf(was) ?? was;
    const voice = cuedById(mix, id) ?? mix.gone.find((v) => v.id === id);
    let journal = voice?.staggers ?? mix.staggerJournals.get(id);
    if (journal === undefined) {
      journal = new Staggers();
      journal.back(t.seq);
    }
    if (voice !== undefined) voice.staggers = journal;
    writesStaggers(mix, journal);
    journal.rejoin(future);
    trackStaggers(mix, id, journal);
  }
}

/** Splits `answers` into those made by `parting` and those made after. */
function split(answers: Answers, parting: Place): [by: Answers, after: Answers] {
  if (answers.size === 0) return [NONE, NONE];
  const by = new Map<string, SavedJournal>();
  const after = new Map<string, SavedJournal>();
  for (const [key, { mix, id, future }] of answers) {
    const [b, a] = future.split(parting);
    if (b.entries.length > 0) by.set(key, { mix, id, future: b });
    if (a.entries.length > 0) after.set(key, { mix, id, future: a });
  }
  return [by, after];
}

/** `first`'s answers and then `then`'s. */
function joined(first: Answers, then: Answers): Answers {
  if (first.size === 0) return then;
  if (then.size === 0) return first;
  const out = new Map(first);
  for (const [key, { mix, id, future }] of then) {
    const had = first.get(key);
    out.set(key, {
      mix,
      id,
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
  const filed = next.stagger;
  let owner = filed === undefined ? next : undefined;
  let stretch = filed?.stretch;
  const prev = madeTo(tape);
  for (const branch of tape.branches()) {
    if (owner !== undefined && stretch !== undefined) break;
    if (branch.current) continue;
    const id = tape.idAt === undefined ? undefined : branch.id;
    const other = t.stamps.entry(prev, branch.timestamp, id)?.s;
    if (other === undefined) continue;
    const at = other.stagger;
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
  // `projectedCall` is already past the last call while a read ahead makes the next.
  if (projectingCall(t)) return { k: t.projectedCall, t: t.now, u: t.u, seq: t.seq, call: true };
  const k = t.projecting ? t.projectedCall : (replayPosition(t)?.before ?? lastCall(t));
  return t.replaying || calling.has(t)
    ? { k: above(k), t: t.now, u: t.u, seq: t.seq, call: true }
    : { k, t: t.now, u: t.u, seq: t.seq };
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
  } else if (owner === undefined && off.size > 0) {
    // An abandoned owner can still have answers from the stretch before any saved branch.
    const k = lastCall(t);
    const answers = new Map<string, SavedJournal>();
    for (const [key, { mix, id, future }] of off) {
      const entries = future.entries.filter((entry) => entry.place.k === k);
      if (entries.length > 0) answers.set(key, { mix, id, future: new Future(entries) });
    }
    shared = answers;
  }
  const [by, after] = split(joined(shared, stretch.answers), to);
  pool(t, stretch, after);
  rejoin(t, by);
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
  const filed = next.stagger;
  if (filed === undefined) return;
  starting.delete(t);
  leaveFor(t, tape, next, startOf(t, next));
  file(t, next, undefined);
  rejoin(t, filed.own);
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
  const answers = new Map<string, SavedJournal>();
  for (const mix of t.members)
    for (const [id, journal] of mix.staggerJournals) {
      const future = journal.future();
      if (future !== undefined) answers.set(journalKey(mix.slot, id), { mix, id, future });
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
  const filed = next?.stagger;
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
  slot: number,
  id: number,
): ReturnType<Staggers<I>['queued']> {
  if (on === undefined) return journal.queued(subject);
  if (on === undefined) return journal.queued(subject);
  const key = journalKey(slot, id);
  const of = (answers: Answers) =>
    (answers.get(key)?.future as Future<I> | undefined)?.of(subject) ?? [];
  if ('live' in on) return on.answers === undefined ? journal.queued(subject) : of(on.answers);
  const saved: SavedAnswers[] = [];
  let branch: BranchAhead | undefined = on;
  while (branch !== undefined && !('live' in branch)) {
    saved.push(branch);
    branch = branch.up;
  }
  let queue = branch?.answers === undefined ? journal.queued(subject) : of(branch.answers);
  for (let i = saved.length - 1; i >= 0; i--) {
    const step = saved[i] as SavedAnswers;
    queue = [
      ...madeBy(queue, step.parting),
      ...madeBy(of(step.stretch), step.start),
      ...of(step.own),
    ];
  }
  return queue;
}
