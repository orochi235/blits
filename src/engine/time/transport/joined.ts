import type { PlacedIn } from '../../history/seek/places.js';
import { calling, madeTo, stampEntry } from '../../history/tape/tape.js';
import { scoredDrop } from '../../marks/scored.js';
import { retireTap } from '../../mix/debug/tap.js';
import type { Mixer } from '../../mix/mixer.js';
import { writesStaggers } from '../../voice/stagger/ledger.js';
import type { Made } from './stamps.js';
import type { Transport } from './transport.js';

type Member = Mixer<unknown, unknown>;

/** Where on its transport's tape a mix joined: its host time, and the last call before it. */
interface Joined {
  at: number;
  u: number;
  seq: number;
  /** The stamp of the last call on the tape when it joined. */
  k: number;
  after: Made | undefined;
  /** The `Mix.call` it was made in, and which of the mixes that made. */
  run: Run | undefined;
  nth: number;
}

/** The mixes the latest run of one `Mix.call` made, and the slots every run's take. */
interface Run {
  readonly by: PlacedIn;
  mixes: Member[];
  readonly slots: number[];
  readonly journals: Member['staggerJournals'][];
}

/** The recorded frame a seek restored, and the number given to its new landing. */
const landings = new WeakMap<
  Transport,
  { u: number; seq: number; landing: number; mayReplace: boolean }
>();

export function restoreJoinOrder(t: Transport, u: number, seq: number): void {
  landings.set(t, { u, seq, landing: t.seq + 1, mayReplace: true });
}

/** The first host call after a seek can replace joins even with no calls ahead on the tape. */
export function takesJoinBranch(t: Transport): boolean {
  const at = landings.get(t);
  if (at?.mayReplace !== true) return false;
  at.mayReplace = false;
  return true;
}

const joins = new WeakMap<object, Joined>();
const runs = new WeakMap<PlacedIn, Run>();
/** Mixes a seek went back to before the call that made them, which makes others when made again. */
const remade = new WeakMap<Member, Joined>();

/**
 * Notes where `mix` joins `t`, so `joinedHere` can tell a seek back from before it. Answers the slot
 * an earlier run of the `Mix.call` it is made in gave it.
 */
export function noteJoin(t: Transport, mix: Member): number | undefined {
  const tape = t.tape;
  if (tape === undefined || t.projecting) return undefined;
  const by = calling.get(t);
  let run: Run | undefined;
  if (by !== undefined) {
    run = runs.get(by);
    if (run === undefined) {
      run = { by, mixes: [], slots: [], journals: [] };
      runs.set(by, run);
    }
  }
  const nth = run?.mixes.length ?? 0;
  run?.mixes.push(mix);
  const depth = tape.undoDepth();
  joins.set(mix, {
    at: Number.isNaN(t.now) ? Number.NEGATIVE_INFINITY : t.now,
    u: Number.isNaN(t.u) ? Number.NEGATIVE_INFINITY : t.u,
    seq: t.seq,
    k: madeTo(tape),
    after: depth === 0 ? undefined : stampEntry(t, tape, depth - 1),
    run,
    nth,
  });
  if (run === undefined) return undefined;
  const slot = run.slots[nth];
  if (slot === undefined) {
    run.slots[nth] = t.slots;
    run.journals[nth] = mix.staggerJournals;
  } else {
    const journals = run.journals[nth];
    if (journals !== undefined) mix.staggerJournals = journals;
  }
  return slot;
}

/** The mix standing for `mix`: itself, or the one its `Mix.call` made last; undefined with none since. */
export function latestOf(mix: Member): Member | undefined {
  const was = remade.get(mix);
  return was === undefined ? mix : was.run?.mixes[was.nth];
}

/**
 * As a seek goes back, the tape already there, lets go of each mix made in a `Mix.call` the tape is to
 * make again, which makes its own: off the transport or out of those a drop took off it, with no record
 * for a seek back to undo. Answers those it took off, for their bookers to be told once the seek is whole.
 */
export function dropRemade(t: Transport, seq: number): Member[] {
  const off: Member[] = [];
  const ahead = (m: Member): boolean => {
    const j = joins.get(m);
    if (j?.run === undefined || !isAhead(t, j.run.by.made)) return false;
    for (const journal of m.staggerJournals.values()) {
      writesStaggers(m, journal);
      journal.back(seq);
    }
    remade.set(m, j);
    joins.delete(m);
    return true;
  };
  const gone = new Set<Run>();
  for (const m of [...t.members, ...t.dropped.map((d) => d.mix)]) {
    const run = joins.get(m)?.run;
    if (run === undefined || !ahead(m)) continue;
    gone.add(run);
    if (!t.members.includes(m)) continue;
    takeOff(t, m, t.last);
    off.push(m);
  }
  if (gone.size === 0) return off;
  t.dropped = t.dropped.filter((d) => !remade.has(d.mix));
  for (const run of gone) run.mixes = [];
  return off;
}

/** Whether the call `made` is off the tape's made side: ahead, or on another branch. */
function isAhead(t: Transport, made: Made | undefined): boolean {
  const tape = t.tape;
  if (tape === undefined || made === undefined || made.evicted) return false;
  const i = tape.depthAt(made.k) - 1;
  return i >= tape.undoDepth() || stampEntry(t, tape, i) !== made;
}

/**
 * Whether the frame `t` stands at comes after `mix` joined, on the branch it joined: false once a
 * seek goes back before the join, and on a branch a call made before the join began.
 */
export function joinedHere(t: Transport, mix: Member): boolean {
  const join = joins.get(mix);
  if (mix.projecting && join !== undefined) return t.u >= join.u && t.projectedCall >= join.k;
  return isJoined(t, join);
}

/** A projection retains the join position of the mix it represents. */
export function copyJoin(from: object, to: object): void {
  const join = joins.get(from);
  if (join !== undefined) joins.set(to, join);
}

function isJoined(t: Transport, j: Joined | undefined): boolean {
  const tape = t.tape;
  if (j === undefined || tape === undefined || Number.isNaN(t.u)) return true;
  if (t.u < j.u) return false;
  const at = landings.get(t);
  if (t.u === j.u && at?.u === t.u && j.seq < at.landing) {
    if (j.seq > at.seq + Math.max(0, t.seq - at.landing)) return false;
  }
  const cursor = tape.undoDepth();
  // The calls up to the one it joined after, then the first call past it, made after it joined.
  const next = tape.depthAt(j.k);
  if (j.after !== undefined && !j.after.evicted) {
    if (next < 1 || next > cursor || stampEntry(t, tape, next - 1) !== j.after) return false;
  }
  if (next < cursor) {
    const first = stampEntry(t, tape, next);
    if (first !== undefined && first.s.u < j.u) return false;
  }
  return true;
}

/** Where the mix began playing in this interval, Infinity if it has yet to join this branch. */
export function playingFrom(t: Transport, mix: Member, before: number): number {
  if (t.tape === undefined) return before;
  const join = joins.get(mix);
  if (join === undefined) return before;
  if (!mix.dropped && !isJoined(t, join)) return Number.POSITIVE_INFINITY;
  return Math.max(before, join.at);
}

/** Takes `mix` off `t` as a drop does, the host time it left at being `timestamp`. */
export function takeOff(t: Transport, mix: Member, timestamp: number): void {
  t.members.splice(t.members.indexOf(mix), 1);
  scoredDrop(mix);
  mix.detach(timestamp);
  retireTap(mix);
  mix.unwait();
}

/**
 * After a call replaced the tape's future, lets go of each mix that joined on it, which no seek
 * reaches again: off the transport, with no record of a drop for a seek back to undo.
 */
export function dropReplaced(t: Transport): void {
  let any = false;
  for (const m of [...t.members]) {
    if (!joins.has(m) || joinedHere(t, m) || !t.members.includes(m)) continue;
    takeOff(t, m, t.last);
    joins.delete(m);
    any = true;
    t.unbook(m);
  }
  if (any && t.members.length === 0 && (t.rate !== 0 || t.ramping !== null)) t.woke();
}
