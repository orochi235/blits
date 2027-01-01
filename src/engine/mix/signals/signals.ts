import { refuse } from '../../../refuse.js';
import type { Easing, Setting, Signal } from '../../../types.js';
import { curve as curveOf } from '../../../values/motion/easing/easing.js';
import { clampWeight } from '../../time/clock.js';
import { SelectorSetting } from '../../voice/sample-setting.js';
import { reading } from './reading.js';
import { changedSince, report } from './sleepers.js';
import { alike, tap } from './taps.js';

/** Input signals whose every change bumps `reading.inputs`: `input`'s, and those built only on them. */
const told = new WeakSet<object>();

/** Whether a change to an input signal reaches `reading.inputs`, so a lane fill can see it. */
export const heard = (signal: object): boolean => told.has(signal);

/** Whether this signal or an input it declares has reported since the last read. */
export function inputChangedSince(signal: object, since: number): boolean {
  return walk(signal, checkChanged, since, undefined, undefined);
}

function checkChanged(signal: object, stamp: number): Visit {
  return changedSince(signal, stamp) ? 'stop' : 'descend';
}

/** Signals that change only when they report it: `level`'s, and `input`'s once one has reported. */
const reports = new WeakSet<object>();

/** Host inputs eligible to report, even before their first touch. */
const sources = new WeakSet<object>();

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
  /** Which wake that was, so a follower counts it once: below 0 for one only a projection played. */
  wake: number;
}

/** Each follower's notes, by the mix reading it: two mixes on their own clocks keep their own. */
const followers = new WeakMap<object, WeakMap<object, Followed>>();

/** The mix a projection's copy stands in for, whose notes the copy's reads count from. */
const stands = new WeakMap<object, object>();

/** The wakes each projection stage has played, by follower, which later stages copy. */
const projectedWakes = new WeakMap<object, Map<object, Followed>>();
let projectionWake = 0;

/** Has the reads of projection copy `copy` count from the notes of `mix`. */
export const standsFor = (copy: object, mix: object): void => {
  stands.set(copy, stands.get(mix) ?? mix);
  const wakes = projectedWakes.get(mix);
  if (wakes !== undefined) projectedWakes.set(copy, new Map(wakes));
};

function notesIn(signal: object, mix: object): Followed | undefined {
  const byMix = followers.get(signal);
  if (byMix === undefined) return undefined;
  let f = byMix.get(mix);
  if (f === undefined) {
    f = { readAt: Number.NaN, movedAt: Number.NaN, wokeAt: Number.NEGATIVE_INFINITY, wake: 0 };
    byMix.set(mix, f);
  }
  return f;
}

/** Follower `signal`'s notes in the mix reading it now; undefined outside a mix's probe or pull. */
export function notesOf(signal: object): Followed | undefined {
  const mix = reading.mix;
  if (mix === null) return undefined;
  const original = stands.get(mix);
  return original === undefined
    ? notesIn(signal, mix)
    : (projectedWakes.get(mix)?.get(signal) ?? notesIn(signal, original));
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
  return !walk(signal, checkSteady, frame, mix, since);
}

function checkSteady(signal: object, frame: number, mix: object, since: number): Visit {
  if (reports.has(signal)) return changedSince(signal, since) ? 'stop' : 'skip';
  const byMix = followers.get(signal);
  if (byMix === undefined)
    return pure.has(signal) || reportedDerived.has(signal) ? 'descend' : 'stop';
  const f = byMix.get(mix);
  return f !== undefined && f.readAt === frame && f.movedAt !== frame ? 'descend' : 'stop';
}

/** Whether a follower lies anywhere under `signal`, itself included. */
export function followed(signal: object): boolean {
  return walk(signal, findFollower, undefined, undefined, undefined);
}

function findFollower(signal: object): Visit {
  return followers.has(signal) ? 'stop' : 'descend';
}

/** Whether `signal` is a follower itself. */
export const follows = (signal: object): boolean => followers.has(signal);

const quiets = new WeakMap<object, boolean>();
const customEasing = new WeakSet<object>();

/** Inputs beneath a built-in combinator that can run a custom easing. */
export const easingParts = (signal: object): readonly object[] | undefined =>
  customEasing.has(signal) ? parts.get(signal) : undefined;

/**
 * Whether asking `signal` runs none of the host's code: a `level`, or blits' own combinators over them. A
 * host's own input may read or move a mix as it is asked.
 */
export function quiet(signal: object): boolean {
  let is = quiets.get(signal);
  if (is === undefined) {
    is =
      !customEasing.has(signal) &&
      (alike.has(signal) ||
        ((pure.has(signal) || followers.has(signal)) && (parts.get(signal) ?? []).every(quiet)));
    quiets.set(signal, is);
  }
  return is;
}

/** Has every follower under `signal` count its next step in `mix` from mix time `now`, when it woke. */
export function wokenAt(signal: object, now: number, mix: object): void {
  walk(signal, noteWake, now, mix, undefined);
}

function noteWake(signal: object, now: number, mix: object): Visit {
  const f = notesIn(signal, mix);
  if (f !== undefined) {
    if (stands.has(mix)) {
      let wakes = projectedWakes.get(mix);
      if (wakes === undefined) {
        wakes = new Map();
        projectedWakes.set(mix, wakes);
      }
      wakes.set(signal, {
        readAt: Number.NaN,
        movedAt: Number.NaN,
        wokeAt: now,
        wake: -++projectionWake,
      });
    } else {
      f.wokeAt = now;
      f.wake++;
    }
  }
  return 'descend';
}

/** Adds the reporting inputs under `signal`, stopping at each one's reporting boundary. */
export function collectReporters(signal: object, inputs: Set<object>): void {
  walk(signal, addReporter, inputs, undefined, undefined);
}

function addReporter(signal: object, inputs: Set<object>, register?: boolean): Visit {
  if (register) {
    if (sources.has(signal)) reports.add(signal);
    if (derived.has(signal)) reportedDerived.add(signal);
  }
  if (!reports.has(signal)) return 'descend';
  inputs.add(signal);
  return 'skip';
}

/** Whether a reporting input under `signal` changed since `stamp`. */
export function reporterChangedSince(signal: object, stamp: number): boolean {
  return walk(signal, checkReporter, stamp, undefined, undefined);
}

function checkReporter(signal: object, stamp: number): Visit {
  if (!reports.has(signal)) return 'descend';
  return changedSince(signal, stamp) ? 'stop' : 'skip';
}

type Visit = 'descend' | 'skip' | 'stop';

/** Walks a signal graph once, allocating a visited set only when it branches. */
function walk<A, B, C>(
  signal: object,
  visit: (signal: object, a: A, b: B, c: C) => Visit,
  a: A,
  b: B,
  c: C,
  seen?: Set<object>,
): boolean {
  if (seen?.has(signal)) return false;
  seen?.add(signal);
  const next = visit(signal, a, b, c);
  if (next !== 'descend') return next === 'stop';
  const children = parts.get(signal);
  if (children === undefined || children.length === 0) return false;
  if (children.length === 1) return walk(children[0] as object, visit, a, b, c, seen);
  seen ??= new Set();
  for (const child of children) if (walk(child, visit, a, b, c, seen)) return true;
  return false;
}

const asPure = <S extends object>(signal: S): S => {
  pure.add(signal);
  if (parts.get(signal)?.some((part) => customEasing.has(part))) customEasing.add(signal);
  return signal;
};

/** Whether a signal reads the same for every subject, so one read serves them all. */
export const subjectFree = (signal: object): boolean => alike.has(signal);

const inputOf = (signals: readonly { readonly input?: boolean }[]): boolean =>
  signals.some((s) => s.input);

/** The signals a combinator reads, for whatever has to see through it to theirs. */
const parts = new WeakMap<object, readonly object[]>();
const derived = new WeakSet<object>();
const reportedDerived = new WeakSet<object>();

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

const inputReads = new WeakMap<object, object>();

/** The original reader of a transparent input forward. */
export const inputRead = (signal: object): object | undefined => inputReads.get(signal);

interface PeakRead {
  subject: unknown;
  setting: object;
  mix: typeof reading.mix;
  depth: number | undefined;
  live: boolean;
  inputs: number;
  values: Map<object, number>;
  adapted?: SelectorSetting;
  adaptedValues?: Map<object, number>;
}

let peakRead: PeakRead | undefined;

/** A repeated node needs a read-local cache. Check the graph only when building the peak. */
function sharesNode(signals: readonly object[]): boolean {
  const seen = new Set<object>();
  function repeated(signal: object): boolean {
    if (seen.has(signal)) return true;
    seen.add(signal);
    return parts.get(signal)?.some(repeated) === true;
  }
  return signals.some(repeated);
}

function samePeakRead(read: PeakRead, subject: unknown): boolean {
  return (
    Object.is(read.subject, subject) &&
    read.mix === reading.mix &&
    read.depth === reading.mix?.readDepth &&
    read.live === reading.live
  );
}

function peakValue<I, H>(
  read: PeakRead,
  key: object,
  evaluate: (subject: I, setting: Setting<unknown, H>, memo: PeakRead) => number,
  subject: I,
  setting: Setting<unknown, H>,
): number {
  const stamp = reading.inputs;
  if (read.inputs !== stamp) {
    read.values.clear();
    read.adaptedValues?.clear();
    read.inputs = stamp;
  }
  let values = read.values;
  if (setting !== read.setting) {
    read.adaptedValues ??= new Map();
    values = read.adaptedValues;
  }
  const cached = values.get(key);
  if (cached !== undefined) return cached;
  const value = evaluate(subject, setting, read);
  if (stamp === reading.inputs) values.set(key, value);
  return value;
}

/**
 * The largest of several signals, for each subject.
 *
 * @category signal
 */
export function peak<I, H = unknown>(...signals: readonly Signal<I, H>[]): Signal<I, H> {
  const shared = sharesNode(signals);
  function largest(subject: I, setting: Setting<unknown, H>, memo?: PeakRead): number {
    let out: number | undefined;
    for (const signal of signals) {
      const value =
        memo === undefined
          ? signal(subject, setting)
          : peakValue(memo, signal, signal, subject, setting);
      if (out === undefined ? value >= Number.NEGATIVE_INFINITY : value > out) out = value;
    }
    return out || 0;
  }
  function read(subject: I, setting: Setting<unknown, H>): number {
    const outer = peakRead;
    if (
      outer !== undefined &&
      (outer.setting === setting || outer.adapted === setting) &&
      samePeakRead(outer, subject)
    )
      return peakValue(outer, read, largest, subject, setting);
    if (!shared) return largest(subject, setting);
    const memo: PeakRead = {
      subject,
      setting,
      mix: reading.mix,
      depth: reading.mix?.readDepth,
      live: reading.live,
      inputs: reading.inputs,
      values: new Map(),
    };
    peakRead = memo;
    try {
      return largest(subject, setting, memo);
    } finally {
      peakRead = outer;
    }
  }
  return asPure(marked<I, H>(read, signals));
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
  const read = alike.has(by)
    ? by
    : (subject: I, setting: Setting<unknown, H>) => readSelector(by, subject, setting);
  return asPure(
    marked<I, H>((subject, setting) => shareOf(read(subject, setting), i, n - 1), [by]),
  );
}

interface Adapters {
  settings: SelectorSetting[];
  depth: number;
}

/** Reuse the blend-shaped setting across shares of one caller, including within a peak read. */
const selectors = new WeakMap<object, Adapters>();

function readSelector<I, H>(by: Signal<I, H>, subject: I, from: Setting<unknown, H>): number {
  if (from instanceof SelectorSetting) return by(subject, from as Setting<unknown, H>);
  let adapters = selectors.get(from);
  if (adapters === undefined) {
    adapters = { settings: [], depth: 0 };
    selectors.set(from, adapters);
  }
  const depth = adapters.depth;
  let setting = adapters.settings[depth];
  if (setting === undefined) {
    setting = new SelectorSetting(from.timestamp, from.dt, from);
    adapters.settings[depth] = setting;
  } else setting.refresh(from);
  const memo = peakRead;
  if (memo !== undefined && memo.setting === from && samePeakRead(memo, subject)) {
    if (memo.adapted !== setting) {
      memo.adapted = setting;
      memo.adaptedValues?.clear();
    }
  }
  adapters.depth++;
  try {
    return by(subject, setting as Setting<unknown, H>);
  } finally {
    adapters.depth--;
  }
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
 * Wraps `read` in a signal driven from outside the clock. A host's own signal has to be one for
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
  const forward = (subject: I, setting: Setting<unknown, H>) => read(subject, setting);
  if (of !== undefined) {
    const signal = marked(forward, of.slice());
    inputReads.set(signal, read);
    derived.add(signal);
    return Object.assign(signal, {
      touch() {
        const inputs = new Set<object>();
        walk(signal, addReporter, inputs, true, undefined);
        report(inputs);
      },
    });
  }
  const signal = tap(forward);
  inputReads.set(signal, read);
  told.add(signal);
  sources.add(signal);
  return Object.assign(signal, {
    input: true as const,
    touch() {
      reports.add(signal);
      report([signal]);
    },
  });
}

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
  if (typeof curve === 'function') customEasing.add(read);
  return asPure(read);
}
