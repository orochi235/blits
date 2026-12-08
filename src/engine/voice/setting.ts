import type { Setting } from '../../types.js';
import { reading } from '../mix/signals/reading.js';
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
    const unkept = held?.unkept;
    let made: K;
    if (unkept === undefined) {
      // History restores keeps in call-entry order, including from nested initializers.
      kept.set(owner, PENDING);
      try {
        made = init();
      } catch (err) {
        kept.delete(owner);
        throw err;
      }
    } else {
      made = unkept.shift() as K;
      if (unkept.length === 0 && held !== null) held.unkept = undefined;
    }
    kept.set(owner, made);
    reading.kept++;
    return made;
  };
}

/**
 * A voice's setting. `keep` is made on first read: most patches keep no state, and a closure and
 * its context per voice cost a one-subject tween voice about 100 bytes.
 */
export class VoiceSetting<I, O> implements Setting<unknown> {
  timestamp = 0;
  dt = 0;
  elapsed = 0;
  pass = 0;
  weight = 0;
  state: unknown = undefined;
  /** The `Arg.MARK` a lane last filled `timestamp`, `elapsed` and `pass` under; 0 once anything else writes them. */
  mark = 0;
  private kept: Setting['keep'] | null = null;

  constructor(
    public host: unknown,
    readonly send: (event: unknown) => void,
    private readonly voice: Voice<I, O>,
  ) {}

  get keep(): Setting['keep'] {
    if (this.kept === null) this.kept = keeping(this.voice);
    return this.kept;
  }
}
