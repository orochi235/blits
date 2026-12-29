import type { Setting } from '../../types.js';
import { sourceOf } from '../../values/motion/easing/remap.js';
import { clone, isolateShared } from '../mix/debug/clone.js';
import { passAt, phaseOf } from '../time/clock.js';
import type { Voice } from './voice.js';

// Every setting blits hands a callback is made here or in `setting.ts`; `test/owners.test.ts` refuses
// one made anywhere else, where it would drift from what a frame of play gives.

const PENDING = Symbol();

/**
 * A `keep` over a map of its own, for a read that leaves the voice's records alone. As a record's
 * does, it refuses an owner asked for inside its own initializer, and forgets one whose init threw.
 */
export function keepIn(kept?: Map<object, unknown>): Setting['keep'] {
  let map = kept;
  return function keep<K>(owner: object, init: () => K): K {
    map ??= new Map();
    if (map.has(owner)) {
      const value = map.get(owner);
      if (value === PENDING)
        throw new Error('blits: setting.keep cannot initialize the same owner recursively');
      return value as K;
    }
    map.set(owner, PENDING);
    try {
      const value = init();
      map.set(owner, value);
      return value;
    } catch (err) {
      map.delete(owner);
      throw err;
    }
  };
}

/**
 * A `keepIn` that starts each owner from a copy of what `kept` holds for it, leaving `kept` alone. The
 * entries are copied together when the first is asked for, so an object two of them hold is one in
 * the copies too.
 */
export function keepAside(kept: ReadonlyMap<object, unknown> | null | undefined): Setting['keep'] {
  const own = keepIn();
  let copies: ReadonlyMap<object, unknown> | undefined;
  return <K>(owner: object, init: () => K): K =>
    own(owner, () => {
      if (!kept?.has(owner)) return init();
      copies ??= copiesOf(kept);
      // Missing where it cannot be copied, which only a read that asks for it hears.
      return (copies.has(owner) ? copies.get(owner) : clone(kept.get(owner))) as K;
    });
}

/** The entries of `kept` that can be copied, copied as one graph. */
function copiesOf(kept: ReadonlyMap<object, unknown>): Map<object, unknown> {
  const together = (owners: readonly object[]): Map<object, unknown> => {
    const values = isolateShared(clone(owners.map((o) => kept.get(o)))) as unknown[];
    return new Map(owners.map((o, i) => [o, values[i]]));
  };
  const owners = [...kept.keys()];
  try {
    return together(owners);
  } catch {
    return together(
      owners.filter((o) => {
        try {
          clone(kept.get(o));
          return true;
        } catch {
          return false;
        }
      }),
    );
  }
}

/** A `send` that goes nowhere. */
export const unsent = (): void => {};

/**
 * Gives `setting` the state `of` answers, asked for only once a callback reads it. Not a field of the
 * setting's class, so a frame's settings stay as cheap as they are.
 */
export function stateFrom(setting: SampleSetting, of: () => unknown): void {
  Object.defineProperty(setting, 'state', { get: of, enumerable: true, configurable: true });
}

/** The setting of a read outside play: its `keep` and `send` are the reader's, not the voice's. */
export class SampleSetting<S = unknown, H = unknown> implements Setting<S, H> {
  timestamp = 0;
  dt = 0;
  elapsed = 0;
  pass = 0;
  weight = 0;
  /** The subject's stagger, as `VoiceSetting.lag` gives it. */
  lag = 0;
  state = undefined as S;

  constructor(
    public host: H,
    readonly keep: Setting['keep'],
    readonly send: Setting['send'],
  ) {}

  /** Sets `elapsed` and `pass` from a subject's shown voice time, as a frame of play sets them. */
  place<I, O>(voice: Voice<I, O>, shown: number): void {
    const { duration, passes, remap } = voice;
    this.elapsed = remap === null ? shown : sourceOf(remap, phaseOf(shown, duration, passes));
    this.pass = passAt(shown, duration, passes);
  }
}

/**
 * The setting a blend's selector is called with. Its fields can also be copied with object spread.
 */
export class SelectorSetting implements Setting {
  elapsed: number;
  /** Its own field, not a getter, so a copy spread from the setting has it. */
  dt: number;
  readonly pass = 0;
  readonly weight = 0;
  readonly state = undefined;
  host: unknown;
  send: Setting['send'];
  keep: Setting['keep'];

  constructor(
    public timestamp: number,
    dt: number,
    from: Setting<unknown>,
    keep = from.keep,
  ) {
    this.elapsed = timestamp;
    this.dt = dt;
    this.host = from.host;
    this.send = from.send;
    this.keep = keep;
  }

  /** Refresh a solo share's cached adapter from the setting of the current read. */
  refresh(from: Setting<unknown>): void {
    this.timestamp = this.elapsed = from.timestamp;
    this.dt = from.dt;
    this.host = from.host;
    this.send = from.send;
    this.keep = from.keep;
  }
}
