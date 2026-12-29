import { Store } from '../../history/seek/store.js';
import { placeOn } from '../../history/tape/stagger-branches.js';
import type { Mixer } from '../../mix/mixer.js';
import { askIn } from '../../mix/refuse.js';
import type { Transport } from '../../time/transport/transport.js';
import type { Voice } from '../voice.js';
import { journalOf } from './ledger.js';

const reserved = new WeakMap<object, Store<unknown, number>>();

export function clearReserved(t: Transport, voice: object, subject: unknown): void {
  reserved.get(voice)?.delete(subject);
  t.traceStaggers?.get(voice)?.delete(subject);
}

export function releaseReserved(t: Transport, voice: object): void {
  reserved.delete(voice);
  t.traceStaggers?.delete(voice);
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
  const kept = journalOf(mix, voice);
  if (kept === null) return reservedDelay(mix.transport, voice, subject);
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
  const kept = journalOf(mix, voice, 'create');
  if (kept === null) {
    clearReserved(mix.transport, voice, subject);
    return;
  }
  kept.meet(
    subject,
    mix.sampled,
    mix.transport.seq,
    delay,
    mix.transport.pager === null ? mix.transport.memoryFrom() : -Infinity,
    mix.transport.pager === null ? mix.transport.frames.first?.seq : undefined,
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
  const next = nextDelay(mix, voice, subject);
  if (next !== undefined) return keepAnswer(mix, voice, subject, next, hold);
  return asked(mix, voice, subject, hold, swept);
}

function keepAnswer<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  delay: number,
  hold: boolean | 'trace',
): number {
  if (hold === true) {
    if (voice.staggers !== null) journalOf(mix, voice, 'write')?.retainReservation(subject);
    else if (
      !mix.projecting &&
      mix.transport.traceStaggers?.get(voice)?.get(subject) !== undefined
    ) {
      mix.transport.traceStaggers.get(voice)?.delete(subject);
      reserveIn(reserved, voice, subject, delay);
    }
  }
  return delay;
}

function keepNewAnswer<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  delay: number,
  hold: true | 'trace',
  swept: boolean,
): number {
  const into = journalOf(mix, voice, 'create');
  if (into !== null) {
    into.hold(
      subject,
      mix.sampled,
      mix.transport.seq,
      delay,
      mix.transport.pager === null ? mix.transport.memoryFrom() : -Infinity,
      mix.transport.pager === null ? mix.transport.frames.first?.seq : undefined,
      hold === 'trace' ? true : undefined,
      swept,
      placeOn(mix.transport),
    );
  } else if (!mix.projecting && voice.spec.stagger !== undefined) {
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
  return journalOf(mix, voice)?.next(subject) ?? reservedDelay(mix.transport, voice, subject);
}

/** The delay of this subject's own standing record, including while it is still waiting. */
function standingDelay<I, O>(voice: Voice<I, O>, subject: I): number | undefined {
  if (voice.sharing || voice.parted?.has(subject)) return undefined;
  const held = voice.subjects.get(subject);
  return held?.reaches ? held.delay : undefined;
}

/** A subject's answer from what a gpu side or a read ahead keeps for the voice, else `stagger`'s. */
function asked<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  hold: boolean | 'trace' = false,
  swept = false,
): number {
  let delay = voice.asked?.delay(subject);
  const stagger = voice.spec.stagger;
  if (delay === undefined && stagger !== undefined) {
    delay = askIn(mix, stagger, subject);
    const standing = standingDelay(voice, subject);
    if (standing !== undefined) return standing;
    const next = nextDelay(mix, voice, subject);
    if (next !== undefined) return keepAnswer(mix, voice, subject, next, hold);
  }
  return hold ? keepNewAnswer(mix, voice, subject, delay ?? 0, hold, swept) : (delay ?? 0);
}
