import { Ambient } from '../../../nest.js';
import type { Woke } from '../../time/transport/doze.js';
import type { Transport } from '../../time/transport/transport.js';

/** Where history is cut for a seek or read: what frame `seq` made, and before it, is kept. */
export interface Cut {
  seq: number;
  /** For a read of what a frame showed: of that frame's own changes, only those made before it was read. */
  strict: boolean;
  /** For a seek to a mix drop, the last mutation epoch before that drop. */
  dropOrder?: number;
  /** The clock `seq` is a frame of, by `clockOf`, for a motion change, which another mix may have made. */
  clock?: object | undefined;
}

const clocks = new WeakMap<object, object>();

/** What stands for a transport's clock, which its frames and mix times are on, and holds nothing of it. */
export function clockOf(transport: object): object {
  let clock = clocks.get(transport);
  if (clock === undefined) {
    clock = {};
    clocks.set(transport, clock);
  }
  return clock;
}

/** Puts `copy`, which reads `transport`'s own frames and mix times, on its clock. */
export function shareClock(copy: object, transport: object): void {
  clocks.set(copy, clockOf(transport));
}

/** Whether a change made in frame `seq` falls inside `cut`; `early` for one made before the frame was read. */
export function within(cut: Cut, seq: number, early = false, dropOrder = 0): boolean {
  return (
    seq < cut.seq ||
    (seq === cut.seq &&
      (!cut.strict || early) &&
      (cut.dropOrder === undefined || dropOrder <= cut.dropOrder))
  );
}

interface CallCircumstances {
  readonly transport: Transport;
  readonly grouped: boolean;
  readonly phase: ReadonlyMap<number, boolean>;
  readonly sleeps: ReadonlyMap<number, Woke>;
}

export const circumstances = new Ambient<CallCircumstances | undefined>(undefined);

type CallMix = { readonly transport: Transport; readonly slot: number };

export function replayWake(mix: CallMix): Woke | undefined {
  const call = circumstances.now;
  return call?.transport === mix.transport ? call.sleeps.get(mix.slot) : undefined;
}

/** Whether a change belongs to the frame's first read. A grouped callback can read it on the way. */
export function beforeRead(
  mix: CallMix & { readonly moving: boolean; readonly looked: boolean },
): boolean {
  if (mix.moving) return true;
  const call = circumstances.now;
  if (call?.transport !== mix.transport) return !mix.looked;
  const early = call.phase.get(mix.slot);
  return call.grouped ? !mix.looked && early !== false : (early ?? !mix.looked);
}

/**
 * Voices cued after their frame was read. Kept beside the voice rather than on it, and only
 * consulted for a voice whose `cuedSeq` is set.
 */
const cuedLate = new WeakSet<object>();

/** Notes whether a voice's cue came before its frame's read. */
export function noteCue(voice: object, early: boolean): void {
  if (early) cuedLate.delete(voice);
  else cuedLate.add(voice);
}

/** Whether a voice's cue came before its frame's read. */
export function cuedEarly(voice: object): boolean {
  return !cuedLate.has(voice);
}

/** Voices that went live after their frame was read, as `cuedLate` holds those cued after it. */
const begunLate = new WeakSet<object>();

/** Notes whether a voice went live before its frame's read. */
export function noteBegun(voice: object, early: boolean): void {
  if (early) begunLate.delete(voice);
  else begunLate.add(voice);
}

/** Whether a voice went live before its frame's read. */
export function begunEarly(voice: object): boolean {
  return !begunLate.has(voice);
}

/** Voices that left after their frame was read, as `cuedLate` holds those cued after it. */
const doneLate = new WeakSet<object>();

/** Notes whether a voice's leaving came before its frame's read. */
export function noteDone(voice: object, early: boolean): void {
  if (early) doneLate.delete(voice);
  else doneLate.add(voice);
}

/** Whether a voice's leaving came before its frame's read. */
export function doneEarly(voice: object): boolean {
  return !doneLate.has(voice);
}
