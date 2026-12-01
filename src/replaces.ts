import { beginFade, fadeSubject, part, retire } from './fade.js';
import type { Mixer } from './mixer.js';
import { axes, motionOf } from './motion.js';
import { nowFor } from './now.js';
import { frameOf } from './strays.js';
import type { Motion, Value } from './types/motion.js';
import type { VoiceSpec } from './types.js';
import type { Voice } from './voice.js';

/**
 * Refuses a `replaces` cue its voice could not honor: one whose patch starts at no velocity of its
 * own, one that names no subjects, one that starts after the cue, or one whose patch has met a
 * subject already, so its first stretch would not take the velocity. `starts` says whether the
 * voice starts at its cue.
 */
export function checkReplaces<I, O>(spec: VoiceSpec<I, O>, starts: boolean): void {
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
 * `voice`'s patch on that subject at the summed velocity those voices' motions on the same channel
 * had at the latest frame. A replaced voice left reaching none of its subjects leaves whole. Run
 * as the voice enters the mix, so a seek replaying its cue takes the same voices out again.
 */
export function replace<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  const tag = voice.spec.replaces;
  const named = voice.named;
  const motion = voice.motion;
  if (tag === undefined || named === null || motion === undefined) return;
  const channel = voice.patch.writes[0];
  const subjects = named.list;
  const lent = new Map<I, number[]>();
  const going: Voice<I, O>[] = [];
  for (const v of mix.cued) {
    if (v.id >= voice.id) break;
    if (v.state === 'done' || v.holding !== null || v.spec.tags?.includes(tag) !== true) continue;
    let hit = false;
    for (const s of subjects) {
      if (!mix.aims(v, s)) continue;
      hit = true;
      if (v.motion === undefined || v.patch.writes[0] !== channel) continue;
      const vel = velocityOf(mix, v, s);
      if (vel === undefined) continue;
      const sum = lent.get(s);
      if (sum === undefined) lent.set(s, vel);
      else {
        if (sum.length !== vel.length)
          throw new Error('blits: the voices a voice replaces move its subjects on as many axes');
        for (let i = 0; i < sum.length; i++) sum[i] = (sum[i] as number) + (vel[i] as number);
      }
    }
    if (hit) going.push(v);
  }
  motion.lend(lent);
  for (const v of going) leave(mix, v, subjects);
}

/** A voice's velocity on `subject` at the latest frame, as its handle's `read` gives it. */
function velocityOf<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): number[] | undefined {
  const when = voice.parked ? undefined : frameOf(mix, voice, subject);
  const read = (
    voice.patch as unknown as { read(s: I, at?: number): Motion<Value> | undefined }
  ).read(subject, when);
  return read === undefined ? undefined : axes(read.velocity);
}

/** Takes `subjects` out of `voice` at once: the whole voice where it reaches no other. */
function leave<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subjects: readonly I[]): void {
  const whole =
    voice.named?.list.every((s) => subjects.includes(s) || voice.parted?.has(s) === true) === true;
  if (whole) {
    if (voice.state === 'fading') retire(mix, voice);
    else beginFade(mix, voice, { over: 0 });
    return;
  }
  for (const s of subjects) {
    if (!mix.aims(voice, s)) continue;
    if (voice.parts?.has(s) === true) part(mix, voice, s, nowFor(mix, voice));
    else fadeSubject(mix, voice, s, 0);
  }
}
