import type { Setting } from '../../types.js';
import { sourceOf } from '../../values/motion/easing/remap.js';
import { scopedKeep } from '../mix/signals/blend.js';
import { reading } from '../mix/signals/reading.js';
import { passAt, phaseOf } from '../time/clock.js';
import { elapsedAt } from '../time/origin.js';
import type { Voice } from './voice.js';

const PENDING = Symbol();

/**
 * A voice's `setting.keep`, one per voice: a setting is valid only during its call, so the state
 * goes on the record of the subject being called for, `keepOn`, or on the voice before any is.
 */
export function keeping<I, O>(voice: Voice<I, O>): Setting['keep'] {
  return function keep<K>(owner: object, init: () => K): K {
    const held = voice.keepOn;
    let kept = held === null ? voice.ownKept : held.kept;
    if (kept === null) {
      kept = new Map();
      if (held === null) voice.ownKept = kept;
      else held.kept = kept;
    }
    if (kept.has(owner)) {
      const value = kept.get(owner);
      if (value === PENDING)
        throw new Error('blits: setting.keep cannot initialize the same owner recursively');
      return value as K;
    }
    const size = kept.size;
    const unkept = held?.unkept;
    let made: K;
    if (held !== null && unkept !== undefined) {
      const spans = held.unkeptSpans;
      const span = spans?.[0] ?? 0;
      made = unkept[0] as K;
      if (span > 0) {
        // Give the initializer only its own subtree of saved entries.
        const count = reading.kept;
        kept.set(owner, PENDING);
        held.unkept = unkept.slice(1, span + 1);
        held.unkeptSpans = spans?.slice(1, span + 1);
        try {
          init();
        } catch (err) {
          let i = 0;
          for (const key of kept.keys()) {
            if (i++ < size) continue;
            kept.delete(key);
            held.keepSpans?.delete(key);
          }
          held.unkept = unkept;
          held.unkeptSpans = spans;
          reading.kept = count;
          throw err;
        }
        held.unkept = unkept.length > span + 1 ? unkept.slice(span + 1) : undefined;
        held.unkeptSpans = spans?.slice(span + 1);
      } else {
        unkept.shift();
        spans?.shift();
        if (unkept.length === 0) held.unkept = undefined;
      }
      if (held.unkept === undefined) held.unkeptSpans = undefined;
    } else {
      // History restores keeps in call-entry order, including from nested initializers.
      kept.set(owner, PENDING);
      try {
        made = init();
      } catch (err) {
        kept.delete(owner);
        throw err;
      }
    }
    const nested = kept.size - size - 1;
    if (held !== null && nested > 0) {
      held.keepSpans ??= new Map();
      held.keepSpans.set(owner, nested);
    }
    kept.set(owner, made);
    reading.kept++;
    return made;
  };
}

/**
 * A voice's setting. `keep` is made on first read: most patches keep no state, and a closure and
 * its context per voice cost a one-subject tween voice about 100 bytes.
 *
 * `elapsed` and `pass` are own accessors, so a host's `{ ...setting }` still copies their values.
 * A step defers them (`defer`) and they are worked out on first read: most steps read neither, and
 * working them out every step cost `back` 1000×3 700 kB and 30% of a frame.
 */
export class VoiceSetting<I, O> implements Setting<unknown> {
  timestamp = 0;
  dt = 0;
  declare elapsed: number;
  declare pass: number;
  weight = 0;
  state: unknown = undefined;
  /** The `Arg.MARK` a lane last filled `timestamp`, `elapsed` and `pass` under; 0 once anything else writes them. */
  mark = 0;
  #kept: Setting['keep'] | null = null;
  #selectorKeep: Setting['keep'] | undefined;
  #elapsed = 0;
  #pass = 0;
  /** The mix time and delay `elapsed` and `pass` are owed for; NaN once they are worked out. */
  #at = Number.NaN;
  #delay = 0;

  constructor(
    public host: unknown,
    readonly send: (event: unknown) => void,
    private readonly voice: Voice<I, O>,
  ) {
    Object.defineProperties(this, FIELDS);
  }

  /** The stagger of the subject whose patch or signal is being read. */
  get lag(): number {
    return this.voice.keepOn?.delay ?? 0;
  }

  get keep(): Setting['keep'] {
    if (this.#kept === null) this.#kept = keeping(this.voice);
    return this.#kept;
  }

  get selectorKeep(): Setting['keep'] | undefined {
    const blend = this.voice.blend;
    if (blend === null) return undefined;
    this.#selectorKeep ??= scopedKeep(blend.of, this.keep);
    return this.#selectorKeep;
  }

  /** Sets `elapsed` and `pass` together, dropping any owed. */
  setTimes(elapsed: number, pass: number): void {
    this.#elapsed = elapsed;
    this.#pass = pass;
    this.#at = Number.NaN;
  }

  /** Sets both from a subject's shown voice time, through the voice's remap. */
  placeAt(elapsed: number): void {
    const voice = this.voice;
    const remap = voice.remap;
    this.#elapsed =
      remap === null ? elapsed : sourceOf(remap, phaseOf(elapsed, voice.duration, voice.passes));
    this.#pass = passAt(elapsed, voice.duration, voice.passes);
    this.#at = Number.NaN;
  }

  /** Owes `elapsed` and `pass` for a step at mix time `at` of a subject delayed by `delay`. */
  defer(at: number, delay: number): void {
    this.#at = at;
    this.#delay = delay;
  }

  /** Copies another setting's fields, its times worked out. */
  copyFrom(from: VoiceSetting<I, O>): void {
    this.timestamp = from.timestamp;
    this.dt = from.dt;
    this.setTimes(from.elapsed, from.pass);
    this.weight = from.weight;
    this.state = from.state;
    this.mark = from.mark;
  }

  /** Saves the current call, including timing that may still be deferred. */
  save(): () => void {
    const { timestamp, dt, weight, state, host, mark } = this;
    const { keepOn } = this.voice;
    const elapsed = this.#elapsed;
    const pass = this.#pass;
    const at = this.#at;
    const delay = this.#delay;
    return () => {
      this.timestamp = timestamp;
      this.dt = dt;
      this.weight = weight;
      this.state = state;
      this.host = host;
      this.mark = mark;
      this.#elapsed = elapsed;
      this.#pass = pass;
      this.#at = at;
      this.#delay = delay;
      this.voice.keepOn = keepOn;
    };
  }

  static elapsedOf(s: VoiceSetting<unknown, unknown>): number {
    if (!Number.isNaN(s.#at)) s.settle();
    return s.#elapsed;
  }

  static passOf(s: VoiceSetting<unknown, unknown>): number {
    if (!Number.isNaN(s.#at)) s.settle();
    return s.#pass;
  }

  static setElapsed(s: VoiceSetting<unknown, unknown>, v: number): void {
    if (!Number.isNaN(s.#at)) s.settle();
    s.#elapsed = v;
  }

  static setPass(s: VoiceSetting<unknown, unknown>, v: number): void {
    if (!Number.isNaN(s.#at)) s.settle();
    s.#pass = v;
  }

  private settle(): void {
    const at = this.#at;
    this.placeAt(this.voice.shownAt(elapsedAt(this.voice, at) - this.#delay, at));
  }
}

/** One descriptor for every setting, so they share a map. */
const FIELDS: PropertyDescriptorMap = {
  keep: { ...Object.getOwnPropertyDescriptor(VoiceSetting.prototype, 'keep'), enumerable: true },
  lag: { ...Object.getOwnPropertyDescriptor(VoiceSetting.prototype, 'lag'), enumerable: true },
  elapsed: {
    get(this: VoiceSetting<unknown, unknown>) {
      return VoiceSetting.elapsedOf(this);
    },
    set(this: VoiceSetting<unknown, unknown>, v: number) {
      VoiceSetting.setElapsed(this, v);
    },
    enumerable: true,
  },
  pass: {
    get(this: VoiceSetting<unknown, unknown>) {
      return VoiceSetting.passOf(this);
    },
    set(this: VoiceSetting<unknown, unknown>, v: number) {
      VoiceSetting.setPass(this, v);
    },
    enumerable: true,
  },
};
