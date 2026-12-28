import { Store } from '../../history/seek/store.js';
import { placeOn, settleBranch } from '../../history/tape/stagger-branches.js';
import type { Mixer } from '../../mix/mixer.js';
import { askIn } from '../../mix/refuse.js';
import type { Transport } from '../../time/transport/transport.js';
import type { Voice } from '../voice.js';
import { trackStaggers, writesStaggers } from './ledger.js';
import { Staggers } from './staggers.js';

const reserved = new WeakMap<object, Store<unknown, number>>();

export function clearReserved(t: Transport, voice: object, subject: unknown): void {
  reserved.get(voice)?.delete(subject);
  t.traceStaggers?.get(voice)?.delete(subject);
}

export function reservedDelay(t: Transport, voice: object, subject: unknown): number | undefined {
  return reserved.get(voice)?.get(subject) ?? t.traceStaggers?.get(voice)?.get(subject);
}

function reserveIn(
  byVoice: WeakMap<object, Store<unknown, number>>,
  voice: object,
  subject: unknown,
  delay: number,
): void {
  let waits = byVoice.get(voice);
  if (waits === undefined) {
    waits = new Store();
    byVoice.set(voice, waits);
  }
  waits.set(subject, delay);
}

/**
 * A subject's `stagger` answer for the voice's meeting of it: as asked at cue for a voice naming its
 * subjects; else, under history, the one the live mix gave here before a seek back; else asked now.
 * Nothing is taken or kept until `staggerMet` says the meeting stood.
 */
export function delayOf<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): number {
  return (
    voice.named?.delayOf(subject) ?? staggerKept(mix, voice, subject) ?? asked(mix, voice, subject)
  );
}

/** The answer kept for the voice's next meeting of `subject`, left there; undefined to ask. */
export function staggerKept<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
): number | undefined {
  if (voice.spec.stagger === undefined) return undefined;
  const kept = staggersOf(mix, voice);
  if (kept === null) return reservedDelay(mix.transport, voice, subject);
  if (kept.wentBack) settleBranch(mix.transport);
  return kept.next(subject);
}

/**
 * Writes down that a voice over no named list met `subject` with `delay`, which `delayOf` or
 * `staggerKept` gave: the answer kept for this meeting is spent, and under history this one is kept
 * for a seek back to give again. The one pathway for the CPU's meetings and a gpu side's table.
 */
export function staggerMet<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  delay: number,
): void {
  if (voice.spec.stagger === undefined || voice.named !== null) return;
  const kept = staggersOf(mix, voice);
  if (kept === null) {
    clearReserved(mix.transport, voice, subject);
    return;
  }
  writesStaggers(mix, kept);
  kept.meet(
    subject,
    mix.sampled,
    mix.transport.seq,
    delay,
    mix.transport.memoryFrom(),
    mix.transport.frames.first?.seq,
    placeOn(mix.transport),
  );
}

/**
 * The answer `delayOf` gives at the voice's next meeting of `subject`, without meeting it. With
 * `hold`, one asked now is kept for that meeting to take, so `stagger` is asked once for both;
 * `swept` where the voice's kept answers have just been swept, as for the second of many subjects.
 */
export function delayAhead<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  hold: boolean | 'trace',
  swept = false,
): number {
  const standing = standingDelay(voice, subject);
  if (standing !== undefined) return standing;
  const known = voice.named?.delayOf(subject);
  if (known !== undefined) return known;
  const kept = voice.staggers;
  const next = nextDelay(mix, voice, subject);
  if (next !== undefined) {
    if (hold === true) {
      if (kept !== null) {
        writesStaggers(mix, kept);
        kept.retainReservation(subject);
      } else if (
        !mix.projecting &&
        mix.transport.traceStaggers?.get(voice)?.get(subject) !== undefined
      ) {
        mix.transport.traceStaggers.get(voice)?.delete(subject);
        reserveIn(reserved, voice, subject, next);
      }
    }
    return next;
  }
  const delay = asked(mix, voice, subject);
  if (voice.spec.stagger !== undefined) {
    const met = standingDelay(voice, subject);
    if (met !== undefined) return met;
  }
  const into = hold ? staggersOf(mix, voice) : null;
  if (into !== null) {
    writesStaggers(mix, into);
    into.hold(
      subject,
      mix.sampled,
      mix.transport.seq,
      delay,
      mix.transport.memoryFrom(),
      mix.transport.frames.first?.seq,
      hold === 'trace' ? true : undefined,
      swept,
      placeOn(mix.transport),
    );
  } else if (hold && !mix.projecting && voice.spec.stagger !== undefined) {
    if (hold === 'trace') {
      mix.transport.traceStaggers ??= new WeakMap();
      reserveIn(mix.transport.traceStaggers, voice, subject, delay);
    } else reserveIn(reserved, voice, subject, delay);
  }
  return delay;
}

/** A speculative answer for the GPU planner, which checks for meetings around callbacks itself. */
export function delayAheadUnmet<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): number {
  return nextDelay(mix, voice, subject) ?? asked(mix, voice, subject);
}

function nextDelay<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): number | undefined {
  const kept = voice.staggers;
  if (kept?.wentBack) settleBranch(mix.transport);
  return kept?.next(subject) ?? reservedDelay(mix.transport, voice, subject);
}

/** The delay of this subject's own standing record, including while it is still waiting. */
function standingDelay<I, O>(voice: Voice<I, O>, subject: I): number | undefined {
  if (voice.sharing || voice.parted?.has(subject)) return undefined;
  const held = voice.subjects.get(subject);
  return held?.reaches ? held.delay : undefined;
}

/** A subject's answer from what a gpu side or a read ahead keeps for the voice, else `stagger`'s. */
function asked<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): number {
  const a = voice.asked;
  if (a !== null) {
    const d = a.delay(subject);
    if (d !== undefined) return d;
  }
  return voice.spec.stagger ? askIn(mix, voice.spec.stagger, subject) : 0;
}

/** The voice's kept answers, made on first need under history; null where a seek can never come. */
function staggersOf<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): Staggers<I> | null {
  const kept = voice.staggers;
  if (kept !== null) {
    trackStaggers(mix, kept);
    return kept;
  }
  if (mix.projecting || mix.opts.history === undefined || voice.spec.stagger === undefined)
    return null;
  voice.staggers = new Staggers();
  trackStaggers(mix, voice.staggers);
  return voice.staggers;
}
