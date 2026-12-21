import type { Channel } from '../../types.js';
import { lends, velocityUnder } from '../../values/motion/easing/velocity.js';
import { motionOf } from '../../values/motion/motion.js';
import { rotationsOf } from '../fold/vec/members.js';
import type { Mixer } from '../mix/mixer.js';
import type { Cued } from '../time/anchor.js';
import { nowFor } from '../time/now.js';
import { clockSpeed } from '../time/owner.js';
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

/**
 * Takes each subject `voice` names out of every earlier voice tagged with its `replaces`, and starts
 * `voice`'s patch on that subject at the velocity `velocityUnder` sums for those voices on its
 * channel at the latest frame, in `voice`'s own time. A replaced voice left reaching none of its subjects leaves whole. Run
 * as the voice enters the mix, so a seek replaying its cue takes the same voices out again.
 */
export function replace<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): (() => void) | undefined {
  const tag = voice.spec.replaces;
  const named = voice.named;
  const motion = voice.motion;
  if (tag === undefined || named === null || motion === undefined) return;
  const channel = voice.patch.writes[0] as keyof O;
  const subjects = named.list;
  const lent = new Map<I, number[]>();
  // The sum is per second of mix time and the patch starts in its own: a clock at rate 0 takes it
  // as it would at 1, the speed it carries on at once it moves.
  const speed = clockSpeed(voice, nowFor(mix, voice));
  for (const s of subjects) {
    const under = velocityUnder(mix, s, tag, channel, voice.id);
    if (under === undefined) continue;
    lent.set(s, speed === 0 || speed === 1 ? under.sum : under.sum.map((x) => x / speed));
  }
  // A rotation's angular velocities are summed; the patch turns them into a rate where it starts.
  const rotations = rotationsOf(mix.kit[channel] as Channel<unknown>);
  const going: Voice<I, O>[] = [];
  for (const v of mix.cued) {
    if (v.id >= voice.id) break;
    if (subjects.some((s) => lends(mix, v, s, tag))) going.push(v);
  }
  if (mix.projecting) voice.motionLoan = { velocities: lent, rotations };
  else motion.lend(lent, rotations, subjects);
  return () => {
    for (const v of going) leave(mix, v, subjects);
  };
}

/** Takes `subjects` out of `voice` at once: the whole voice where it reaches no other. */
function leave<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subjects: readonly I[]): void {
  const whole =
    voice.named?.list.every((s) => subjects.includes(s) || voice.parted?.has(s) === true) === true;
  if (whole) {
    if (voice.state === 'fading' || voice.quietAt(nowFor(mix, voice))) retire(mix, voice);
    else beginFade(mix, voice, { over: 0 });
    return;
  }
  for (const s of subjects) {
    if (!mix.aims(voice, s)) continue;
    if (voice.parts?.has(s) === true) part(mix, voice, s, nowFor(mix, voice));
    else fadeSubject(mix, voice, s, 0);
  }
}
