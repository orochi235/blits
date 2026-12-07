import type { Setting } from '../../types.js';
import { elapsedThen, recordInput } from '../history/history.js';
import { last, lastIndex } from '../history/sorted.js';
import { Arg } from '../lanes/lane.js';
import type { Mixer } from '../mix/mixer.js';
import { reading } from '../mix/signals/reading.js';
import type { Subject } from '../subject/subject.js';
import { type Clock, elapsedWith, voiceEnvelope, weighed } from '../time/clock.js';
import { ownersWeight, ownWeight } from '../time/owner.js';
import type { VoiceSetting } from '../voice/setting.js';
import type { Controls, Voice } from '../voice/voice.js';

/**
 * Where `prime` reads its numbers in `Mixer.primed`: as arguments, each would be boxed wherever V8
 * does not inline the call, which turns on the order its compiles ran (bench/frame.mjs `glow`,
 * 2026-10-20).
 */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package
export const enum Primed {
  NOW = 0,
  ELAPSED = 1,
  PASS = 2,
  SIZE = 3,
}

/** Fills a voice's setting for a call to its patch, the weight aside, from `primed`. */
export function prime<I, O>(this: Mixer<I, O>, voice: Voice<I, O>, held: Subject<unknown>): void {
  const now = this.primed[Primed.NOW] as number;
  const elapsed = this.primed[Primed.ELAPSED] as number;
  const pass = this.primed[Primed.PASS] as number;
  const setting = voice.setting;
  setting.timestamp = now;
  // With no step to move it, `stepped` follows the call before this frame's.
  if (voice.patch.step === undefined && held.probed < now) held.stepped = held.probed;
  setting.dt = this.capped(now - held.stepped);
  setting.elapsed = elapsed;
  setting.pass = pass;
  setting.weight = 0;
  setting.state = held.state;
  setting.mark = 0;
  voice.keepOn = held;
}

/**
 * `prime` for a lane's call, from `arg`: the per-lane fields only where the setting was not
 * already filled under `Arg.MARK`, since nothing but the engine writes a setting.
 */
export function primeLaned<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  held: Subject<unknown>,
  arg: Float64Array,
): void {
  const now = this.now;
  const setting = voice.setting;
  if (setting.mark !== arg[Arg.MARK]) markSetting(setting, now, arg);
  if (voice.patch.step === undefined && held.probed < now) held.stepped = held.probed;
  setting.dt = this.capped(now - held.stepped);
  setting.weight = 0;
  setting.state = held.state;
  voice.keepOn = held;
}

/**
 * `primeLaned`'s once-a-lane fields, kept out of it so it fits `one`'s inlining budget beside
 * `signalled`, which otherwise took its place (`glow^` 4.5% faster, 2026-10-28).
 */
function markSetting<I, O>(setting: VoiceSetting<I, O>, now: number, arg: Float64Array): void {
  setting.timestamp = now;
  setting.elapsed = arg[Arg.ELAPSED] as number;
  setting.pass = arg[Arg.PASS] as number;
  setting.mark = arg[Arg.MARK] as number;
}

/** A gap as a `dt`: Infinity under reduced motion, and no more than `maxDt`. */
export function capped<I, O>(this: Mixer<I, O>, gap: number): number {
  const cap = this.opts.maxDt;
  return this.reducedNow ? Number.POSITIVE_INFINITY : cap !== undefined && gap > cap ? cap : gap;
}

/** The earliest voice time a read may still ask for, for a subject delayed `delay`. */
export function horizonFor<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  delay: number,
  now: number,
): number {
  const history = this.opts.history;
  return history === undefined
    ? Number.POSITIVE_INFINITY
    : leastSince(this, voice, now - history.ms, now) - delay;
}

/**
 * The least a voice's clock read from mix time `t` to `now`, by the controls it had: where it read
 * at `t`, unless a seek back or a clock running back took it lower since.
 */
function leastSince<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, t: number, now: number): number {
  const log = voice.log;
  if (log === null || voice.owner !== null) return elapsedThen(mix, voice, t);
  let i = lastIndex(log, t, true);
  let c: Clock | undefined = log[i];
  let least = elapsedWith(c ?? voice, t);
  for (i++; i < log.length; i++) {
    const next = log[i] as Controls;
    if (c !== undefined) least = lowestIn(c, t, next.at, least);
    t = next.at;
    c = next;
  }
  return lowestIn(c ?? voice, t, now, least);
}

/** The least of `least` and what clock `c` reads from mix time `from` to `to`. */
function lowestIn(c: Clock, from: number, to: number, least: number): number {
  let low = Math.min(least, elapsedWith(c, from), elapsedWith(c, to));
  const r = c.ramp;
  // A ramp turning a clock forward reads least where its rate crosses 0.
  if (r !== null && r.from < 0 && r.to > 0) {
    const turn = c.anchorNow + (r.over * -r.from) / (r.to - r.from);
    if (turn > from && turn < to) low = Math.min(low, elapsedWith(c, turn));
  }
  return low;
}

/** The ramp a voice's own fade envelope applies this frame, 0..1. */
export function fadeOf<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  now: number,
  since: number,
): number {
  return voiceEnvelope(voice, this.reducedNow, now, since);
}

/** What every owner above a voice multiplies into its weight for a subject this frame. */
export function ownedBy<I, O>(this: Mixer<I, O>, voice: Voice<I, O>, subject: I): number {
  return ownersWeight(
    voice,
    this.now,
    this.reducedNow,
    (o) => this.ownerBase(o, subject),
    (o, weight) => {
      this.held(o, subject, -1).weight = weight;
    },
  );
}

/** Records numeric owner weights for a subject whose children a lane just read. */
export function laneOwnerWeights<I, O>(mix: Mixer<I, O>, subject: I, slot: number): void {
  const lanes = mix.lanes;
  if (lanes === null || slot < 0 || mix.owners === null) return;
  const read = (voice: Voice<I, O>): boolean =>
    voice.holding === null
      ? lanes.weightOf(voice.id, slot) !== undefined
      : voice.holding.children.some(read);
  for (const owner of mix.owners)
    if (typeof owner.spec.weight !== 'function' && read(owner))
      mix.held(owner, subject, -1).weight = ownWeight(owner, mix.now, mix.reducedNow, () => 1);
}

/**
 * An owner's signal read for a subject, once a frame: kept on the owner's record for it, which
 * no fold links, in `phase`, with the frame it was read in `probed`.
 */
export function ownerBase<I, O>(this: Mixer<I, O>, owner: Voice<I, O>, subject: I): number {
  const now = this.now;
  const held = this.held(owner, subject, -1);
  if (held.probed === this.frame) return held.phase;
  const kept = reading.kept;
  // An owner's record keeps a frame in `probed`, not a time, so `prime` leaves its `stepped` be.
  held.probed = Number.NaN;
  const primed = this.primed;
  primed[Primed.NOW] = now;
  primed[Primed.ELAPSED] = owner.elapsedAt(now);
  primed[Primed.PASS] = 0;
  this.prime(owner, held);
  const base = this.base(owner, subject, now, held);
  reading.kept = kept;
  held.stepped = now;
  held.probed = this.frame;
  held.phase = base;
  return base;
}

/** The weight a voice gives a subject this frame, with the setting already filled in. */
export function weigh<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  now: number,
  held: Subject<unknown>,
): number {
  if (voice.owner !== null) return this.weighOwned(voice, subject, now, held);
  const base = this.base(voice, subject, now, held) * voice.weight;
  const fade = this.envelope(voice, now, held.shown);
  return weighed(base, fade, voice.parts === null ? 1 : this.parting(voice, subject, now));
}

/** `weigh` for a voice an owner holds, its owners' weight folded into its fade. */
export function weighOwned<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  now: number,
  held: Subject<unknown>,
): number {
  // Its owners first, since a signal on one takes over the setting `base` leaves for the patch.
  const owned = this.ownedBy(voice, subject);
  const base = this.base(voice, subject, now, held) * voice.weight;
  const fade = this.envelope(voice, now, held.shown) * owned;
  return weighed(base, fade, voice.parts === null ? 1 : this.parting(voice, subject, now));
}

/**
 * What a voice's own weight is multiplied by for a subject, before its fade and ramp: its signal's
 * read, or 1 where its weight is a number. `slot` is the subject's number when lanes ask.
 */
export function base<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  now: number,
  held: Subject<unknown>,
  slot = -1,
): number {
  this.sending.voice = voice;
  this.sending.subject = subject;
  const signal = typeof voice.spec.weight === 'function' ? voice.spec.weight : null;
  if (signal === null) return 1;
  const was = held.replay && last(held.replay, now, true);
  const base = was
    ? was.value
    : voice.blend === null
      ? signal(subject, voice.setting as Setting)
      : this.blended(voice, subject, held, slot);
  if (this.keepsInputs && !was && signal.input) recordInput(this, voice, subject, held, base);
  // Callers multiply the voice's weight in: a product returned from here is a fresh heap number
  // each read, 16 B (bench `signal` row, 2026-11-09).
  return base;
}
