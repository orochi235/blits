import { madeTo, stampEntry } from '../../history/tape/tape.js';
import { scoredDrop } from '../../marks/scored.js';
import { retireTap } from '../../mix/debug/tap.js';
import type { Mixer } from '../../mix/mixer.js';
import type { Made } from './stamps.js';
import type { Transport } from './transport.js';

type Member = Mixer<unknown, unknown>;

/** Where on its transport's tape a mix joined: its host time, and the last call before it. */
interface Joined {
  u: number;
  /** The stamp of the last call on the tape when it joined. */
  k: number;
  after: Made | undefined;
}

const joins = new WeakMap<Member, Joined>();

/** Notes where `mix` joins `t`, so `joinedHere` can tell a seek back from before it. */
export function noteJoin(t: Transport, mix: Member): void {
  const tape = t.tape;
  if (tape === undefined || t.replaying || t.projecting) return;
  const depth = tape.undoDepth();
  joins.set(mix, {
    u: Number.isNaN(t.u) ? Number.NEGATIVE_INFINITY : t.u,
    k: madeTo(tape),
    after: depth === 0 ? undefined : stampEntry(t, tape, depth - 1),
  });
}

/**
 * Whether the frame `t` stands at comes after `mix` joined, on the branch it joined: false once a
 * seek goes back before the join, and on a branch a call made before the join began.
 */
export function joinedHere(t: Transport, mix: Member): boolean {
  const j = joins.get(mix);
  const tape = t.tape;
  if (j === undefined || tape === undefined || Number.isNaN(t.u)) return true;
  if (t.u < j.u) return false;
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

/** Takes `mix` off `t` as a drop does, the host time it left at being `timestamp`. */
export function takeOff(t: Transport, mix: Member, timestamp: number): void {
  t.members.splice(t.members.indexOf(mix), 1);
  scoredDrop(mix);
  mix.dropped = true;
  mix.droppedAt = t.now;
  mix.droppedTimestamp = timestamp;
  mix.droppedSeq = t.seq;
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
    if (m.bookers !== null)
      for (const b of [...m.bookers]) {
        if (!m.dropped) break;
        b.sought();
      }
  }
  if (any && t.members.length === 0 && (t.rate !== 0 || t.ramping !== null)) t.woke();
}
