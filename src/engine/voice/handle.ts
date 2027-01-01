import type {
  Doubt,
  FadeOptions,
  FitResult,
  Handle,
  OwnerHandle,
  RiseOptions,
  SeekOptions,
} from '../../types.js';
import { type Motion, motionOf, type Value } from '../../values/motion/motion.js';
import { clockBoundary, elapsedWith, rampTime, retime } from '../time/clock.js';
import { openingRate } from '../time/map.js';
import { heading } from '../time/owner.js';
import { entered, keepOn, standing } from '../time/stints.js';
import { type Fade, handleFade } from './fade-options.js';
import { phaseOf } from './phase.js';
import type { Voice } from './voice.js';

/** The unstaggered clock as the sampler sees it, and the bounds this cue can hold. */
export interface SampledPlayhead {
  elapsed: number;
  beginless: boolean;
  before: boolean;
  after: boolean;
  direction: number;
}

/** Reads the engine's playhead for the playground. */
export function playheadOf<I>(handle: Handle<I> | undefined): SampledPlayhead | undefined {
  return handle instanceof VoiceHandle ? handle.playhead : undefined;
}

/** What a voice's handle asks of the mix that cued it: one per mix, shared by every handle. */
export interface HandleHost<I, O> {
  /** The mix clock, or its owner's for a voice one holds; the voice's start before either reads. */
  nowFor(voice: Voice<I, O>): number;
  restoreClock(voice: Voice<I, O>): void;
  prepareClock(voice: Voice<I, O>): void;
  /** The mix clock; NaN before the first sync. */
  mixNow(): number;
  /** A handle write changed the voice: reschedule it, and refill the lanes. */
  changed(voice: Voice<I, O>, clock?: boolean): void;
  /**
   * The voice's clock jumped: for an owner, so did every clock it holds. With `rebuild`, their
   * state is made again for where they now are. How sure that leaves it.
   */
  sought(voice: Voice<I, O>, rebuild: boolean, ahead: boolean): Doubt;
  fadeAsks(voice: Voice<I, O>, fade: Fade<I>): boolean;
  fade(voice: Voice<I, O>, fade: Fade<I>): void;
  rise(voice: Voice<I, O>, opts: RiseOptions | undefined): boolean;
  cutQuiet(voice: Voice<I, O>): boolean;
  release(voice: Voice<I, O>): void;
  weightOf(voice: Voice<I, O>, subject: I): number;
  /** Whether every subject the voice's motion reaches sits where it heads at the latest frame. */
  landed(voice: Voice<I, O>): boolean;
  /** The fewest ms of voice time after the latest frame before `landed` can turn true. */
  landsIn(voice: Voice<I, O>): number;
  /** Where `subject` is on the voice's first channel and how fast it moves, at voice ms `at` or the latest frame. */
  read(voice: Voice<I, O>, subject: I, at: number | undefined): Motion<Value> | undefined;
  /**
   * Records a write the host made through `h`, which `again` makes once more where a seek replays
   * it, on the handle it is given: `h`, or a read ahead's handle on its copy of the voice.
   */
  record(h: VoiceHandle<I, O>, label: string, again: (h: VoiceHandle<I, O>) => void): void;
  /** Whether `record` keeps a write made now, so a handle can skip making one it would drop. */
  taping(): boolean;
  /** A voice's clock was anchored at its local time `at` by a rate change or a seek. */
  anchored(voice: Voice<I, O>, at: number): void;
  /** Counts what `anchored` marked, once the change is whole. */
  settled(voice: Voice<I, O>): void;
  /**
   * Throws for a voice of a mix taken off its transport, which takes no more writes, or for a
   * write `what` made while the mix is being read.
   */
  writable(what: string): void;
  /** Settles or reopens a parked voice's promises, by whether its cue is still on the tape's path. */
  settleParked(voice: Voice<I, O>): void;
  /** Defers wake listeners until a handle write and its tape record are complete. */
  hush(): void;
  unhush(): void;
  /**
   * `hush` for a write that `asks` `reduce`, which is asked once before it: `endCall` takes what this
   * answers.
   */
  beginCall(asks: boolean): boolean | null;
  endCall(was: boolean | null): void;
}

/** Refuses a voice rate no clock can run at. */
export function finiteRate(rate: number): void {
  if (!Number.isFinite(rate))
    throw new RangeError(`blits: a voice's rate is a finite number, not ${rate}`);
}

/** Refuses scalar weights that can give a nonfinite product with a fade or subject signal. */
export function plainWeight(weight: number): void {
  if (!Number.isFinite(weight))
    throw new RangeError(`blits: a voice's weight is a finite number, not ${weight}`);
}

/** Marks where a write changes an owned voice's clock: its owner can run back to before it. */
function replaceOwnedClock<I, O>(voice: Voice<I, O>, now: number): void {
  if (voice.owner !== null) voice.clockSince = now;
}

/**
 * The local time a write made at `now` applies from. One made while the owner runs back holds as it
 * runs on back, so it takes the place of every clock before it too.
 */
function appliesFrom<I, O>(voice: Voice<I, O>, now: number, mixNow: number): number {
  const { owner } = voice;
  return owner !== null && heading(owner, mixNow, true) < 0 ? Number.NEGATIVE_INFINITY : now;
}

/** What a handle answers for a voice a history store paged out, which left long ago. */
export interface Gone<I> {
  weight: number;
  rate: number;
  played: boolean;
  takes: Takes;
  read?: ((subject: I, at: number) => Motion<Value> | undefined) | undefined;
}

/**
 * A voice's handle: the host's only way to control a voice once cued. A voice a history store
 * pages out is let go of here too, so the handle answers as a gone voice's does, and a seek that
 * revives it puts the revived voice behind the same handle.
 */
export class VoiceHandle<I, O> implements Handle<I> {
  readonly id: number;
  #voice: Voice<I, O> | null;
  #gone: Gone<I> | null = null;
  #cue: (() => boolean) | undefined;
  readonly #host: HandleHost<I, O>;

  constructor(voice: Voice<I, O>, host: HandleHost<I, O>) {
    this.id = voice.id;
    this.#voice = voice;
    this.#host = host;
  }

  /** The voice behind a handle; null while a history store holds it. */
  static voiceOf<I, O>(h: VoiceHandle<I, O>): Voice<I, O> | null {
    return h.#voice;
  }

  /** What a handle asks of its mix, which is one per mix. */
  static hostOf<I, O>(h: VoiceHandle<I, O>): HandleHost<I, O> {
    return h.#host;
  }

  /** Lets go of a voice a history store paged out. */
  static page<I, O>(h: VoiceHandle<I, O>, gone: Gone<I>): void {
    h.#voice = null;
    h.#gone = gone;
  }

  /**
   * Whether the tape, on the path it is on, will make the voice's recorded cue again. False for one
   * cued inside `Mix.call`, as the call made again cues a voice of its own.
   */
  static cueAhead<I, O>(h: VoiceHandle<I, O>): boolean {
    return h.#cue?.() === true;
  }

  /** Puts a voice revived from a history store behind the handle it had. */
  static rehome<I, O>(h: VoiceHandle<I, O>, voice: Voice<I, O>): void {
    h.#voice = voice;
    h.#gone = null;
  }

  /** Records the authored cue whose reachability a parked handle follows. */
  static recorded<I, O>(h: VoiceHandle<I, O>, ahead: () => boolean): void {
    h.#cue = ahead;
  }

  get state(): Handle<I>['state'] {
    const voice = this.#voice;
    return voice === null || phaseOf(voice) === 'over' ? 'done' : voice.state;
  }

  get owner(): OwnerHandle<I> | undefined {
    return (this.#voice?.owner?.handle ?? undefined) as OwnerHandle<I> | undefined;
  }

  get played(): Promise<boolean> {
    return this.#settled?.played ?? Promise.resolve(this.#gone?.played ?? false);
  }

  get done(): Promise<void> {
    return this.#settled?.done ?? Promise.resolve();
  }

  /** The voice, its promises settled if a seek parked it and its cue has since left the tape's path. */
  get #settled(): Voice<I, O> | null {
    const voice = this.#voice;
    if (voice?.parked) this.#host.settleParked(voice);
    return voice;
  }

  /** How a span's children were last fitted; undefined for any voice but a span. */
  get result(): FitResult | undefined {
    return this.#voice?.fitting?.report;
  }

  get weight(): number {
    return this.#voice?.weight ?? this.#gone?.weight ?? 0;
  }

  /**
   * The voice a write reaches: none once it has left, while a history store holds it, or while a
   * seek back to before its cue has it waiting. It had left, or was yet to be cued, when the host
   * made the write, as on replay, so the write changes nothing and the tape does not take it.
   * Every write asks in one order: its arguments, and whether the voice takes it at all, which a
   * mistake fails in any phase; then whether the mix takes calls; then this.
   */
  get #cued(): Voice<I, O> | null {
    const voice = this.#voice;
    return voice === null || phaseOf(voice) !== 'on' ? null : voice;
  }

  set weight(w: number) {
    plainWeight(w);
    this.#host.writable('set a weight');
    const voice = this.#cued;
    if (voice === null) return;
    this.#host.hush();
    try {
      voice.written = true;
      voice.weight = w;
      this.#host.changed(voice);
      if (this.#host.taping())
        this.#host.record(this, 'weight', (h) => {
          h.weight = w;
        });
    } finally {
      this.#host.unhush();
    }
  }

  get elapsed(): number {
    const voice = this.#cued;
    if (voice === null) return Number.NaN;
    this.#host.restoreClock(voice);
    const now = this.#host.mixNow();
    return Number.isNaN(now) ? voice.anchorElapsed : voice.rawAt(now, 0);
  }

  get playhead(): SampledPlayhead | undefined {
    const voice = this.#cued;
    if (voice === null) return undefined;
    this.#host.restoreClock(voice);
    const now = this.#host.mixNow();
    const raw = Number.isNaN(now) ? voice.anchorElapsed : voice.rawAt(now, 0);
    return {
      elapsed: voice.shownTime(raw, voice.before(raw, now), now),
      beginless: voice.beginless,
      before: voice.freezesBefore,
      after: voice.freezesAfter,
      direction: voice.directionAt(now),
    };
  }

  get rate(): number {
    const voice = this.#voice;
    if (voice === null) return this.#gone?.rate ?? 0;
    if (voice.state !== 'done') this.#host.restoreClock(voice);
    const now = voice.state === 'done' ? voice.doneAt : this.#host.mixNow();
    if (voice.unstarted(now)) return voice.ramp?.from ?? voice.rate;
    return voice.rateAt(this.#host.nowFor(voice));
  }

  set rate(r: number) {
    this.ramp(r, 0);
  }

  ramp(r: number, over: number): void {
    finiteRate(r);
    rampTime(over);
    this.#host.writable('ramp');
    const voice = this.#cued;
    if (voice === null) return;
    this.#host.hush();
    try {
      voice.written = true;
      this.#host.prepareClock(voice);
      if (voice.unstarted(this.#host.mixNow())) {
        // Its clock is anchored at its start, wherever that comes, and its rate is taken from there.
        const from = voice.ramp === null ? voice.rate : voice.ramp.from;
        const was = standing(voice);
        voice.ramp = over > 0 && r !== from ? { from, to: r, over } : null;
        voice.rate = r;
        // A frame it holds while it waits may have been read before this write moved it.
        if (voice.poseOpening()) {
          voice.seeks++;
          voice.touches++;
        }
        if (voice.stints !== null)
          entered(voice, was, clockBoundary(voice), this.#host.mixNow(), false, true);
      } else if (voice.ramp === null && voice.rate === r) {
        // Its clock runs on unchanged, and only a change it would take again goes.
        const mixNow = this.#host.mixNow();
        if (voice.owner?.fitting && !voice.rateWritten) {
          const now = this.#host.nowFor(voice);
          const was = standing(voice);
          replaceOwnedClock(voice, now);
          entered(voice, was, appliesFrom(voice, now, mixNow), mixNow);
        } else keepOn(voice, appliesFrom(voice, Number.NaN, mixNow), mixNow);
      } else {
        const now = this.#host.nowFor(voice);
        const was = standing(voice);
        replaceOwnedClock(voice, now);
        retime(voice, now, r, over);
        // Before it is listed, so a sleep counts it among its own.
        this.#host.anchored(voice, now);
        const mixNow = this.#host.mixNow();
        entered(voice, was, appliesFrom(voice, now, mixNow), mixNow);
      }
      // A skip can already have begun the voice in this frame without any of it playing.
      // A fit later in the frame can still lay it out as an opening.
      if (voice.skipped && !voice.pendingSeek)
        voice.openingElapsed = voice.openingAtRate(openingRate(voice));
      if (voice.owner?.fitting) voice.rateWritten = true;
      this.#host.changed(voice, true);
      this.#host.settled(voice);
      if (this.#host.taping()) this.#host.record(this, 'rate', (h) => h.ramp(r, over));
    } finally {
      this.#host.unhush();
    }
  }

  seek(elapsed: number, opts?: SeekOptions): Doubt {
    if (!Number.isFinite(elapsed))
      throw new RangeError(`blits: a voice seeks to a finite time, not ${elapsed}`);
    this.#host.writable('seek');
    const voice = this.#cued;
    if (voice === null) return 'exact';
    const options = opts === undefined ? undefined : { state: opts.state };
    this.#host.hush();
    try {
      voice.written = true;
      this.#host.prepareClock(voice);
      // A pending voice's clock is anchored at its start, so it starts there on time.
      let ahead = false;
      if (voice.unstarted(this.#host.mixNow())) {
        const was = standing(voice);
        voice.openingElapsed = voice.anchorElapsed = elapsed;
        voice.pendingSeek = true;
        voice.pendingKeep = options?.state === 'keep';
        if (voice.stints !== null)
          entered(voice, was, clockBoundary(voice), this.#host.mixNow(), true, true);
      } else {
        const u = this.#host.nowFor(voice);
        const before = elapsedWith(voice, u);
        const was = standing(voice);
        replaceOwnedClock(voice, u);
        voice.rebase(u);
        this.#host.anchored(voice, u);
        ahead = elapsed > before;
        voice.anchorElapsed =
          voice.anchorNow === u ? elapsed : voice.anchorElapsed + (elapsed - before);
        const mixNow = this.#host.mixNow();
        entered(voice, was, appliesFrom(voice, u, mixNow), mixNow, true);
      }
      voice.seeks++;
      const doubt = this.#host.sought(voice, options?.state !== 'keep', ahead);
      this.#host.changed(voice, true);
      this.#host.settled(voice);
      if (this.#host.taping()) this.#host.record(this, 'seek', (h) => h.seek(elapsed, options));
      return doubt;
    } finally {
      this.#host.unhush();
    }
  }

  fade(opts?: FadeOptions<I>): void {
    const fade = handleFade(opts);
    if (fade.kind !== 'voice' && this instanceof OwnerVoiceHandle)
      throw new Error('blits: an owner fades as a whole, not by subject or at rest');
    this.#host.writable('fade');
    const voice = this.#cued;
    if (voice !== null) this.#fade(voice, fade);
  }

  #fade(voice: Voice<I, O>, fade: Fade<I>): void {
    const reduced = this.#host.beginCall(this.#host.fadeAsks(voice, fade));
    try {
      this.#host.fade(voice, fade);
      if (this.#host.taping()) this.#host.record(this, 'fade', (h) => h.#again(fade));
    } finally {
      this.#host.endCall(reduced);
    }
  }

  /** Makes a recorded fade once more, as `fade` made it. */
  #again(fade: Fade<I>): void {
    this.#host.writable('fade');
    const voice = this.#cued;
    if (voice !== null) this.#fade(voice, fade);
  }

  rise(opts?: RiseOptions): void {
    const options = opts === undefined ? undefined : { over: opts.over };
    if (options?.over !== undefined) rampTime(options.over);
    this.#host.writable('rise');
    const voice = this.#cued;
    if (voice === null) return;
    const reduced = this.#host.beginCall(
      (options?.over ?? voice.fade.in ?? voice.fade.out ?? 0) !== 0,
    );
    try {
      if (!this.#host.rise(voice, options)) return;
      voice.written = true;
      if (this.#host.taping()) this.#host.record(this, 'rise', (h) => h.rise(options));
    } finally {
      this.#host.endCall(reduced);
    }
  }

  /** Ends a quiet child retained by its owner, when a binding cuts the voices it cued. */
  cutQuiet(): boolean {
    this.#host.writable('drop');
    const voice = this.#cued;
    if (voice === null) return false;
    this.#host.hush();
    try {
      if (!this.#host.cutQuiet(voice)) return false;
      voice.written = true;
      if (this.#host.taping()) this.#host.record(this, 'cut', (h) => h.cutQuiet());
      return true;
    } finally {
      this.#host.unhush();
    }
  }

  release(): void {
    this.#checkTakes('release');
    this.#host.writable('release');
    const voice = this.#cued;
    if (voice === null) return;
    const reduced = this.#host.beginCall(true);
    try {
      voice.written = true;
      this.#host.release(voice);
      if (this.#host.taping()) this.#host.record(this, 'release', (h) => h.release());
    } finally {
      this.#host.endCall(reduced);
    }
  }

  get landed(): boolean {
    const voice = this.#cued;
    return voice !== null && this.#host.landed(voice);
  }

  get landsIn(): number {
    const voice = this.#voice;
    return voice === null || phaseOf(voice) === 'over'
      ? Number.POSITIVE_INFINITY
      : this.#host.landsIn(voice);
  }

  weightOf(subject: I): number {
    const voice = this.#voice;
    return voice === null ? 0 : this.#host.weightOf(voice, subject);
  }

  // The patch records each of these itself, so a seek plays them again without the handle. A done
  // voice's patch has no mix to record to, and a seek back that brings it back would apply the call.
  to(subject: I, target: Value, at?: number): void {
    this.#checkTakes('to');
    this.#host.writable('retarget');
    const voice = this.#cued;
    if (voice !== null) (voice.patch as unknown as Moves<I>).to(subject, target, at);
  }

  push(subject: I, velocity: Value, at?: number): void {
    this.#checkTakes('push');
    this.#host.writable('push');
    const voice = this.#cued;
    if (voice !== null) (voice.patch as unknown as Moves<I>).push(subject, velocity, at);
  }

  set(subject: I, value: Value, at?: number): void {
    this.#checkTakes('set');
    this.#host.writable('set');
    const voice = this.#cued;
    if (voice !== null) (voice.patch as unknown as Moves<I>).set(subject, value, at);
  }

  /** Throws for a call only another kind of voice takes, whatever phase this one is in. */
  #checkTakes(verb: keyof Takes): void {
    const takes = this.#voice === null ? this.#gone?.takes : takesOf(this.#voice);
    if (takes?.[verb] === false) throw new Error(WRONG_KIND[verb]);
  }

  read(subject: I, at?: number): Motion<Value> | undefined {
    const done = this.#voice;
    const voice =
      this.#cued ?? (at !== undefined && done?.motion !== undefined && !done.parked ? done : null);
    if (voice !== null) return this.#host.read(voice, subject, at);
    return at === undefined ? undefined : this.#gone?.read?.(subject, at);
  }
}

export class OwnerVoiceHandle<I, O> extends VoiceHandle<I, O> implements OwnerHandle<I> {
  readonly ownerHandle = true;
}

/** What a motion patch may be asked through its voice's handle; each kind has `read`, `set`, and one or both of the rest. */
interface Moves<I> {
  to(subject: I, target: Value, at?: number): void;
  push(subject: I, velocity: Value, at?: number): void;
  set(subject: I, value: Value, at?: number): void;
  read(subject: I, at?: number): Motion<Value> | undefined;
}

/** Which calls only some kinds of voice take it is one for. */
export type Takes = Readonly<Record<'to' | 'push' | 'set' | 'release', boolean>>;

const WRONG_KIND: Readonly<Record<keyof Takes, string>> = {
  to: 'blits: to needs a voice playing a spring or a tween',
  push: 'blits: push needs a voice playing a spring or a glide',
  set: 'blits: set needs a voice playing a motion patch',
  release: 'blits: release ends an arc’s hold, and this is no arc',
};

export function takesOf<I, O>(voice: Voice<I, O>): Takes {
  const patch = voice.patch as Partial<Moves<I>>;
  const moves = motionOf(voice.patch) !== undefined;
  return {
    to: moves && typeof patch.to === 'function',
    push: moves && typeof patch.push === 'function',
    set: moves && typeof patch.set === 'function',
    release: voice.arc !== null,
  };
}
