import { rotationsOf } from '../../../engine/fold/vec/members.js';
import { weightAhead } from '../../../engine/fold/weigh.js';
import { copyState } from '../../../engine/history/history.js';
import { sampleAheadRun, sampleThen } from '../../../engine/history/then.js';
import type { Mixer } from '../../../engine/mix/mixer.js';
import { reading } from '../../../engine/mix/signals/reading.js';
import { phaseOf } from '../../../engine/time/clock.js';
import { nowFor } from '../../../engine/time/now.js';
import { clockSpeed, ownerReading } from '../../../engine/time/owner.js';
import { slotOf } from '../../../engine/voice/records/chain.js';
import { hasSample, weightAt } from '../../../engine/voice/records/everyone.js';
import {
  keepAside,
  SampleSetting,
  stateFrom,
  unsent,
} from '../../../engine/voice/sample-setting.js';
import { delayAhead } from '../../../engine/voice/stagger/delay.js';
import { frameOf, unmet } from '../../../engine/voice/stagger/strays.js';
import type { Voice } from '../../../engine/voice/voice.js';
import type { Motion, Value } from '../../../types/motion.js';
import type { Channel } from '../../../types.js';
import { angularAt, rateAt } from '../../geometry/spin.js';
import { axes, motionOf } from '../motion.js';
import type { Loan, Motions } from '../motions.js';
import { remapSlope, sourceOf, sourcePhase } from './remap.js';
import { backward, slope } from './tweened.js';

/** Object channels with numeric keys use the same storage as their string spelling. */
function sameChannel(a: PropertyKey, b: PropertyKey): boolean {
  return (
    a === b ||
    (typeof a === 'number' && String(a) === b) ||
    (typeof b === 'number' && a === String(b))
  );
}

// Each entry lives for one synchronous read, including its host callbacks.
const requests: unknown[] = [];

/**
 * Where `subject` is on `channel` and how fast it moves, as `voice`'s patch gives it at voice ms
 * `at`, or at the latest frame: a motion's own `read` where the channel is the one it writes, a
 * function patch's `at` and `velocity`. Undefined for any other patch, and wherever either reads
 * nothing.
 */
export function readOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  channel: keyof O,
  at?: number,
  handoff = false,
  planned?: Loan<I>,
): Motion<Value> | undefined {
  const depth = requests.length;
  for (let i = depth - 3; i >= 0; i -= 3) {
    const priorSubject = requests[i + 1];
    const priorTime = requests[i + 2];
    if (
      requests[i] === voice &&
      (priorSubject === subject || Object.is(priorSubject, subject)) &&
      (priorTime === at || Object.is(priorTime, at))
    )
      throw new Error('blits: recursive velocity read');
  }
  requests.push(voice, subject, at);
  try {
    return readRequested(mix, voice, subject, channel, at, handoff, planned);
  } finally {
    requests.length = depth;
  }
}

function readRequested<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  channel: keyof O,
  at: number | undefined,
  handoff: boolean,
  planned: Loan<I> | undefined,
): Motion<Value> | undefined {
  const patch = voice.patch;
  const motion = motionOf<I>(patch);
  if (motion !== undefined) {
    if (patch.writes[0] === undefined || !sameChannel(patch.writes[0], channel)) return undefined;
    const off = voice.state === 'done' || voice.parked;
    let when = at ?? (off ? undefined : frameOf(mix, voice, subject));
    const beforeFrame = Number.isNaN(when);
    if (beforeFrame && (!handoff || !unframed(mix, voice, subject))) return undefined;
    const now = nowFor(mix, voice);
    if (beforeFrame) when = voice.elapsedAt(now);
    const back = voice.directionAt(now) < 0;
    const { ahead, aheadRuns } = reading;
    if (mix.projecting) {
      // A `replaces` cue the tape makes reads while it is played, before a probe has set these.
      reading.ahead = mix.transport.ahead;
      reading.aheadRuns = mix.transport.aheadRuns;
    }
    try {
      const loan = planned ?? (mix.projecting ? voice.motionLoan : undefined);
      const started = reading.aheadRuns?.get(motion)?.has(subject) === true;
      if (loan !== undefined || started || (beforeFrame && motion.known(subject) === undefined))
        return when === undefined ? undefined : freshRead(motion, subject, when, loan, back);
      return (
        patch as unknown as { read(s: I, at?: number, back?: boolean): Motion<Value> | undefined }
      ).read(subject, when, back);
    } finally {
      reading.ahead = ahead;
      reading.aheadRuns = aheadRuns;
    }
  }
  const velocity = patch.velocity;
  if (velocity === undefined || !patch.writes.some((key) => sameChannel(key, channel)))
    return undefined;
  return fnRead(mix, voice, subject, channel, at, velocity, handoff);
}

/**
 * What a motion reads at voice ms `t` on a subject it has not started, or one a read ahead starts
 * with `loan`'s velocity: the run a probe would sample there, by the same order as `moved`, kept nowhere.
 */
function freshRead<I>(
  motion: Motions<I>,
  subject: I,
  t: number,
  loan: Loan<I> | undefined,
  back: boolean,
): Motion<Value> {
  const ahead = reading.aheadRuns?.get(motion)?.get(subject);
  const cut = reading.back ?? { seq: Number.POSITIVE_INFINITY, strict: false };
  const flags = slope.within(true, () =>
    backward.within(back, () =>
      ahead === undefined
        ? sampleThen(motion, subject, t, cut, loan)
        : sampleAheadRun(motion, subject, t, ahead),
    ),
  );
  const value = motion.valueOf(flags, motion.xs);
  // Before its first stretch it stands at its start.
  if (t < 0) motion.vs.fill(0);
  return { value, velocity: motion.valueOf(flags, motion.vs) };
}

/**
 * Whether `voice` starts on `subject` at this very moment and no frame has played it there yet: cued
 * now with no start ahead or stagger delay, before the frame that would meet the subject. Now, for a
 * voice an owner holds, is where the owner's clock reads. Such a voice is read where its clock
 * opens, so a `replaces` cued in the same moment takes the velocity it starts at rather than none.
 */
function unframed<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): boolean {
  if (voice.subjects.has(subject) || !mix.aims(voice, subject)) return false;
  const now = Number.isNaN(mix.sampled) ? 0 : mix.sampled;
  const at = voice.owner === null ? now : ownerReading(voice.owner, now);
  return voice.start === at && delayAhead(mix, voice, subject, true) === 0;
}

/**
 * A function patch's reading on `channel` at voice ms `at`, else the latest frame: `at`'s value and
 * `velocity`'s, the latter in units per second of the patch's own time turned into units per
 * second of voice time by how fast that time runs there. At an edge the velocity is asked for on the
 * side the clock leaves by: running back over a loop's seam, at the end of the pass before. Called with a setting of its own, whose
 * `state` is a copy of the subject's as of its latest step, whose `send` goes nowhere, and whose new
 * `keep` entries last only for the read.
 */
function fnRead<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  channel: keyof O,
  at: number | undefined,
  velocity: NonNullable<Voice<I, O>['patch']['velocity']>,
  handoff: boolean,
): Motion<Value> | undefined {
  if (voice.state === 'done' || voice.parked) return undefined;
  const patch = voice.patch;
  const held = voice.subjects.get(subject);
  if (!mix.aims(voice, subject) || held?.reaches === false) return undefined;
  const now = nowFor(mix, voice);
  let raw = at ?? frameOf(mix, voice, subject, true);
  const first =
    at === undefined &&
    handoff &&
    (Number.isNaN(raw) || (raw < 0 && !voice.beginless)) &&
    unframed(mix, voice, subject);
  if (first) raw = voice.elapsedAt(now);
  else if (patch.state !== undefined && (held === undefined || unmet(held))) return undefined;
  if (Number.isNaN(raw)) return undefined;
  const elapsed = voice.shownAt(raw, now);
  if (Number.isNaN(elapsed)) return undefined;
  const duration = voice.duration;
  const remap = voice.remap;
  const u = phaseOf(elapsed, duration, voice.passes);
  const source = remap === null ? elapsed : sourceOf(remap, u);
  const phase = remap === null ? u : sourcePhase(source, patch.duration);
  // Which side of an edge the clock leaves by, for all that is asked of the way it moves.
  const back = voice.directionAt(now) < 0;
  const past = raw > voice.span || (raw === voice.span && !back);
  // A subject held on an edge lends no speed, even while other staggered subjects play on.
  const heldEdge = past || (!voice.beginless && (raw < 0 || (raw === 0 && back)));
  // Running back onto a loop's seam, it goes on into the pass before.
  const seam = back && !heldEdge && u === 0 && duration > 0 && duration < Number.POSITIVE_INFINITY;
  // How many ms of the patch's own time one ms of voice time plays: none while it is frozen.
  let speed = !heldEdge && elapsed === raw ? 1 : 0;
  if (remap !== null && speed !== 0)
    speed = !(duration > 0) ? 0 : remapSlope(remap, seam ? 1 : u, back) / duration;
  const keep = keepAside(held === undefined ? voice.ownKept : held.kept);
  const lag = held?.delay ?? delayAhead(mix, voice, subject, true);
  const setting = new SampleSetting(voice.setting.host, keep, unsent);
  setting.timestamp = now;
  setting.place(voice, elapsed);
  let own: { state: unknown } | undefined;
  const state = (): unknown => {
    own ??= { state: held?.state === undefined ? undefined : copyState(voice, held.state) };
    return own.state;
  };
  if (first) own = { state: patch.state?.(subject) };
  setting.weight =
    lastWeight(mix, voice, subject) ?? weightAhead(mix, voice, subject, lag, keep, state);
  stateFrom(setting, state);
  setting.lag = lag;
  const sampled = (patch.at(phase, subject, setting as never) as Partial<Record<keyof O, unknown>>)[
    channel
  ];
  if (!isValue(sampled)) return undefined;
  // Copied now: the patch may write its velocity into the same array.
  const value = typeof sampled === 'number' ? sampled : [...sampled];
  const leavingSource =
    remap !== null && back && !heldEdge ? sourceOf(remap, seam ? 1 : u, true) : source;
  const leaving = remap === null ? (seam ? 1 : phase) : sourcePhase(leavingSource, patch.duration);
  let rotation: readonly number[] | undefined;
  let rotations: readonly number[] = [];
  if (seam || leavingSource !== source) {
    setting.elapsed = leavingSource;
    if (seam) setting.pass--;
    const other = (
      patch.at(leaving, subject, setting as never) as Partial<Record<keyof O, unknown>>
    )[channel];
    if (Array.isArray(value) && Array.isArray(other)) {
      rotations = rotationsOf(mix.kit[channel] as Channel<unknown>);
      if (rotations.length > 0) rotation = [...other];
    }
  }
  const rate = (
    velocity.call(patch, leaving, subject, setting as never) as Partial<Record<keyof O, Value>>
  )[channel];
  if (rate === undefined) return undefined;
  if (typeof rate === 'number') return { value, velocity: rate * speed };
  const scaled = rate.map((r) => r * speed);
  if (rotation !== undefined && Array.isArray(value)) {
    const zero = new Array<number>(scaled.length).fill(0);
    for (const o of rotations) {
      if (o + 4 > Math.min(rotation.length, value.length, scaled.length)) continue;
      angularAt(rotation, scaled, o, scaled);
      rateAt(value, o, scaled, zero, scaled);
    }
  }
  return { value, velocity: scaled };
}

/** The weight `voice` gave `subject` when it last sampled it; undefined where it has yet to. */
function lastWeight<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): number | undefined {
  const held = voice.subjects.get(subject);
  if (held !== undefined) return Number.isNaN(held.probed) ? undefined : held.weight;
  const slot = voice.sharing ? slotOf(mix, subject) : -1;
  return hasSample(voice, slot) ? weightAt(voice, slot) : undefined;
}

const isValue = (v: unknown): v is Value =>
  typeof v === 'number' || (Array.isArray(v) && v.every((x) => typeof x === 'number'));

/**
 * The velocity the voices cued before `below` carrying `tag` lend `subject` on `channel` at the
 * latest frame, summed axis by axis, or undefined where none lends any. A rotation the channel
 * holds (a `quat`, or a `vec`'s quaternion member) sums as angular velocity instead: `sum` holds
 * `[ωx, ωy, ωz, 0]` at each of `rotations`, and `first` is the first reading's value, where
 * `rateOf` turns it back into a rate. Each counts as its handle's `read` gives it, per second of
 * mix time by how fast its clock runs through its rate and its owners', unscaled by its weight or
 * fade; a voice done, held by an owner, aiming elsewhere, writing another channel,
 * playing a patch with no velocity, not yet reaching the subject, or `gone` from it lends nothing.
 * `scalar` says whether every reading was a number. `made` holds the readings `channelUnder` took.
 */
export function velocityUnder<I, O>(
  mix: Mixer<I, O>,
  subject: I,
  tag: string,
  channel: keyof O,
  made?: ReadonlyMap<Voice<I, O>, Motion<Value>>,
): Under | undefined {
  let sum: number[] | undefined;
  let first: number[] | undefined;
  let scalar = true;
  const rotations = rotationsOf(mix.kit[channel] as Channel<unknown>);
  for (const v of made?.keys() ?? mix.cued) {
    const read = made === undefined ? lentBy(mix, v, subject, tag, channel, false) : made.get(v);
    if (read === undefined) continue;
    const vel = axes(read.velocity);
    scalar &&= typeof read.velocity === 'number';
    if (typeof read.value !== 'number')
      for (const o of rotations) if (o + 4 <= vel.length) angularAt(read.value, vel, o, vel);
    // A read is per second of the voice's own time; the subject moves per second of the mix's.
    const speed = clockSpeed(v, nowFor(mix, v));
    for (let i = 0; i < vel.length; i++) vel[i] = (vel[i] as number) * speed;
    if (sum === undefined) {
      sum = vel;
      if (rotations.length > 0 && typeof read.value !== 'number') first = [...read.value];
    } else {
      if (sum.length !== vel.length)
        throw new Error(`blits: the voices tagged ${tag} move a subject on as many axes`);
      for (let i = 0; i < sum.length; i++) sum[i] = (sum[i] as number) + (vel[i] as number);
    }
  }
  return sum === undefined ? undefined : { sum, scalar, rotations, first };
}

/** What `voice` lends `subject` on `channel` at the latest frame; undefined where it lends nothing. */
function lentBy<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  tag: string,
  channel: keyof O,
  handoff: boolean,
): Motion<Value> | undefined {
  if (!lends(mix, voice, subject, tag)) return undefined;
  return donorRead(mix, voice, subject, channel, handoff);
}

/** Reads an eligible donor, optionally with its still-uninstalled starting loan. */
export function donorRead<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  channel: keyof O,
  handoff: boolean,
  planned?: Loan<I>,
): Motion<Value> | undefined {
  const fade = voice.parts?.get(subject);
  if (fade !== undefined && fade.at + fade.over <= nowFor(mix, voice)) return undefined;
  return readOf(mix, voice, subject, channel, undefined, handoff, planned);
}

/** What `velocityUnder` sums. */
export interface Under {
  sum: number[];
  scalar: boolean;
  rotations: readonly number[];
  first: number[] | undefined;
}

/** `under`'s sum as rates throughout, each rotation's at the first reading's rotation. */
export function rateOf(under: Under): number[] {
  const { sum, rotations, first } = under;
  if (first === undefined) return sum;
  const out = sum.slice();
  const none = new Array<number>(sum.length).fill(0);
  for (const o of rotations) if (o + 4 <= first.length) rateAt(first, o, sum, none, out);
  return out;
}

/** Whether `voice` is one `tag` gathers on `subject`: live, unowned, tagged, and aiming at it. */
export function lends<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  tag: string,
): boolean {
  return (
    voice.state !== 'done' &&
    voice.holding === null &&
    voice.spec.tags?.includes(tag) === true &&
    mix.aims(voice, subject)
  );
}

/**
 * The one channel the voices `tag` gathers on `subject` lend velocity on at the latest frame, a motion's
 * or a function patch's with a `velocity`, with what each reads there. Undefined where none does; a throw
 * where they do on two.
 */
export function channelUnder<I, O>(
  mix: Mixer<I, O>,
  subject: I,
  tag: string,
): { channel: keyof O; made: Map<Voice<I, O>, Motion<Value>> } | undefined {
  let channel: keyof O | undefined;
  const made = new Map<Voice<I, O>, Motion<Value>>();
  for (const v of mix.cued) {
    const { patch } = v;
    if (patch.velocity === undefined && motionOf(patch) === undefined) continue;
    for (const c of patch.writes) {
      const read = lentBy(mix, v, subject, tag, c as keyof O, false);
      if (read === undefined) continue;
      if (channel !== undefined && !sameChannel(c, channel))
        throw new Error(
          `blits: the voices tagged ${tag} move ${String(channel)} and ${String(c)}; name the channel to read`,
        );
      channel = c as keyof O;
      made.set(v, read);
    }
  }
  return channel === undefined ? undefined : { channel, made };
}
