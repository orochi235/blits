import { Ambient } from '../../../nest.js';
import type { Setting, Signal } from '../../../types.js';
import { reading } from './reading.js';

/** What each input under a weight read, by its place in `inputsUnder`; null for one that could not be read. */
export type Reads = (number | null)[];

/** One weight's read, whose inputs are being recorded or answered from a recording. */
export interface Taps {
  readonly mix: object | null;
  readonly subject: unknown;
  readonly inputs: readonly object[];
  readonly reads: Reads;
  readonly replays: boolean;
  /** Whether it read one of them for another subject, which `reads` has no place for. */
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
  const i = t.inputs.indexOf(signal);
  // Another mix's probe is not the read being taken.
  if (i < 0 || t.mix !== reading.mix) return read(subject, setting);
  if (!Object.is(subject, t.subject) && !alike.has(signal)) {
    t.foreign = true;
    return read(subject, setting);
  }
  if (t.replays) return t.reads[i] ?? read(subject, setting);
  const v = read(subject, setting);
  t.reads[i] = v;
  return v;
}

/** Taps for a read of a weight for `subject` in the mix reading now: answered from `was`, or recorded without it. */
export const tapsFor = (inputs: readonly object[], subject: unknown, was?: Reads): Taps => ({
  mix: reading.mix,
  subject,
  inputs,
  reads: was ?? inputs.map(() => null),
  replays: was !== undefined,
  foreign: false,
});

/** Runs `f`, a weight's read, through `t`. */
export const tapping = (t: Taps, f: () => number): number => taps.within(t, f);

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
  if (!inputs.some((input, i) => reads[i] === null && asks(input))) return;
  const { live } = reading;
  const outer = taps.enter(null);
  reading.live = false;
  try {
    const aside = setting();
    for (const [i, input] of inputs.entries())
      if (reads[i] === null && asks(input)) reads[i] = (input as Signal<unknown>)(subject, aside);
  } finally {
    taps.now = outer;
    reading.live = live;
  }
}
