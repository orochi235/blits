import type { Setting } from '../../types.js';
import { sourceOf } from '../../values/motion/easing/remap.js';
import { scopedKeep } from '../mix/signals/blend.js';
import { reading } from '../mix/signals/reading.js';
import type { Subject } from '../subject/subject.js';
import { passAt, phaseOf } from '../time/clock.js';
import { elapsedAt } from '../time/origin.js';
import type { Voice } from './voice.js';

const PENDING = Symbol();

/**
 * A voice's `setting.keep`, one per voice: a setting is valid only during its call, so the state
 * goes on the record of the subject being called for, `keepOn`, or on the voice before any is.
 */
function rollBackKeeps(
  kept: Map<object, unknown>,
  held: { keepSpans?: Map<object, number> } | null,
  size: number,
  count: number,
): void {
  let i = 0;
  for (const key of kept.keys()) {
    if (i++ < size) continue;
    kept.delete(key);
    held?.keepSpans?.delete(key);
  }
  reading.kept = count;
}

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
          rollBackKeeps(kept, held, size, count);
          held.unkept = unkept;
          held.unkeptSpans = spans;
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
      const count = reading.kept;
      kept.set(owner, PENDING);
      try {
        made = init();
      } catch (err) {
        rollBackKeeps(kept, held, size, count);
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

/** A stepping voice's `elapsed` and `pass`, and the mix time and delay they are owed for. */
class Owed {
  elapsed = 0;
  pass = 0;
  /** NaN once they are worked out. */
  at = Number.NaN;
  delay = 0;
}

/**
 * A voice's setting. A host's `{ ...setting }` copies every field its type gives, so each is the
 * setting's own. A step defers `elapsed` and `pass` (`defer`) and they are worked out on first read:
 * most steps read neither, and working them out every step cost `back` 1000×3 700 kB and 30% of a
 * frame. Only a voice whose patch steps has them as accessors, since each own accessor costs a voice
 * about 0.2 µs to define; on any other they are plain values. Which one is settled as it is made,
 * as turning a plain field into an accessor later leaves V8 a slow object.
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
  /** The stagger of the subject whose patch or signal is being read. */
  lag = 0;
  readonly keep: Setting['keep'];
  #selectorKeep: Setting['keep'] | undefined;
  /** What `elapsed` and `pass` read, where the patch steps; null where they are plain fields. */
  readonly #owed: Owed | null;

  constructor(
    public host: unknown,
    readonly send: (event: unknown) => void,
    private readonly voice: Voice<I, O>,
  ) {
    this.keep = keeping(voice);
    if (voice.patch.step === undefined) {
      this.#owed = null;
      this.elapsed = 0;
      this.pass = 0;
    } else {
      this.#owed = new Owed();
      Object.defineProperties(this, TIMES);
    }
  }

  /** Has it called for `held`'s subject: `keep` keeps on that record, and `lag` is its stagger. */
  callFor(held: Subject<unknown>): void {
    this.voice.keepOn = held;
    this.lag = held.delay;
  }

  get selectorKeep(): Setting['keep'] | undefined {
    const blend = this.voice.blend;
    if (blend === null) return undefined;
    this.#selectorKeep ??= scopedKeep(blend.of, this.keep);
    return this.#selectorKeep;
  }

  /** Sets `elapsed` and `pass` together, dropping any owed. */
  setTimes(elapsed: number, pass: number): void {
    const owed = this.#owed;
    if (owed === null) {
      this.elapsed = elapsed;
      this.pass = pass;
      return;
    }
    owed.elapsed = elapsed;
    owed.pass = pass;
    owed.at = Number.NaN;
  }

  /** Sets both from a subject's shown voice time, through the voice's remap. */
  placeAt(elapsed: number): void {
    const voice = this.voice;
    const remap = voice.remap;
    this.setTimes(
      remap === null ? elapsed : sourceOf(remap, phaseOf(elapsed, voice.duration, voice.passes)),
      passAt(elapsed, voice.duration, voice.passes),
    );
  }

  /** Owes `elapsed` and `pass` for a step at mix time `at` of a subject delayed by `delay`. */
  defer(at: number, delay: number): void {
    const owed = this.#owed;
    if (owed === null) {
      this.placeFor(at, delay);
      return;
    }
    owed.at = at;
    owed.delay = delay;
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
    const { timestamp, dt, weight, state, host, mark, lag } = this;
    const { keepOn } = this.voice;
    const owed = this.#owed;
    const { elapsed, pass } = owed ?? this;
    const at = owed === null ? Number.NaN : owed.at;
    const delay = owed === null ? 0 : owed.delay;
    return () => {
      this.timestamp = timestamp;
      this.dt = dt;
      this.weight = weight;
      this.state = state;
      this.host = host;
      this.mark = mark;
      this.lag = lag;
      this.setTimes(elapsed, pass);
      if (owed !== null) {
        owed.at = at;
        owed.delay = delay;
      }
      this.voice.keepOn = keepOn;
    };
  }

  /** The times of a setting whose patch steps, worked out if they were owed. */
  static timesOf(s: VoiceSetting<unknown, unknown>): Owed {
    const owed = s.#owed as Owed;
    if (!Number.isNaN(owed.at)) s.placeFor(owed.at, owed.delay);
    return owed;
  }

  private placeFor(at: number, delay: number): void {
    this.placeAt(this.voice.shownAt(elapsedAt(this.voice, at) - delay, at));
  }
}

/** One descriptor for every stepping setting, so they share a map. */
const TIMES: PropertyDescriptorMap = {
  elapsed: {
    get(this: VoiceSetting<unknown, unknown>) {
      return VoiceSetting.timesOf(this).elapsed;
    },
    set(this: VoiceSetting<unknown, unknown>, v: number) {
      VoiceSetting.timesOf(this).elapsed = v;
    },
    enumerable: true,
  },
  pass: {
    get(this: VoiceSetting<unknown, unknown>) {
      return VoiceSetting.timesOf(this).pass;
    },
    set(this: VoiceSetting<unknown, unknown>, v: number) {
      VoiceSetting.timesOf(this).pass = v;
    },
    enumerable: true,
  },
};
