import type { Tape } from '../../../types.js';
import type { Mixer } from '../../mix/mixer.js';
import { above, type Stamp } from '../../time/transport/stamps.js';
import type { Transport } from '../../time/transport/transport.js';
import { trackStaggers } from '../../voice/stagger/ledger.js';
import { Future, type Place, type Staggers } from '../../voice/stagger/staggers.js';
import type { SeekEffects } from '../seek/effects.js';
import { calling, madeTo, nextStamp, stampEntry } from './tape.js';

/** The answers each voice's journal had ahead on one branch of the tape, taken off it. */
type BranchStaggers = ReadonlyMap<
  Staggers<unknown>,
  { readonly mix: Mixer<unknown, unknown>; readonly future: Future<unknown> }
>;

/**
 * The answers of every branch the live journals do not stand for, by the branch's first stamp, whose
 * lifetime follows the tape's eviction. Of the branches at one entry, the one with none here owns
 * the journals' future, whichever the tape has selected since: a host's `switchBranch` tells no one.
 */
const detached = new WeakMap<Stamp, BranchStaggers>();

const NO_FUTURE = new Future<unknown>([]);

/** The transports that ever had a branch in `detached`, so one with none pays nothing to ask. */
const branched = new WeakSet<Transport>();

/** The entry each transport's next recorded call is to replace, its answers already filed. */
const starting = new WeakMap<Transport, Stamp>();

/** What a forward seek puts back if it throws: each branch's answers as they were before it. */
const seeking = new WeakMap<Transport, Map<Stamp, BranchStaggers | undefined>>();

function keep(t: Transport, branch: Stamp, answers: BranchStaggers | undefined): void {
  const was = seeking.get(t);
  if (was !== undefined && !was.has(branch)) was.set(branch, detached.get(branch));
  if (answers === undefined) detached.delete(branch);
  else {
    detached.set(branch, answers);
    branched.add(t);
  }
}

/** Takes what the live journals have ahead from `parting` off them, for the branch that owns it. */
function detach(t: Transport, parting: Place): BranchStaggers {
  const out = new Map<
    Staggers<unknown>,
    { mix: Mixer<unknown, unknown>; future: Future<unknown> }
  >();
  for (const mix of t.members)
    for (const journal of mix.staggerJournals) {
      const future = journal.fork(parting);
      if (future !== undefined) out.set(journal, { mix, future });
    }
  return out;
}

/** The branch the live journals stand for, of those at the tape's current entry, `next` its selected one. */
function ownerOf(t: Transport, tape: Tape, next: Stamp): Stamp | undefined {
  if (!detached.has(next)) return next;
  const prev = madeTo(tape);
  for (const branch of tape.branches()) {
    if (branch.current) continue;
    const id = tape.idAt === undefined ? undefined : branch.id;
    const other = t.stamps.entry(prev, branch.timestamp, id)?.s;
    if (other !== undefined && !detached.has(other)) return other;
  }
  // Its branch has been evicted.
  return undefined;
}

/** Where a voice's `stagger` answer made on `t` now is on its tape; past the last call made, inside one. */
export function placeOn(t: Transport): Place {
  const k = madeTo(t.tape);
  return { k: t.replaying || calling.has(t) ? above(k) : k, t: t.now };
}

/** Where the selected branch `next` and `other` part: they were one until a host call, the earlier one, was made. */
function partingOf(tape: Tape, next: Stamp, other: Stamp | undefined): Place {
  return { k: madeTo(tape), t: other === undefined ? next.at : Math.min(next.at, other.at) };
}

/** Files the live journals' future under the branch it belongs to, for a host call that starts a new one. */
export function forkBranch(t: Transport, tape: Tape, next: Stamp): void {
  // Calls recorded before the first sync have no stamp of their own to file it under.
  const owner =
    stampEntry(t, tape, tape.undoDepth()) === undefined ? undefined : ownerOf(t, tape, next);
  const answers = detach(t, { k: madeTo(tape), t: t.now });
  if (owner !== undefined) keep(t, owner, answers);
  starting.set(t, next);
}

/** The call that starts a branch is on the tape, so the live journals stand for it. */
export function branchStarted(t: Transport): void {
  starting.delete(t);
}

/** Has the live journals stand for the branch starting at `next`, the tape's selected one. */
export function selectBranch(t: Transport, tape: Tape, next: Stamp): void {
  const answers = detached.get(next);
  if (answers === undefined) return;
  starting.delete(t);
  const owner = ownerOf(t, tape, next);
  const outgoing = detach(t, partingOf(tape, next, owner));
  if (owner !== undefined) keep(t, owner, outgoing);
  keep(t, next, undefined);
  for (const [journal, { mix, future }] of answers) {
    journal.rejoin(future);
    // A journal a fork emptied is let go of.
    trackStaggers(mix, journal);
  }
}

/** As `selectBranch` before a live voice's answers are read, which a host's `switchBranch` may have changed. */
export function settleBranch(t: Transport): void {
  if (!branched.has(t) || t.tape === undefined) return;
  const next = nextStamp(t);
  // A call under way has left that branch, though the tape holds it until the call is recorded.
  if (next !== undefined && starting.get(t) !== next) selectBranch(t, t.tape, next);
}

/**
 * The branch a read ahead plays where the live journals stand for another, which it leaves alone:
 * `up` is the one it parted from, at `parting`, on the way.
 */
export interface BranchAhead {
  readonly next: Stamp;
  readonly up: BranchAhead | undefined;
  readonly parting: Place;
  readonly answers: BranchStaggers;
}

/** The branch a read ahead on `on` plays once the tape's next call is `next`. */
export function branchAhead(
  t: Transport,
  next: Stamp | undefined,
  on: BranchAhead | undefined,
): BranchAhead | undefined {
  const answers = next === undefined ? undefined : detached.get(next);
  if (next === undefined || answers === undefined || on?.next === next) return on;
  const tape = t.tape as Tape;
  return { next, up: on, parting: partingOf(tape, next, ownerOf(t, tape, next)), answers };
}

/** What `journal` has ahead for `subject` on the branch `on`. */
export function queuedOn<I>(
  journal: Staggers<I>,
  subject: I,
  on: BranchAhead | undefined,
): ReturnType<Staggers<I>['queued']> {
  if (on === undefined) return journal.queued(subject);
  const shared = queuedOn(journal, subject, on.up);
  const future = on.answers.get(journal as Staggers<unknown>)?.future ?? NO_FUTURE;
  return (future as Future<I>).after(shared, on.parting, subject);
}

/** Has a forward seek that throws put the journals and the branches' answers back as they stand. */
export function guardBranches(t: Transport, effects: SeekEffects): void {
  if (!branched.has(t)) return;
  const branches = new Map<Stamp, BranchStaggers | undefined>();
  seeking.set(t, branches);
  const restores = new Map<Staggers<unknown>, () => void>();
  for (const mix of t.members)
    for (const journal of mix.staggerJournals) restores.set(journal, journal.save());
  effects.defer(
    () => seeking.delete(t),
    () => {
      seeking.delete(t);
      for (const [branch, answers] of branches)
        if (answers === undefined) detached.delete(branch);
        else detached.set(branch, answers);
      for (const mix of t.members)
        for (const journal of mix.staggerJournals) if (!restores.has(journal)) journal.clear();
      for (const restore of restores.values()) restore();
    },
  );
}
