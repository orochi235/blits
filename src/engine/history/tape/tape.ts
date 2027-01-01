import { Ambient } from '../../../nest.js';
import type { Tape, TapeOp } from '../../../types.js';
import { advances, landsWaiting, moveEach } from '../../mix/each.js';
import type { Mixer } from '../../mix/mixer.js';
import { dozing, sleepOf, type Woke } from '../../time/transport/doze.js';
import { dropReplaced, latestOf, takesJoinBranch } from '../../time/transport/joined.js';
import type { Pace } from '../../time/transport/pace.js';
import { above, held, jumpFrom, type Made, type Stamp } from '../../time/transport/stamps.js';
import type { Transport } from '../../time/transport/transport.js';
import { beforeRead, circumstances } from '../seek/cut.js';
import type { PlaceGroup } from '../seek/places.js';
import { branchAhead, branchStarted, forkBranch, selectBranch } from './stagger-branches.js';

/**
 * Where a recorded call is made again: on the mixes the host made it on, or, for a read ahead, on
 * its copies of them.
 */
export interface Stage {
  transport(of: Transport): Transport;
  /** The mix standing for `of`; undefined where a read ahead has no copy of it. */
  mix<I, O>(of: Mixer<I, O>): Mixer<I, O> | undefined;
}

type Member = Mixer<unknown, unknown>;

/**
 * Where a read ahead stops inside a frame it plays again, before the call at `depth`, for reads the
 * mixes in `reads` had there: each after its last call made before its read, and before its first
 * made after. Those in `calls` have one before theirs still to come.
 */
export interface ReadStop {
  readonly depth: number;
  readonly reads: ReadonlySet<number>;
  readonly calls: ReadonlySet<number>;
}

const NO_STOPS: readonly ReadStop[] = [];

/** The read phase of the calls in one projected advance. */
export interface ReplayReads {
  frame: Set<Member>;
  late: Map<Member, Pick<Stamp, 'at' | 'seq'>>;
  waiting?: Set<Member>;
}

const live: Stage = {
  transport: (of) => of,
  // What the host called on a mix a `Mix.call` has made again since stays that one's.
  mix: (of) => (latestOf(of as unknown as Member) === (of as unknown) ? of : undefined),
};

interface ReplayCall {
  transport: Transport;
  /** The transport it is made on: `transport`, or a read ahead's copy of it. */
  onto: Transport;
  outer: ReplayCall | undefined;
  stage: Stage;
  frame: Stamp;
  before: number;
  stamp: number;
  reads?: ReplayReads;
  failure?: { error: unknown };
}

const playing = new Ambient<ReplayCall | undefined>(undefined);

/** The stamps on either side of the current replayed call. */
export function replayPosition(
  transport: Transport,
): Pick<ReplayCall, 'before' | 'stamp'> | undefined {
  if (!transport.replaying) return undefined;
  for (let call = playing.now; call !== undefined; call = call.outer)
    if (call.transport === transport) return call;
  return undefined;
}

/** Whether a read ahead is making a recorded call on its copy `onto` now. */
export function projectingCall(onto: Transport): boolean {
  if (!onto.projecting) return false;
  for (let call = playing.now; call !== undefined; call = call.outer)
    if (call.onto === onto) return true;
  return false;
}

/** Refuses a recorded call a read ahead's copies cannot take. */
export function unplayable(what: string): never {
  throw new Error(
    `blits: the tape holds ${what}, which a read ahead cannot play; seek there to see it`,
  );
}

/** What a recorded call's `invert` gives: a mix goes back by restoring, never by undoing a call. */
const undone: TapeOp = { apply() {}, invert: () => undone };

/**
 * The tape `history.tape` makes for a transport, stamping each call as `Stamps` does: by the host
 * time it was made at, rising past every stamp before.
 */
export function tapeOf(transport: Transport): Tape | undefined {
  const make = transport.history?.tape;
  if (make === undefined) return undefined;
  return make(transport, {
    now: () => transport.stamps.current,
    branching: true,
    coalesceWindowMs: 0,
    onEvict: ({ id, forwardOps }) => transport.stamps.evict(id, forwardOps),
  });
}

interface Recorder {
  readonly members?: readonly Mixer<unknown, unknown>[];
  readonly tape: Tape | undefined;
  readonly replaying: boolean;
  readonly projecting: boolean;
}

/** Tapes a replay is walking. */
const walking = new Set<Tape>();

/**
 * Transports running a `Mix.call` callback, whose calls are the call's own, not taped apart, each with
 * that call, for the placements it makes.
 */
export const calling = new Map<Transport, PlaceGroup>();

/** Queues a live driver call until the debugger releases the transport. */
export const deferHeldCall = new WeakMap<
  Transport,
  (run: () => void, kind?: 'rebase') => boolean
>();

/** When a debugger is holding the clock, its seeks and calls made behind the tape are not taped. */
export const muteHeldTape = new WeakMap<Transport, () => boolean>();

/** Whether `record` keeps a call made on `on` now, so a caller can skip making one it would drop. */
export function taping(on: Recorder): boolean {
  if (on.tape === undefined || on.replaying || on.projecting) return false;
  return !calling.has((on as { transport?: Transport }).transport ?? (on as unknown as Transport));
}

/** Takes stagger answers off the future a host call will replace, keeping them with that branch. */
export function forkStaggers(on: Recorder): void {
  if (!taping(on)) return;
  const t = (on as { transport?: Transport }).transport ?? (on as unknown as Transport);
  if (muteHeldTape.get(t)?.() || replayingTape(t)) return;
  const next = nextStamp(t);
  if (next !== undefined) forkBranch(t, t.tape as Tape, next);
}

/**
 * Records a host call, which `again` makes once more when the mix plays past it after a seek, or
 * when a read ahead does, on the stage it is given. `jump` marks a seek's jump, which replays as one.
 * Answers where it was made; undefined where the tape keeps none, or before the first sync. `recorded`
 * is given how to ask whether the path the tape is on holds the call, once it does.
 */
export function record(
  on: Recorder,
  label: string,
  again: (stage: Stage) => void,
  jump = false,
  sleeping?: ReadonlySet<Member>,
  groupPhase?: ReadonlyMap<number, boolean>,
  recorded?: (ahead: () => boolean) => void,
): Made | undefined {
  const tape = on.tape;
  if (tape === undefined || !taping(on)) return undefined;
  const t = (on as { transport?: Transport }).transport ?? (on as unknown as Transport);
  if (muteHeldTape.get(t)?.()) return undefined;
  forkStaggers(on);
  const mixes =
    sleeping === undefined ? [...(on.members ?? [on as unknown as Member])] : [...t.members];
  const slept = sleeping ?? (on.members === undefined ? mixes.filter(dozing) : []);
  const sleeps = new Map<number, Woke>();
  for (const m of slept) sleeps.set(m.slot, sleepOf(m));
  const grouped = groupPhase !== undefined;
  const phase = groupPhase ?? new Map(mixes.map((m) => [m.slot, beforeRead(m)]));
  const op: TapeOp = {
    label,
    apply() {
      const call = playing.now;
      const stage = call?.stage ?? live;
      const onto = stage.transport(t);
      if (call?.reads !== undefined)
        for (const m of mixes) if (phase.get(m.slot) === false) call.reads.late.set(m, call.frame);
      const prior =
        grouped && stage === live ? onto.members.map((m) => [m, m.looked] as const) : undefined;
      if (prior !== undefined) for (const [m] of prior) m.looked = false;
      try {
        circumstances.within({ transport: onto, phase, grouped, sleeps }, () =>
          makeAgain(again, stage, call),
        );
      } finally {
        if (prior !== undefined) for (const [m, looked] of prior) m.looked ||= looked;
      }
    },
    invert: () => undone,
  };
  const prev = madeTo(tape);
  const depth = tape.undoDepth();
  const first = depth > 0 ? tape.timestampAt(0) : undefined;
  const second = first === undefined ? undefined : stampEntry(t, tape, 1);
  const early: number[] = [];
  const late: number[] = [];
  for (const [slot, before] of phase) (before ? early : late).push(slot);
  const earlySlots = early.length === 0 ? undefined : early;
  const lateSlots = late.length === 0 ? undefined : late;
  const made = t.stamps.mint(prev, { at: t.now, u: t.u, seq: t.seq, jump, earlySlots, lateSlots });
  if (made !== undefined) {
    // A tape's operation owns its stamp even when the index can keep it only weakly.
    t.stamps.register(op, made);
    const previous = stampEntry(t, tape, depth - 1);
    if (previous !== undefined) made.previous = new WeakRef(previous);
  }
  const evictions = t.stamps.evictions;
  const cutting = nextStamp(t) !== undefined;
  const wakes = t.stamps.recordEntry(tape, op, label);
  if (cutting) branchStarted(t);
  const id = tape.idAt?.(tape.undoDepth() - 1);
  if (made !== undefined) {
    t.stamps.put(made, id);
    t.stamps.frameCall = made.s;
  }
  const oldest = tape.timestampAt(0);
  if (oldest !== undefined && first !== undefined && oldest > first && tape.undoDepth() <= depth) {
    let head = second?.k === oldest ? second : made;
    while (head !== undefined && head.k > oldest) head = head.previous?.deref();
    const newHead = head?.k === oldest ? head : undefined;
    const prior = newHead?.previous?.deref();
    if (newHead !== undefined)
      t.stamps.moveWakes(newHead.prev, prior?.wakes ?? (prior && wakes?.get(prior)));
    t.stamps.prune(oldest, newHead, t.stamps.evictions > evictions);
  }
  if (recorded !== undefined) {
    const stamp = madeTo(tape);
    recorded(() => {
      const i = tape.depthAt(stamp) - 1;
      // Before the first sync no call has a stamp of its own.
      if (made !== undefined) return stampEntry(t, tape, i) === made;
      return tape.timestampAt(i) === stamp && (id === undefined || tape.idAt?.(i) === id);
    });
  }
  const replacedJoins = takesJoinBranch(t);
  if (cutting || replacedJoins) dropReplaced(t);
  if (cutting) t.parked.settle(t);
  return made;
}

/**
 * Makes a recorded call again. What it throws is kept for `replay` to throw once the tape has moved
 * past the call: thrown inside the tape's `redo`, it could leave the tape without the entry. It counts
 * as made, since what it did before it threw stands, and a seek that fails puts the tape back.
 */
function makeAgain(
  again: (stage: Stage) => void,
  stage: Stage,
  call: ReplayCall | undefined,
): void {
  if (call === undefined) {
    again(stage);
    return;
  }
  try {
    again(stage);
  } catch (e) {
    call.failure ??= { error: e };
  }
}

/** Whether a replay is already walking this transport's tape. */
export function replayingTape(transport: Transport): boolean {
  const tape = transport.tape;
  return tape !== undefined && walking.has(tape);
}

/** Where the next call the tape holds ahead was made; undefined with none ahead. */
export function nextStamp(transport: Transport): Stamp | undefined {
  const tape = transport.tape;
  if (tape === undefined) return undefined;
  const k = tape.timestampAt(tape.undoDepth());
  return k === undefined
    ? undefined
    : transport.stamps.of(madeTo(tape), k, tape.idAt?.(tape.undoDepth()));
}

/**
 * The mix times from `from` to `to` that the calls on the tape's current path, made and ahead, were
 * made at, ascending.
 */
export function callTimes(transport: Transport, from: number, to: number): number[] {
  const times = new Set<number>();
  const tape = transport.tape;
  if (tape !== undefined)
    for (let i = 0; tape.timestampAt(i) !== undefined; i++) {
      const at = stampEntry(transport, tape, i)?.s.at;
      if (at !== undefined && at >= from && at <= to) times.add(at);
    }
  return [...times].sort((a, b) => a - b);
}

/** Where the call at depth `i` on the tape's current path was made. */
export function stampEntry(transport: Transport, tape: Tape, i: number): Made | undefined {
  const k = tape.timestampAt(i);
  if (k === undefined) return undefined;
  return transport.stamps.entry(
    tape.timestampAt(i - 1) ?? Number.NEGATIVE_INFINITY,
    k,
    tape.idAt?.(i),
  );
}

/**
 * The stops a read ahead makes in the frame `seq`, whose first call the tape holds next: as few as
 * give every mix with a call made after its read that frame a stop between its calls before and it.
 */
function readStops(transport: Transport, tape: Tape, seq: number): readonly ReadStop[] {
  const from = tape.undoDepth();
  const calls: Stamp[] = [];
  let late = false;
  for (let i = from; ; i++) {
    const s = stampEntry(transport, tape, i)?.s;
    if (s?.seq !== seq) break;
    late ||= s.lateSlots !== undefined;
    calls.push(s);
  }
  if (!late) return NO_STOPS;
  // The last call made before each mix's read; -1 for one read as the frame opened.
  const lastEarly = new Map<number, number>();
  for (const slot of calls.at(-1)?.readSlots ?? []) lastEarly.set(slot, -1);
  for (const s of calls) for (const slot of s.lateSlots ?? []) lastEarly.set(slot, -1);
  calls.forEach((s, i) => {
    for (const slot of s.earlySlots ?? []) if (lastEarly.has(slot)) lastEarly.set(slot, i);
  });
  const stops: ReadStop[] = [];
  calls.forEach((s, i) => {
    if (!s.lateSlots?.some((slot) => lastEarly.has(slot))) return;
    const reads = new Set<number>();
    for (const [slot, at] of lastEarly)
      if (at < i) {
        reads.add(slot);
        lastEarly.delete(slot);
      }
    stops.push({ depth: from + i, reads, calls: new Set(lastEarly.keys()) });
  });
  return stops;
}

/** Prune using the path that was selected before the tape discarded its fork points. */
export function pruneTape(transport: Transport, tape: Tape, from: number): void {
  let i = 0;
  if (tape.timestampAt(i) !== undefined) {
    i = tape.depthAt(-above(-from));
  }
  const first = stampEntry(transport, tape, i);
  const last = tape.timestampAt(i - 1);
  const wakes = stampEntry(transport, tape, i - 1)?.wakes;
  const evictions = transport.stamps.evictions;
  tape.prune(from);
  const oldest = tape.timestampAt(0);
  if (oldest === undefined || oldest >= from) {
    if (last !== undefined) transport.stamps.moveWakes(last, wakes);
    transport.stamps.prune(from, first, transport.stamps.evictions > evictions);
  }
  // With none left, no call holds what came before it.
  if (oldest === undefined && last !== undefined) transport.stamps.floor = last;
}

/** The stamp of the last call the tape has made, so a frame knows where on the tape it began. */
export function madeTo(tape: Tape | undefined): number {
  if (tape === undefined) return Number.NEGATIVE_INFINITY;
  return tape.timestampAt(tape.undoDepth() - 1) ?? Number.NEGATIVE_INFINITY;
}

/**
 * Begins a frame on `onto` at host time `at` and mix time `now`, and moves its mixes there. The
 * frame begins before they move, as a sync's does, so a voice that ends moving there leaves in this
 * frame, not the one before. It moves the mixes the sync it plays again did: `u` is where host time
 * stood before any frame, and `lands` a rebasing sync's own frame.
 */
function begin(
  onto: Transport,
  at: number,
  now: number,
  lands: boolean,
  u: number,
  syncing: boolean,
): void {
  const was = onto.now;
  const to = now > was ? now : was;
  const later = at !== (Number.isNaN(onto.ticked) ? u : onto.ticked);
  onto.u = at;
  const openWithMove = syncing && onto.members.length > 0 && !Number.isNaN(to);
  if (!openWithMove) onto.tick(to);
  // Before the first sync there is no mix time to move to.
  if (!Number.isNaN(to)) {
    const waiting = landsWaiting(later, onto.pace !== null, lands);
    moveEach(onto.members, to, (m) => advances(m, was, to, waiting), openWithMove);
  }
  // With no mix on it to move, its clock still moves.
  onto.now = to;
  onto.begins();
}

/** The host time at which the mix clock reads `t`, under the rate it has now. */
export function hostAt(clock: { readonly pace: Pace | null }, t: number): number {
  return clock.pace === null ? t : clock.pace.timeOf(t);
}

/**
 * The host time a move ahead to mix time `t` lands at: never behind the clock's own, since rate 0
 * reads `t` at every host time from the earliest `hostAt` gives, and a call stamped earlier than
 * one already on the tape would cut it out of order.
 */
export function hostAhead(
  clock: { readonly pace: Pace | null; readonly u: number },
  t: number,
): number {
  const at = hostAt(clock, t);
  return clock.u > at ? clock.u : at;
}

/**
 * Makes the recorded calls `due` by where each was made again, each frame's in a frame of its own
 * with every mix on the transport moved to the mix time it stood at then, as the host made them.
 * A frame plays at its own host time where the clock has not passed it, and a held step on
 * otherwise; where the clock reads another mix time there, a jump since parted them, and it is
 * made to read the recorded one. Answers the host time of the last frame it played, NaN for none.
 * Given `onto` and the stage of its copies, it makes them on those, and the caller puts the tape
 * back. `lands` is a sync's own frame landing what waits with the mix clock standing still, as a
 * rebase's does. A read ahead passes `reads`, to stop where each mix was read among a frame's calls
 * and be told which were, and `pausedStop`, to stop between frames at the same mix time when it says
 * a read there can settle a fade.
 */
export function replay(
  transport: Transport,
  due: (s: Stamp) => boolean,
  onto: Transport = transport,
  on: Stage = live,
  lands = false,
  pausedStop?: () => boolean,
  reads?: ReplayReads,
  syncing = false,
): number {
  const tape = transport.tape;
  // A sync or read a replayed call makes would replay that call again, which the tape still holds.
  if (tape === undefined || walking.has(tape)) return Number.NaN;
  const u = onto.u;
  let last = Number.NaN;
  let prev: Stamp | undefined;
  let seq = onto.pausedReplay?.seq ?? Number.NaN;
  let stops = onto.pausedReplay?.stops ?? NO_STOPS;
  onto.pausedReplay = null;
  walking.add(tape);
  try {
    for (;;) {
      const k = tape.timestampAt(tape.undoDepth());
      if (k === undefined) return last;
      const s = transport.stamps.of(madeTo(tape), k, tape.idAt?.(tape.undoDepth()));
      if (!due(s)) return last;
      if (on === live) selectBranch(transport, tape, s);
      else onto.branch = branchAhead(transport, s, onto.branch);
      if (
        pausedStop !== undefined &&
        prev !== undefined &&
        s.seq !== seq &&
        s.at === prev.at &&
        pausedStop()
      )
        return last;
      prev = s;
      if (s.seq !== seq) {
        seq = s.seq;
        // A jump left the frame the host made it in, a held step before it, which plays first.
        const step = s.held ?? held(s.u);
        const from = s.jump ? jumpFrom(s) : s.u - step;
        if (s.jump && from > onto.ticked && transport.drive === null) {
          last = from;
          begin(
            onto,
            from,
            onto.pace === null ? from : onto.pace.reading(from),
            lands && from === u,
            u,
            syncing,
          );
        }
        // Off the recorded run, its host time says nothing of where the clock stands.
        const off = s.u < onto.ticked;
        const at = off ? onto.ticked + held(onto.ticked) : s.u;
        onto.u = at;
        let now = onto.pace === null ? at : onto.pace.reading(at);
        // A rebase's hold a seek back cut is held again, as a jump's is; one still on the pace is not.
        const rehold = s.held !== undefined && !s.jump && now !== s.at;
        const stepped = s.jump || rehold;
        // A rate the host set after a seek back is not on the tape, so the run it led to reads otherwise
        // here too, by more than the steps some jumps held the clock for.
        const strayed = Math.abs(now - s.at) > 64 * held(at);
        if (
          (off || stepped || strayed || transport.drive !== null) &&
          now !== s.at &&
          s.at > Number.NEGATIVE_INFINITY
        ) {
          // A jump or a rebase on the recorded run held the clock, any ramp with it, for a step
          // before the frame.
          if (syncing) onto.skipPlayback(s.jump ? onto.now : Math.max(onto.now, now), s.at);
          onto.fix(s.at, stepped && !off && transport.drive === null ? from : at);
          now = s.at;
        }
        // A jump or a rebase moved host time a held step past the host's clock; so does its replay.
        if (stepped && !(syncing && s.rebaseGap !== undefined)) onto.lag += step;
        if (syncing && s.rebaseGap !== undefined) {
          if (onto.replayRebaseSeq !== s.seq) {
            const elapsed = Math.min(s.rebaseGap, Math.max(0, u + onto.lag - at));
            onto.lag -= elapsed;
            onto.replayRebaseGap = s.rebaseGap - elapsed;
            onto.replayRebaseSeq = s.seq;
          }
          if (onto.replayRebaseGap > 0) return last;
        }
        last = at;
        begin(onto, at, now, lands && at === u, u, syncing);
        if (reads !== undefined) stops = readStops(transport, tape, seq);
      }
      if (reads !== undefined) {
        const stop = stops[0];
        if (stop?.depth === tape.undoDepth()) {
          for (const m of transport.members)
            if (stop.reads.has(m.slot)) reads.frame.add(m);
            else if (stop.calls.has(m.slot)) {
              reads.frame.delete(m);
              reads.waiting ??= new Set();
              reads.waiting.add(m);
            }
          onto.pausedReplay = { seq, stops: stops.slice(1) };
          return last;
        }
      }
      const beforeReplay = transport.replaying;
      const call: ReplayCall = {
        transport,
        onto,
        outer: playing.now,
        stage: on,
        frame: s,
        before: madeTo(tape),
        stamp: k,
        reads,
      };
      transport.replaying = true;
      if (onto.projecting) onto.projectedCall = above(onto.projectedCall);
      try {
        playing.within(call, () => tape.redo());
        if (call.failure !== undefined) throw call.failure.error;
        if (reads !== undefined && s.readSlots !== undefined)
          for (const m of transport.members)
            if (s.readSlots.includes(m.slot) && reads.late.get(m)?.seq !== s.seq)
              reads.frame.add(m);
      } finally {
        if (onto.projecting) onto.projectedCall = madeTo(tape);
        transport.replaying = beforeReplay;
      }
    }
  } finally {
    walking.delete(tape);
    onto.u = u;
  }
}
