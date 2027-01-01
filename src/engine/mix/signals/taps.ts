import { Ambient, Loans } from '../../../nest.js';
import type { Setting, Signal } from '../../../types.js';
import { reading } from './reading.js';

/** What each input under a weight read, by its place in `inputsUnder`; null for one that could not be read. */
export type Reads = (number | null)[];

/** One weight's read, whose inputs are being recorded or answered from a recording. */
export interface Taps {
  mix: object | null;
  depth: number | undefined;
  subject: unknown;
  inputs: readonly object[];
  readonly reads: Reads;
  readonly replays: boolean;
  /** Whether a read cannot be represented in one slot per input. */
  foreign: boolean;
}

/** The weight read under way whose inputs are tapped; null outside one. */
const taps = new Ambient<Taps | null>(null);

/** Signals that read the same for every subject: only `level`'s, since a function's `length` can't say. */
export const alike = new WeakSet<object>();

/** Signals blits made, whose reads a weight built on them can record and answer. */
const tapped = new WeakSet<object>();

export const isTapped = (signal: object): boolean => tapped.has(signal);

type Read<I, H> = (subject: I, setting: Setting<unknown, H>) => number;

/** `read` as a signal of its own, whoever calls it, so a weight built on it can record what it read. */
export function tap<I, H>(read: Read<I, H>): Signal<I, H> {
  const signal = (subject: I, setting: Setting<unknown, H>): number =>
    taps.now === null ? read(subject, setting) : through(taps.now, signal, read, subject, setting);
  tapped.add(signal);
  return signal as Signal<I, H>;
}

function through<I, H>(
  t: Taps,
  signal: object,
  read: Read<I, H>,
  subject: I,
  setting: Setting<unknown, H>,
): number {
  // A nested read has its own tap scope, even in the same mix.
  if (t.mix !== reading.mix || t.depth !== reading.mix?.readDepth) return read(subject, setting);
  const i = t.inputs.indexOf(signal);
  if (i < 0) return read(subject, setting);
  if (!Object.is(subject, t.subject) && !alike.has(signal)) {
    t.foreign = true;
    return read(subject, setting);
  }
  const was = t.reads[i];
  if (t.replays && was != null) return was;
  const outer = taps.enter(null);
  let value: number;
  try {
    value = read(subject, setting);
  } finally {
    taps.now = outer;
  }
  if (!t.replays) {
    if (was != null && !Object.is(was, value)) t.foreign = true;
    t.reads[i] = value;
  }
  return value;
}

/** Taps answering a read back of a weight for `subject` in the mix reading now from `was`. */
export const replaying = (inputs: readonly object[], subject: unknown, was: Reads): Taps => ({
  mix: reading.mix,
  depth: reading.mix?.readDepth,
  subject,
  inputs,
  reads: was,
  replays: true,
  foreign: false,
});

/** Runs `f`, a weight's read, through `t`. */
export const tapping = (t: Taps, f: () => number): number => taps.within(t, f);

const none: readonly object[] = [];

const lent = new Loans<Taps>(() => ({
  mix: null,
  depth: undefined,
  subject: undefined,
  inputs: none,
  reads: [],
  replays: false,
  foreign: false,
}));

/**
 * Taps recording a read of a weight for `subject` in the mix reading now, lent until `giveTaps`: one made
 * for each read is garbage for every subject every frame. `recordInput` copies its `reads`.
 */
export function takeTaps(inputs: readonly object[], subject: unknown): Taps {
  const t = lent.take();
  t.mix = reading.mix;
  t.depth = reading.mix?.readDepth;
  t.subject = subject;
  t.inputs = inputs;
  t.foreign = false;
  const { reads } = t;
  reads.length = inputs.length;
  for (let i = 0; i < reads.length; i++) reads[i] = null;
  return t;
}

export function giveTaps(t: Taps): void {
  // Lent again it may wait a long time, and would keep them alive.
  t.mix = null;
  t.subject = undefined;
  t.inputs = none;
  lent.give();
}

/** Has reads go through `t`, or none for null, and gives what they went through, for `leaveTaps`. */
export const enterTaps = (t: Taps | null): Taps | null => taps.enter(t);

export const leaveTaps = (outer: Taps | null): void => {
  taps.now = outer;
};

/**
 * Reads the inputs a weight left unread that `asks` allows, through a setting that keeps nothing: a
 * weight that stops at a 0 may not on a read back, where its ball stands elsewhere.
 */
export function readRest(
  inputs: readonly object[],
  reads: Reads,
  subject: unknown,
  asks: (input: object) => boolean,
  setting: () => Setting<unknown>,
): void {
  const { live } = reading;
  const outer = taps.enter(null);
  reading.live = false;
  try {
    let aside: Setting<unknown> | undefined;
    for (let i = 0; i < inputs.length; i++) {
      const input = inputs[i] as Signal<unknown>;
      if (reads[i] !== null) continue;
      // A `level` takes no notice of what it is called with.
      if (alike.has(input)) reads[i] = (input as () => number)();
      else if (asks(input)) {
        aside ??= setting();
        reads[i] = input(subject, aside);
      }
    }
  } finally {
    taps.now = outer;
    reading.live = live;
  }
}
