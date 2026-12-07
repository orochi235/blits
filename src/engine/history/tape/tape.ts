import type { Tape, TapeOp } from '../../../types.js';
import type { Mixer } from '../../mix/mixer.js';
import { move, waits } from '../../mix/move.js';
import { dozing, type Woke } from '../../time/transport/doze.js';
import type { Pace } from '../../time/transport/pace.js';
import { held, type Stamp } from '../../time/transport/stamps.js';
import type { Transport } from '../../time/transport/transport.js';
import { beforeRead, replayedBeforeRead } from '../seek/cut.js';

/**
 * Where a recorded call is made again: on the mixes the host made it on, or, for a read ahead, on
 * its copies of them.
 */
export interface Stage {
  transport(of: Transport): Transport;
  /** The mix standing for `of`; undefined where a read ahead has no copy of it. */
  mix<I, O>(of: Mixer<I, O>): Mixer<I, O> | undefined;
}

const live: Stage = { transport: (of) => of, mix: (of) => of };

/** The stage the tape is playing calls on; the live one outside a read ahead's replay. */
let stage = live;
/** What a call threw on a read ahead's stage, for `replay` to throw once the tape has the entry back. */
let failed: { error: unknown } | undefined;
/** The mixes whose frame read after a call a read ahead's stage has made again, since `takeFramed`. */
let shown = new Set<Mixer<unknown, unknown>>();
/**
 * The mixes a call a read ahead's stage has made again came after their frame's read, since
 * `takeLate`, each with the mix time of the last such call.
 */
let late = new Map<Mixer<unknown, unknown>, number>();
/** The mix time of the call the tape is making again. */
let playing = Number.NaN;

/**
 * The mixes whose frame at the time of the calls a read ahead's stage made since the last ask read
 * after one of them, so that time was a frame there; and forgets them.
 */
export function takeFramed(): ReadonlySet<Mixer<unknown, unknown>> {
  const out = shown;
  if (out.size > 0) shown = new Set();
  return out;
}

/** As `takeFramed`, the mixes a call came after their frame's read, and forgets them. */
export function takeLate(): ReadonlyMap<Mixer<unknown, unknown>, number> {
  const out = late;
  if (out.size > 0) late = new Map();
  return out;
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

/** Transports running a `Mix.call` callback, whose calls are the call's own, not taped apart. */
export const calling = new Set<Transport>();

/** Queues a live driver call until the debugger releases the transport. */
export const deferHeldCall = new WeakMap<Transport, (run: () => void) => boolean>();

/** When a debugger is holding the clock, its seeks and calls made behind the tape are not taped. */
export const muteHeldTape = new WeakMap<Transport, () => boolean>();

/** Whether `record` keeps a call made on `on` now, so a caller can skip making one it would drop. */
export function taping(on: Recorder): boolean {
  if (on.tape === undefined || on.replaying || on.projecting) return false;
  return !calling.has((on as { transport?: Transport }).transport ?? (on as unknown as Transport));
}

/** Discards stagger answers that belong to the future that a host call will replace. */
export function forkStaggers(on: Recorder): void {
  if (!taping(on)) return;
  const t = (on as { transport?: Transport }).transport ?? (on as unknown as Transport);
  if (muteHeldTape.get(t)?.() || replayingTape(t) || nextStamp(t) === undefined) return;
  for (const mix of t.members) for (const journal of mix.staggerJournals) journal.fork();
}

/**
 * Records a host call, which `again` makes once more when the mix plays past it after a seek, or
 * when a read ahead does, on the stage it is given. `jump` marks a seek's jump, which replays as one.
 */
export function record(
  on: Recorder,
  label: string,
  again: (stage: Stage) => void,
  jump = false,
  sleeping?: readonly Mixer<unknown, unknown>[],
): void {
  const tape = on.tape;
  if (tape === undefined || !taping(on)) return;
  const t = (on as { transport?: Transport }).transport ?? (on as unknown as Transport);
  if (muteHeldTape.get(t)?.()) return;
  forkStaggers(on);
  const mixes =
    sleeping === undefined ? (on.members ?? [on as unknown as Mixer<unknown, unknown>]) : t.members;
  const slept = sleeping ?? (on.members === undefined ? mixes.filter(dozing) : []);
  for (const m of slept) {
    m.woke ??= { at: Number.NaN };
    again = inSleep(m, m.woke, again);
  }
  // A call made before anything read its mix this frame shows in that frame's read.
  const before = mixes.filter(beforeRead);
  const after = mixes.filter((m) => !before.includes(m));
  const op: TapeOp = {
    label,
    apply() {
      if (stage === live) {
        const prior = mixes.map((m) => [m, replayedBeforeRead.get(m)] as const);
        for (const m of before) replayedBeforeRead.set(m, true);
        for (const m of after) replayedBeforeRead.set(m, false);
        try {
          again(stage);
        } finally {
          for (const [m, phase] of prior) {
            if (phase === undefined) replayedBeforeRead.delete(m);
            else replayedBeforeRead.set(m, phase);
          }
        }
        return;
      }
      for (const m of before) shown.add(m);
      for (const m of after) late.set(m, playing);
      // Thrown inside the tape's `redo`, it would leave the tape without the entry.
      try {
        again(stage);
      } catch (e) {
        failed ??= { error: e };
      }
    },
    invert: () => undone,
  };
  const early = before.length > 0;
  t.stamps.mint(madeTo(tape), { at: t.now, u: t.u, seq: t.seq, jump, early });
  tape.recordEntry([op], label);
}

/** A call made in a sleep, made again as counting from the sync that ended the sleep. */
function inSleep(
  mix: Mixer<unknown, unknown>,
  woke: Woke,
  again: (stage: Stage) => void,
): (stage: Stage) => void {
  return (stage) => {
    const m = stage.mix(mix);
    if (m === undefined) return again(stage);
    const prior = m.wokeTo;
    m.wokeTo = woke.at;
    try {
      again(stage);
    } finally {
      m.wokeTo = prior;
    }
  };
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
  return k === undefined ? undefined : transport.stamps.of(madeTo(tape), k);
}

/** The stamp of the last call the tape has made, so a frame knows where on the tape it began. */
export function madeTo(tape: Tape | undefined): number {
  if (tape === undefined) return Number.NEGATIVE_INFINITY;
  return tape.timestampAt(tape.undoDepth() - 1) ?? Number.NEGATIVE_INFINITY;
}

/**
 * Begins a frame on `onto` at host time `at` and mix time `now`, and moves its mixes there. The
 * frame begins before they move, as a sync's does, so a voice that ends moving there leaves in this
 * frame, not the one before. Host time moving while the rate holds the clock lands what waits, as a
 * sync there does, and so does a rebasing sync's own frame, `lands`.
 */
function begin(onto: Transport, at: number, now: number, lands: boolean): void {
  onto.u = at;
  const later = now > onto.now;
  onto.tick(later ? now : onto.now);
  const held = (now === onto.now && onto.pace !== null) || lands;
  for (const m of onto.members) if (later || (held && waits(m))) move(m, now);
  // With no mix on it to move, its clock still moves.
  if (later) onto.now = now;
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
 * rebase's does. A read ahead passes `pausedStop` to stop between early and late calls in a frame,
 * and between frames at the same mix time when the callback says a read there can settle a fade.
 */
export function replay(
  transport: Transport,
  due: (s: Stamp) => boolean,
  onto: Transport = transport,
  on: Stage = live,
  lands = false,
  pausedStop?: () => boolean,
): number {
  const tape = transport.tape;
  // A sync or read a replayed call makes would replay that call again, which the tape still holds.
  if (tape === undefined || walking.has(tape)) return Number.NaN;
  const u = onto.u;
  let last = Number.NaN;
  let prev: Stamp | undefined;
  let seq = pausedStop === undefined ? Number.NaN : onto.pausedReplaySeq;
  onto.pausedReplaySeq = Number.NaN;
  let early = true;
  walking.add(tape);
  try {
    for (;;) {
      const k = tape.timestampAt(tape.undoDepth());
      if (k === undefined) return last;
      const s = transport.stamps.of(madeTo(tape), k);
      if (!due(s)) return last;
      if (pausedStop !== undefined && prev !== undefined) {
        if (s.seq === seq && early && s.early === false) {
          onto.pausedReplaySeq = seq;
          return last;
        }
        if (s.seq !== seq && s.at === prev.at && pausedStop()) return last;
      }
      prev = s;
      early = s.early !== false;
      if (s.seq !== seq) {
        seq = s.seq;
        // A jump left the frame the host made it in, a held step before it, which plays first.
        const step = held(s.u);
        const from = s.u - step;
        if (s.jump && from > onto.ticked && transport.drive === null) {
          last = from;
          begin(
            onto,
            from,
            onto.pace === null ? from : onto.pace.reading(from),
            lands && from === u,
          );
        }
        // Off the recorded run, its host time says nothing of where the clock stands.
        const off = s.u <= onto.ticked;
        const at = off ? onto.ticked + held(onto.ticked) : s.u;
        last = at;
        onto.u = at;
        let now = onto.pace === null ? at : onto.pace.reading(at);
        // A rebase's hold a seek back cut is held again, as a jump's is; one still on the pace is not.
        const rehold = s.held === true && !s.jump && now !== s.at;
        const stepped = s.jump || rehold;
        if (
          (off || stepped || transport.drive !== null) &&
          now !== s.at &&
          s.at > Number.NEGATIVE_INFINITY
        ) {
          // A jump or a rebase on the recorded run held the clock, any ramp with it, for a step
          // before the frame.
          onto.fix(s.at, stepped && !off && transport.drive === null ? from : at);
          now = s.at;
        }
        // A jump or a rebase moved host time a held step past the host's clock; so does its replay.
        if (stepped) onto.lag += step;
        begin(onto, at, now, lands && at === u);
      }
      const beforeReplay = transport.replaying;
      const beforeStage = stage;
      const beforePlaying = playing;
      const beforeFailed = failed;
      failed = undefined;
      transport.replaying = true;
      stage = on;
      playing = s.at;
      try {
        tape.redo();
        const failure = failed as { error: unknown } | undefined;
        if (failure !== undefined) throw failure.error;
      } finally {
        transport.replaying = beforeReplay;
        stage = beforeStage;
        playing = beforePlaying;
        failed = beforeFailed;
      }
    }
  } finally {
    walking.delete(tape);
    onto.u = u;
  }
}
