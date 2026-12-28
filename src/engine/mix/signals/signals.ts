import { refuse } from '../../../refuse.js';
import type { Easing, Setting, Signal } from '../../../types.js';
import { curve as curveOf } from '../../../values/motion/easing/easing.js';
import { clampWeight } from '../../time/clock.js';
import { reading } from './reading.js';
import { changedSince, report } from './sleepers.js';
import { alike, isTapped, tap } from './taps.js';

/** Input signals whose every change bumps `reading.inputs`: `input`'s, and those built only on them. */
const told = new WeakSet<object>();

/** Whether a change to an input signal reaches `reading.inputs`, so a lane fill can see it. */
export const heard = (signal: object): boolean => told.has(signal);

/** Whether this signal or an input it declares has reported since the last read. */
export function inputChangedSince(signal: object, since: number): boolean {
  return (
    changedSince(signal, since) ||
    (parts.get(signal) ?? []).some((of) => inputChangedSince(of, since))
  );
}

/** Signals that change only when they report it: `level`'s, and `input`'s once one has reported. */
const reports = new WeakSet<object>();

/** Combinators reading nothing but the signals they are built on. */
const pure = new WeakSet<object>();

/** What a follower (`slew`, `lag`, `gate`) notes of its reads in one mix, for `steadyAt`. */
export interface Followed {
  /** Number of the last frame that read it. */
  readAt: number;
  /** Number of the last frame a read found it short of its input. */
  movedAt: number;
  /** Mix time a sleeping mix weighted by it woke, before which it stood still. */
  wokeAt: number;
}

/** Each follower's notes, by the mix reading it: two mixes on their own clocks keep their own. */
const followers = new WeakMap<object, WeakMap<object, Followed>>();

/** The mix a projection's copy stands in for, whose notes the copy's reads count from. */
const stands = new WeakMap<object, object>();

/** Has the reads of projection copy `copy` count from the notes of `mix`. */
export const standsFor = (copy: object, mix: object): void => {
  stands.set(copy, stands.get(mix) ?? mix);
};

function notesIn(signal: object, mix: object): Followed | undefined {
  const byMix = followers.get(signal);
  if (byMix === undefined) return undefined;
  let f = byMix.get(mix);
  if (f === undefined) {
    f = { readAt: Number.NaN, movedAt: Number.NaN, wokeAt: Number.NEGATIVE_INFINITY };
    byMix.set(mix, f);
  }
  return f;
}

/** Follower `signal`'s notes in the mix reading it now; undefined outside a mix's probe or pull. */
export function notesOf(signal: object): Followed | undefined {
  const mix = reading.mix;
  return mix === null ? undefined : notesIn(signal, stands.get(mix) ?? mix);
}

/** Marks `read` a follower of `of`. */
export function following<I, H>(
  read: (subject: I, setting: Setting<unknown, H>) => number,
  of: Signal<I, H>,
): Signal<I, H> {
  const signal = marked<I, H>(read, [of]);
  followers.set(signal, new WeakMap());
  return signal;
}

/**
 * Whether `signal` reads the same in `mix` from `frame` until an input reports a change. No
 * input under it may have reported one since `reading.inputs` stood at `since`, and a follower has
 * to have been read by that mix in that frame and found on its input.
 */
export function steadyAt(signal: object, frame: number, mix: object, since: number): boolean {
  if (reports.has(signal)) return !changedSince(signal, since);
  const of = parts.get(signal);
  if (of === undefined) return false;
  if (followers.has(signal)) {
    const f = followers.get(signal)?.get(mix);
    if (f === undefined || f.readAt !== frame || f.movedAt === frame) return false;
  } else if (!pure.has(signal)) return false;
  return of.every((s) => steadyAt(s, frame, mix, since));
}

/** Whether a follower lies anywhere under `signal`, itself included. */
export function followed(signal: object): boolean {
  return followers.has(signal) || (parts.get(signal) ?? []).some(followed);
}

/** Whether `signal` is a follower itself. */
export const follows = (signal: object): boolean => followers.has(signal);

const quiets = new WeakMap<object, boolean>();

/**
 * Whether asking `signal` runs none of the host's code: a `level`, or blits' own combinators over them. A
 * host's own input may read or move a mix as it is asked.
 */
export function quiet(signal: object): boolean {
  let is = quiets.get(signal);
  if (is === undefined) {
    is =
      alike.has(signal) ||
      ((pure.has(signal) || followers.has(signal)) && (parts.get(signal) ?? []).every(quiet));
    quiets.set(signal, is);
  }
  return is;
}

/** Has every follower under `signal` count its next step in `mix` from mix time `now`, when it woke. */
export function wokenAt(signal: object, now: number, mix: object): void {
  const f = notesIn(signal, mix);
  if (f !== undefined) f.wokeAt = now;
  for (const s of parts.get(signal) ?? []) wokenAt(s, now, mix);
}

/** The inputs under `signal`, itself included, that report their changes, which wake a mix asleep on it. */
export function* reporters(signal: object): Generator<object> {
  if (reports.has(signal)) {
    yield signal;
    return;
  }
  for (const s of parts.get(signal) ?? []) yield* reporters(s);
}

const asPure = <S extends object>(signal: S): S => {
  pure.add(signal);
  return signal;
};

/** Whether a signal reads the same for every subject, so one read serves them all. */
export const subjectFree = (signal: object): boolean => alike.has(signal);

const inputOf = (signals: readonly { readonly input?: boolean }[]): boolean =>
  signals.some((s) => s.input);

/** The signals a combinator reads, for whatever has to see through it to theirs. */
const parts = new WeakMap<object, readonly object[]>();

/** The signals `signal` is built on, where a combinator or `input(read, of)` made it. */
export const partsOf = (signal: object): readonly object[] | undefined => parts.get(signal);

export const marked = <I, H>(
  read: (subject: I, setting: Setting<unknown, H>) => number,
  of: readonly Signal<I, H>[],
): Signal<I, H> => {
  const signal = inputOf(of) ? tap(read) : (read as Signal<I, H>);
  parts.set(signal, of);
  if (signal === read) return signal;
  if (of.every((s) => !s.input || told.has(s))) told.add(signal);
  return Object.assign(signal, { input: true });
};

/**
 * The largest of several signals, for each subject.
 *
 * @category signal
 */
export function peak<I, H = unknown>(...signals: readonly Signal<I, H>[]): Signal<I, H> {
  return asPure(
    marked<I, H>((subject, setting) => {
      let out = 0;
      for (const s of signals) {
        const v = s(subject, setting);
        if (v > out) out = v;
      }
      return out;
    }, signals),
  );
}

/** A blend member's share of its signal's read `k`: the members' stops sit evenly along 0..1. */
export function shareOf(k: number, i: number, stops: number): number {
  const d = stops === 0 ? 0 : Math.abs(k * stops - i);
  return d >= 1 ? 0 : 1 - d;
}

/**
 * The weight `mix.blend` gives member `i` of `n` when `by` reads a given value. The members sit at
 * evenly spaced stops from 0 to 1; a member weighs 1 when `by` is at its stop, falling to 0 at the
 * stops either side. With two members, `share(by, 0, 2)` is `1 - by` and `share(by, 1, 2)` is `by`.
 * Use it to weight voices cued on their own as if they were members of one blend.
 *
 * @category signal
 */
export function share<I, H = unknown>(by: Signal<I, H>, i: number, n: number): Signal<I, H> {
  if (!Number.isInteger(n) || n < 1 || !Number.isInteger(i) || i < 0 || i >= n)
    throw new Error(`blits: share wants a member 0 to ${n - 1}, not ${i}`);
  return asPure(marked<I, H>((subject, setting) => shareOf(by(subject, setting), i, n - 1), [by]));
}

/**
 * The signal `input` returns, with `touch` to report a change.
 *
 * @category signal
 */
export interface Input<I, H = unknown> extends Signal<I, H> {
  /** Reports a change to what the signal reads. */
  touch(): void;
}

/**
 * Makes `read` a signal driven from outside the clock. Cue the signal it returns, not `read`. A host's own signal has to be one for
 * `assess` and a history's {@link HistoryOptions.inputs | `inputs`} to treat it as one. Two uses:
 *
 * `input(read)` is an input of the host's own: a pointer, a volume, a value in a store. The host
 * calls {@link Input.touch | `touch()`} after each change to what `read` reads, and a voice weighted by the signal, or by
 * `peak`, `slew`, `lag` or `gate` over it, keeps its lane. A change nobody reports shows once the
 * mix's clock next moves. Once it has reported one change, a mix may go {@link Mix.inert | `inert`} between changes, so
 * report every one.
 *
 * `input(read, of)` is a signal built on others, as a wrapper that clamps one is: `of` lists every
 * signal `read` calls, and the result is an input where any of them is, and reports its changes
 * where they all do. Read what the host holds through an `input` of its own, listed there, not as a plain
 * variable: beside an {@link Mix.around | `around`}, history records only the inputs listed.
 *
 * @category signal
 */
export function input<I, H = unknown>(
  read: (subject: I, setting: Setting<unknown, H>) => number,
  of?: readonly Signal<I, H>[],
): Input<I, H> {
  if (of !== undefined) {
    const signal = marked(read, of);
    return Object.assign(signal, { touch: () => report(reporters(signal)) });
  }
  const signal = own(read);
  told.add(signal);
  return Object.assign(signal, {
    input: true as const,
    touch() {
      reports.add(signal);
      report([signal]);
    },
  });
}

/** The signal `input` made of each function, one however often it is asked. */
const owns = new WeakMap<object, object>();

/** The signal that stands for `read`: itself where blits already knows it by its own identity. */
function own<I, H>(read: (subject: I, setting: Setting<unknown, H>) => number): Signal<I, H> {
  if (isTapped(read) || parts.has(read) || spatial.has(read)) return read as Signal<I, H>;
  let signal = owns.get(read) as Signal<I, H> | undefined;
  if (signal === undefined) {
    signal = tap(read);
    owns.set(read, signal);
  }
  return signal;
}

/** Signals `around` made, whose ball is known by the function itself. */
export const spatial = new WeakSet<object>();

/**
 * The signal `level` returns, with `set` to write it.
 *
 * @category signal
 */
export interface Level<I, H = unknown> extends Signal<I, H> {
  /** Writes the level, reporting the change; writing the value it holds already does nothing. */
  set(v: number): void;
}

/**
 * A signal holding one number your code sets, such as a slider's value or a toggle as 0 or 1. Call
 * {@link Level.set | `set`} to change it; every voice it weights follows.
 *
 * @category signal
 */
export function level<I, H = unknown>(initial = 0): Level<I, H> {
  if (!Number.isFinite(initial)) refuse('level', 'initial', 'finite', initial);
  let value = initial;
  const read = input<I, H>(() => value);
  alike.add(read);
  reports.add(read);
  return Object.assign(read, {
    set(v: number) {
      if (Object.is(v, value)) return;
      value = v;
      report([read]);
    },
  });
}

/**
 * What `scale` takes.
 *
 * @category signal
 */
export interface ScaleOptions {
  /**
   * The curve the 0..1 reading runs through, as a voice's easing takes it: `'ease-in'` rises slowly
   * from `from` and fast near `to`. A curve that overshoots is held to 0..1. Default: straight.
   */
  curve?: Easing;
}

/**
 * A signal reading `of` rescaled from a host's own range to 0..1: `from` reads 0, `to` reads 1,
 * and anything past either end holds there. A scroll offset, a distance in pixels or a volume in
 * decibels becomes a weight this way. `from` above `to` runs it backward, and `from` equal to `to`
 * makes it a step, 1 from `to` up. {@link ScaleOptions.curve | `curve`} bends the climb between the
 * ends. An input `of` makes the result one.
 *
 * @category signal
 */
export function scale<I, H = unknown>(
  of: Signal<I, H>,
  from: number,
  to: number,
  { curve }: ScaleOptions = {},
): Signal<I, H> {
  if (!Number.isFinite(from)) refuse('scale', 'from', 'finite', from);
  if (!Number.isFinite(to)) refuse('scale', 'to', 'finite', to);
  // Halved where the span overflows, as -1e308..1e308 would.
  const half = !Number.isFinite(to - from);
  const span = half ? to / 2 - from / 2 : to - from;
  const unit =
    from === to
      ? (v: number) => (v >= to ? 1 : 0)
      : half
        ? (v: number) => clampWeight((v / 2 - from / 2) / span)
        : (v: number) => clampWeight((v - from) / span);
  const bend = curve === undefined || curve === 'linear' ? undefined : curveOf(curve);
  // The ends pass the curve untouched: a stepped curve would move an end.
  const read = marked<I, H>(
    bend === undefined
      ? (subject, setting) => unit(of(subject, setting))
      : (subject, setting) => {
          const u = unit(of(subject, setting));
          return u > 0 && u < 1 ? clampWeight(bend(u)) : u;
        },
    [of],
  );
  if (alike.has(of)) alike.add(read);
  return asPure(read);
}
