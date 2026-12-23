import { Store } from '../../history/seek/store.js';
import { placeOn, settleBranch } from '../../history/tape/stagger-branches.js';
import type { Mixer } from '../../mix/mixer.js';
import { askIn } from '../../mix/refuse.js';
import type { Voice } from '../voice.js';
import { trackStaggers } from './ledger.js';
import { Staggers } from './staggers.js';

const reserved = new WeakMap<object, Store<unknown, number>>();

export function clearReserved(voice: object, subject: unknown): void {
  reserved.get(voice)?.delete(subject);
}

export function reservedDelay(voice: object, subject: unknown): number | undefined {
  return reserved.get(voice)?.get(subject);
}

/**
 * A subject's `stagger` answer as the voice meets it: as asked at cue for a voice naming its
 * subjects; else, under history, the one the live mix gave here before a seek back; else asked now,
 * and kept under history for a seek back to give again.
 */
export function delayOf<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): number {
  const known = voice.named?.delayOf(subject);
  if (known !== undefined) return known;
  return staggerMet(mix, voice, subject, asked);
}

/**
 * A subject's answer as a voice over no named list meets it: under history, the one the live mix
 * gave here before a seek back, else `had`, else `ask`'s, kept for a seek back to give again. The
 * one pathway for both the CPU's meetings and a gpu side's table.
 */
export function staggerMet<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  ask: (mix: Mixer<I, O>, voice: Voice<I, O>, subject: I) => number,
  had?: number,
): number {
  const kept = staggersOf(mix, voice);
  if (kept === null) {
    const delay = reservedDelay(voice, subject);
    if (delay !== undefined) clearReserved(voice, subject);
    return delay ?? had ?? ask(mix, voice, subject);
  }
  if (kept.wentBack) settleBranch(mix.transport);
  const delay = kept.take(subject) ?? had ?? ask(mix, voice, subject);
  kept.give(
    subject,
    mix.sampled,
    mix.transport.seq,
    delay,
    mix.transport.memoryFrom(),
    mix.transport.frames.first?.seq,
    placeOn(mix.transport),
  );
  return delay;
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
  const known = voice.named?.delayOf(subject);
  if (known !== undefined) return known;
  const kept = voice.staggers;
  if (kept?.wentBack) settleBranch(mix.transport);
  const next = kept?.next(subject) ?? reservedDelay(voice, subject);
  if (next !== undefined) {
    if (hold === true) kept?.retainReservation(subject);
    return next;
  }
  const delay = asked(mix, voice, subject);
  const into = hold ? staggersOf(mix, voice) : null;
  if (into !== null)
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
  else if (hold && !mix.projecting && voice.spec.stagger !== undefined) {
    let waits = reserved.get(voice);
    if (waits === undefined) {
      waits = new Store();
      reserved.set(voice, waits);
    }
    waits.set(subject, delay);
  }
  return delay;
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
