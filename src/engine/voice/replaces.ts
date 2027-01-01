import type { Motion, Value } from '../../types/motion.js';
import type { Channel } from '../../types.js';
import { donorRead, lends, velocityUnder } from '../../values/motion/easing/velocity.js';
import { motionOf } from '../../values/motion/motion.js';
import { rotationsOf } from '../fold/vec/members.js';
import { releasing } from '../history/history.js';
import type { Mixer } from '../mix/mixer.js';
import { askIn } from '../mix/refuse.js';
import type { Cued } from '../time/anchor.js';
import { nowFor } from '../time/now.js';
import { clockSpeed } from '../time/owner.js';
import { releaseMotion } from './drop.js';
import { beginFade, fadeSubject, part, retire } from './fade.js';
import type { Voice } from './voice.js';

/**
 * Refuses a `replaces` cue its voice could not honor: one whose patch starts at no velocity of its
 * own, one that names no subjects, one that starts after the cue, or one whose patch has met a
 * subject already, so its first stretch would not take the velocity. `starts` says whether the
 * voice starts at its cue.
 */
export function checkReplaces<I, O>(spec: Cued<I, O>, starts: boolean): void {
  const tag = spec.replaces;
  if (tag === undefined) return;
  if (typeof tag !== 'string') throw new TypeError('blits: replaces names one tag, a string');
  const motion = motionOf<I>(spec.patch);
  if (motion === undefined || typeof (spec.patch as { push?: unknown }).push !== 'function')
    throw new Error('blits: replaces needs a spring or a glide, which start at a velocity');
  if (spec.subjects === undefined)
    throw new Error('blits: a voice that replaces names its subjects, which it takes the speed of');
  if (!starts)
    throw new Error(
      'blits: a voice that replaces starts at its cue; give it no start ahead, anchor or span',
    );
  for (const s of spec.subjects)
    if (motion.known(s) !== undefined)
      throw new Error('blits: a voice that replaces starts its patch afresh on every subject');
}

/** What a `replaces` cue takes over, read before any voice of the cue joins the mix. */
export interface Replacing<I, O> {
  /** The velocity each subject starts at, in the voice's own time; none for one nothing moved. */
  lent: Map<I, number[]>;
  /** Where `lent` holds angular velocities, which the patch turns into a rate where it starts. */
  rotations: readonly number[];
  /** Every earlier voice it replaces, by the subjects it takes out of it. */
  going: Map<Voice<I, O>, I[]>;
}

/**
 * Reads what each of `voices`, about to join the mix in that order, takes over by its `replaces`: the
 * velocity `velocityUnder` sums on its channel at the latest frame for each subject it names, and the
 * voices to take them out of. Every read of the host's is made here and nothing is changed, so one that
 * throws refuses the cue whole. Undefined where none replaces.
 */
export function replacing<I, O>(
  mix: Mixer<I, O>,
  voices: readonly Voice<I, O>[],
  loans?: readonly (Map<I, number[]> | undefined)[],
): Map<Voice<I, O>, Replacing<I, O>> | undefined {
  let all: Map<Voice<I, O>, Replacing<I, O>> | undefined;
  for (let i = 0; i < voices.length; i++) {
    const voice = voices[i] as Voice<I, O>;
    if (voice.spec.replaces === undefined) continue;
    // A read of the mix, as `mix.velocity` is: a donor's `velocity`, `at` or signal may not change it.
    const one = askIn(mix, (v) => takeover(mix, v, voices, all, loans?.[i]), voice);
    if (one === undefined) continue;
    all ??= new Map();
    all.set(voice, one);
  }
  return all;
}

/** Whether `voice`, cued with `replaces`, plays its patch on `subject` from the start it was given there. */
export function startsOver<I, O>(voice: Voice<I, O>, subject: I): boolean {
  return (
    voice.spec.replaces !== undefined &&
    voice.state !== 'done' &&
    voice.named?.has(subject) === true &&
    voice.parted?.has(subject) !== true
  );
}

/**
 * Refuses, before any of `voices` joins, a replacing voice whose patch another that replaced plays on
 * one of its subjects still, where either took a velocity there. The patch keeps one run a subject
 * for every voice playing it, which starts at one velocity, so the later cue would write over the earlier's.
 * Asked of a host's cue only: the tape plays again what passed.
 */
export function checkLoans<I, O>(
  mix: Mixer<I, O>,
  voices: readonly Voice<I, O>[],
  taking: ReadonlyMap<Voice<I, O>, Replacing<I, O>>,
): void {
  const leaves = (v: Voice<I, O>, s: I): boolean => {
    for (const { going } of taking.values()) if (going.get(v)?.includes(s)) return true;
    return false;
  };
  for (const [voice, { lent }] of taking) {
    const motion = voice.motion;
    if (motion === undefined) continue;
    const shares = (v: Voice<I, O>, s: I): boolean =>
      v.motion === motion && startsOver(v, s) && !leaves(v, s);
    for (const s of voice.named?.list ?? []) {
      const lends = lent.has(s);
      const cued =
        (lends || motion.loanFor(s) !== undefined) &&
        (mix.cued.some((v) => shares(v, s)) || motion.replacedElsewhere(s, mix.owner));
      const together = voices.some(
        (v) => v.id < voice.id && (lends || taking.get(v)?.lent.has(s) === true) && shares(v, s),
      );
      if (cued || together)
        throw new Error(
          'blits: another voice that replaces plays this patch on the subject, and one patch starts there at one velocity; give each a patch of its own',
        );
    }
  }
}

function takeover<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  together: readonly Voice<I, O>[],
  before: ReadonlyMap<Voice<I, O>, Replacing<I, O>> | undefined,
  loan: Map<I, number[]> | undefined,
): Replacing<I, O> | undefined {
  const tag = voice.spec.replaces;
  const named = voice.named;
  if (tag === undefined || named === null || voice.motion === undefined) return undefined;
  const channel = voice.patch.writes[0] as keyof O;
  const subjects = named.list;
  // One cued with it and before it takes a subject out first, and leaves it nothing there.
  const gone = (v: Voice<I, O>, s: I): boolean => {
    if (before !== undefined)
      for (const other of before.values()) if (other.going.get(v)?.includes(s)) return true;
    return false;
  };
  const going = new Map<Voice<I, O>, I[]>();
  const look = (v: Voice<I, O>): void => {
    const out = subjects.filter((s) => !gone(v, s) && lends(mix, v, s, tag));
    if (out.length > 0) going.set(v, out);
  };
  for (const v of mix.cued) {
    if (v.id >= voice.id) break;
    look(v);
  }
  for (const v of together) {
    if (v === voice) break;
    look(v);
  }
  const lent = loan ?? new Map<I, number[]>();
  // The sum is per second of mix time and the patch starts in its own. At rest it takes
  // the speed it would carry at rate 1.
  if (loan === undefined) {
    const speed = clockSpeed(voice, nowFor(mix, voice));
    for (const subject of subjects) {
      const reads = new Map<Voice<I, O>, Motion<Value>>();
      for (const [donor, out] of going) {
        if (!out.includes(subject)) continue;
        const earlier = before?.get(donor);
        const planned =
          earlier === undefined
            ? undefined
            : { velocities: earlier.lent, rotations: earlier.rotations };
        const read = donorRead(mix, donor, subject, channel, true, planned);
        if (read !== undefined) reads.set(donor, read);
      }
      const under = velocityUnder(mix, subject, tag, channel, reads);
      if (under !== undefined)
        lent.set(subject, speed === 0 || speed === 1 ? under.sum : under.sum.map((x) => x / speed));
    }
  }
  return { lent, rotations: rotationsOf(mix.kit[channel] as Channel<unknown>), going };
}

/**
 * Starts `voice`'s patch at the velocities `taking` read, and takes its subjects out of the voices it
 * replaces. A replaced voice left reaching none of its subjects leaves whole. Run as the voice enters the
 * mix, so a seek replaying its cue takes the same voices out again.
 */
export function replace<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  { lent, rotations, going }: Replacing<I, O>,
): void {
  const subjects = voice.named?.list ?? [];
  const motion = voice.motion;
  if (!mix.projecting && motion !== undefined) {
    // A cue being replayed can find its own loan or a run it already started.
    if (motion.pagedBy !== mix.owner || motion.ownerId !== voice.id) {
      const kept = releasing(mix);
      if (kept[0] !== undefined)
        for (const subject of subjects)
          if (motion.loanFor(subject) !== undefined && motion.known(subject) === undefined)
            releaseMotion(mix, motion, subject, kept);
    }
  }
  try {
    for (const [v, out] of going) leave(mix, v, subjects, out);
  } finally {
    // Parting can release a shared patch's old run and its loan. The new loan belongs to
    // the recipient, even where leaving a donor throws during an owner's refit.
    if (mix.projecting) voice.motionLoan = { velocities: lent, rotations };
    else motion?.lend(lent, rotations, subjects);
  }
}

/** Takes the subjects `out` out of `voice` at once: the whole voice where it reaches none but `subjects`. */
function leave<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subjects: readonly I[],
  out: readonly I[],
): void {
  const whole =
    voice.named?.list.every((s) => subjects.includes(s) || voice.parted?.has(s) === true) === true;
  if (whole) {
    if (voice.state === 'fading' || voice.quietAt(nowFor(mix, voice))) retire(mix, voice);
    else beginFade(mix, voice, { over: 0 });
    return;
  }
  for (const s of out) {
    if (voice.parts?.has(s) === true) part(mix, voice, s, nowFor(mix, voice));
    else fadeSubject(mix, voice, s, 0);
  }
}
