import type { Tape } from '../../types/history.js';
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
import { heading } from '../time/owner.js';
import { entered, keepOn, standing } from '../time/stints.js';
import type { Voice } from './voice.js';

/** What a voice's handle asks of the mix that cued it: one per mix, shared by every handle. */
export interface HandleHost<I, O> {
  /** The mix clock, or its owner's for a voice one holds; the voice's start before either reads. */
  nowFor(voice: Voice<I, O>): number;
  restoreClock(voice: Voice<I, O>): void;
  prepareClock(voice: Voice<I, O>): void;
  /** The mix clock; NaN before the first sync. */
  mixNow(): number;
  /** A handle write changed the voice: reschedule it, and refill the lanes. */
  changed(voice: Voice<I, O>): void;
  /**
   * The voice's clock jumped: for an owner, so did every clock it holds. With `rebuild`, their
   * state is made again for where they now are. How sure that leaves it.
   */
  sought(voice: Voice<I, O>, rebuild: boolean, ahead: boolean): Doubt;
  fade(voice: Voice<I, O>, opts: FadeOptions<I> | undefined): void;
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
  /** Defers wake listeners until a handle write and its tape record are complete. */
  hush(): void;
  unhush(): void;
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

/** Snapshot the accepted fields, including inherited getters and an explicitly undefined subject. */
function fadeOptions<I>(opts: FadeOptions<I>): FadeOptions<I> {
  const control = {
    over: opts.over,
    ...('at' in opts ? { at: opts.at } : {}),
    ...('deadline' in opts ? { deadline: opts.deadline } : {}),
  };
  return (
    'subject' in opts ? { ...control, subject: opts.subject as I } : control
  ) as FadeOptions<I>;
}

/** What a handle answers for a voice a history store paged out, which left long ago. */
export interface Gone {
  weight: number;
  rate: number;
  played: boolean;
}

/**
 * A voice's handle: the host's only way to control a voice once cued. A voice a history store
 * pages out is let go of here too, so the handle answers as a gone voice's does, and a seek that
 * revives it puts the revived voice behind the same handle.
 */
export class VoiceHandle<I, O> implements Handle<I> {
  readonly id: number;
  #voice: Voice<I, O> | null;
  #gone: Gone | null = null;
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
  static page<I, O>(h: VoiceHandle<I, O>, gone: Gone): void {
    h.#voice = null;
    h.#gone = gone;
  }

  /** Puts a voice revived from a history store behind the handle it had. */
  static rehome<I, O>(h: VoiceHandle<I, O>, voice: Voice<I, O>): void {
    h.#voice = voice;
    h.#gone = null;
  }

  /** Records the authored cue whose reachability a parked handle follows. */
  static recorded<I, O>(
    h: VoiceHandle<I, O>,
    tape: Tape,
    id: number | undefined,
    stamp: number,
  ): void {
    h.#cue = () => {
      const after = tape.depthAt(stamp);
      if (tape.timestampAt(after - 1) !== stamp) return false;
      return id === undefined || tape.idAt?.(after - 1) === id;
    };
  }

  get state(): Handle<I>['state'] {
    const voice = this.#voice;
    if (voice === null || (voice.parked && this.#cue?.() === false)) return 'done';
    return voice.state;
  }

  get owner(): OwnerHandle<I> | undefined {
    return (this.#voice?.owner?.handle ?? undefined) as OwnerHandle<I> | undefined;
  }

  get played(): Promise<boolean> {
    return this.#voice?.played ?? Promise.resolve(this.#gone?.played ?? false);
  }

  get done(): Promise<void> {
    return this.#voice?.done ?? Promise.resolve();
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
   */
  get #cued(): Voice<I, O> | null {
    const voice = this.#voice;
    return voice === null || voice.parked || voice.state === 'done' ? null : voice;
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
    if (voice === null || voice.state === 'done') return Number.NaN;
    this.#host.restoreClock(voice);
    const now = this.#host.mixNow();
    return Number.isNaN(now) ? voice.anchorElapsed : voice.rawAt(now, 0);
  }

  get rate(): number {
    const voice = this.#voice;
    if (voice === null) return this.#gone?.rate ?? 0;
    this.#host.restoreClock(voice);
    if (voice.unstarted(this.#host.mixNow())) return voice.ramp?.from ?? voice.rate;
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
        voice.lastWay = Math.sign((over > 0 ? from : r) || from || r) || voice.lastWay;
        // Nothing has played for a flip to carry on from: it starts at the end its rate there says.
        if (!voice.pendingSeek && !voice.skipped && Number.isFinite(voice.span))
          voice.anchorElapsed = (voice.ramp?.from ?? r) < 0 ? voice.span : 0;
        if (voice.stints !== null) entered(voice, was, clockBoundary(voice), this.#host.mixNow());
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
        const mixNow = this.#host.mixNow();
        entered(voice, was, appliesFrom(voice, now, mixNow), mixNow);
        this.#host.anchored(voice, now);
      }
      if (voice.owner?.fitting) voice.rateWritten = true;
      this.#host.changed(voice);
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
        voice.anchorElapsed = elapsed;
        voice.pendingSeek = true;
        voice.pendingKeep = options?.state === 'keep';
        if (voice.stints !== null)
          entered(voice, was, clockBoundary(voice), this.#host.mixNow(), true);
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
      this.#host.changed(voice);
      this.#host.settled(voice);
      if (this.#host.taping()) this.#host.record(this, 'seek', (h) => h.seek(elapsed, options));
      return doubt;
    } finally {
      this.#host.unhush();
    }
  }

  fade(opts?: FadeOptions<I>): void {
    this.#host.writable('fade');
    const voice = this.#cued;
    if (voice === null) return;
    const options = opts === undefined ? undefined : fadeOptions(opts);
    if (options?.at === 'rest' && options.over !== undefined)
      throw new Error('blits: a rest fade takes no over');
    this.#host.hush();
    try {
      this.#host.fade(voice, options);
      if (this.#host.taping()) this.#host.record(this, 'fade', (h) => h.fade(options));
    } finally {
      this.#host.unhush();
    }
  }

  rise(opts?: RiseOptions): void {
    this.#host.writable('rise');
    const voice = this.#cued;
    if (voice === null) return;
    const options = opts === undefined ? undefined : { over: opts.over };
    this.#host.hush();
    try {
      if (!this.#host.rise(voice, options)) return;
      voice.written = true;
      if (this.#host.taping()) this.#host.record(this, 'rise', (h) => h.rise(options));
    } finally {
      this.#host.unhush();
    }
  }

  /** Ends a quiet child retained by its owner, when a binding cuts the voices it cued. */
  cutQuiet(): boolean {
    const voice = this.#cued;
    if (voice === null) return false;
    this.#host.writable('drop');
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
    this.#host.writable('release');
    const voice = this.#cued;
    if (voice === null) return;
    this.#host.hush();
    try {
      voice.written = true;
      this.#host.release(voice);
      if (this.#host.taping()) this.#host.record(this, 'release', (h) => h.release());
    } finally {
      this.#host.unhush();
    }
  }

  get landed(): boolean {
    const voice = this.#voice;
    return voice !== null && this.#host.landed(voice);
  }

  get landsIn(): number {
    const voice = this.#voice;
    return voice === null ? Number.POSITIVE_INFINITY : this.#host.landsIn(voice);
  }

  weightOf(subject: I): number {
    const voice = this.#voice;
    return voice === null ? 0 : this.#host.weightOf(voice, subject);
  }

  // The patch records each of these itself, so a seek plays them again without the handle. A done
  // voice's patch has no mix to record to, and a seek back that brings it back would apply the call.
  to(subject: I, target: Value, at?: number): void {
    this.#host.writable('retarget');
    const voice = this.#cued;
    if (voice !== null) moves(voice.patch, 'to', 'a spring or a tween').to(subject, target, at);
  }

  push(subject: I, velocity: Value, at?: number): void {
    this.#host.writable('push');
    const voice = this.#cued;
    if (voice !== null)
      moves(voice.patch, 'push', 'a spring or a glide').push(subject, velocity, at);
  }

  set(subject: I, value: Value, at?: number): void {
    this.#host.writable('set');
    const voice = this.#cued;
    if (voice !== null) moves(voice.patch, 'set', 'a motion patch').set(subject, value, at);
  }

  read(subject: I, at?: number): Motion<Value> | undefined {
    const done = this.#voice;
    const voice =
      this.#cued ?? (at !== undefined && done?.motion !== undefined && !done.parked ? done : null);
    return voice === null ? undefined : this.#host.read(voice, subject, at);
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

/** A voice's patch as a motion that takes `verb`, or a throw naming the kinds that do. */
function moves<I>(patch: object, verb: 'to' | 'push' | 'set', kinds: string): Moves<I> {
  if (motionOf(patch) === undefined || typeof (patch as Partial<Moves<I>>)[verb] !== 'function')
    throw new Error(`blits: ${verb} needs a voice playing ${kinds}`);
  return patch as Moves<I>;
}
