import type {
  Bend,
  BookedHit,
  Kit,
  Marked,
  Mix,
  NumberChannel,
  Run,
  Taken,
  Trace,
} from '@msb235/blits';
import {
  dbToGain,
  gainToDb,
  immediate,
  Noise,
  Oscillator,
  PolySynth,
  Synth,
  type ToneAudioNode,
} from 'tone';
import { Attempts } from './attempts.js';
import { forwardEnd, join, pieces } from './clock-window.js';
import { begin, forget, gainSpace, hold as holdAt, ramp, set } from './held.js';
import { lines } from './lines.js';
import { createSound, type Host, type Sound, type WireOptions, wire } from './sound.js';

/**
 * How far off a straight line, in audio ms, the mix clock may bend across a write and still be
 * written as lines: a hundredth of a ms, under half a sample at 48 kHz.
 */
const STEADY_MS = 0.01;

/** What the driver schedules on: a Tone `Param` or `Signal`, or a native `AudioParam`. */
export interface Target {
  cancelAndHoldAtTime(time: number): unknown;
  linearRampToValueAtTime(value: number, time: number): unknown;
  setValueAtTime(value: number, time: number): unknown;
}

/** A target per channel the subject drives; only channels holding one number take one. */
export type Targets<O> = {
  [K in keyof O as NonNullable<O[K]> extends number ? K : never]?: Target;
};

export interface DriveOptions<E = unknown, I = unknown, O = unknown> {
  /** The mix's kit, which `wire` reads to know which of a node's parameters to drive and how. */
  kit?: Kit<O>;
  /**
   * How far ahead curves are written and items booked, ms. It has to outlast the longest gap
   * between two writes. Default 150.
   */
  ahead?: number;
  /**
   * The spacing of a curve's points on the audio clock, ms, where the mix's shape is not known
   * exactly, and the widest gap a known curve is checked at. Default 5.
   */
  grid?: number;
  /** As `BookOptions.late`: how late an item first seen may be and still play, ms. Default 50. */
  late?: number;
  /** The audio clock, in seconds. Default Tone's `immediate`. */
  clock?: () => number;
  /**
   * Called once for each mark and hit within `ahead`, as `BookOptions.take` is, with `time` in
   * seconds on the audio clock and `lateBy` in ms, as the booker gives it. Return a `cancel` to
   * hear that the item moved or went away; it is then played again at its new time. Without
   * `take` no mark or hit is played.
   */
  take?: (item: Marked | BookedHit<E, I>, time: number, lateBy: number) => Taken | undefined;
  /** Book marks and hits from voices with this tag, and announced marks carrying it. */
  tag?: string;
  /** Book this score's marks and hits. Both filters leave parameter curves unchanged. */
  score?: string;
}

/**
 * No more arguments where a mix whose subjects are `I` can hold `S`; otherwise one, so a factory
 * called on a mix whose subject type excludes what it makes fails to typecheck.
 */
type Holds<S, I> = [S] extends [I] ? [] : [mixSubjectTypeCannotHoldThis: S];

export interface Driver<I, O> {
  /**
   * Wires a Tone node to the mix as a `Sound`, its own subject: each of its parameters named by a
   * channel in the kit is driven, moved from the value it had when wired.
   */
  wire<N extends ToneAudioNode>(
    node: N,
    ...options: [Sound<N, never, never>] extends [I]
      ? [options?: WireOptions<N>]
      : [mixSubjectTypeCannotHoldThis: Sound<N, never, never>]
  ): Sound<N, I, O>;
  /** `wire(new Tone.Synth(options))`. */
  synth(
    options?: ConstructorParameters<typeof Synth>[0],
    ...check: Holds<Sound<Synth, never, never>, I>
  ): Sound<Synth, I, O>;
  /** `wire(new Tone.PolySynth(options))`. */
  polySynth(
    options?: ConstructorParameters<typeof PolySynth>[0],
    ...check: Holds<Sound<PolySynth, never, never>, I>
  ): Sound<PolySynth, I, O>;
  /** `wire(new Tone.Oscillator(options))`. */
  oscillator(
    options?: ConstructorParameters<typeof Oscillator>[0],
    ...check: Holds<Sound<Oscillator, never, never>, I>
  ): Sound<Oscillator, I, O>;
  /** `wire(new Tone.Noise(options))`. */
  noise(
    options?: ConstructorParameters<typeof Noise>[0],
    ...check: Holds<Sound<Noise, never, never>, I>
  ): Sound<Noise, I, O>;
  /** Binds parameters to this subject. A target already attached to any subject is refused. */
  attach(subject: I, targets: Targets<O>): void;
  /** Unbinds the subject; its targets hold the value they had reached. */
  detach(subject: I): void;
  /** Writes every attached subject's curves from the current audio time. Call it after `mix.sync`. */
  write(): void;
  /**
   * Detaches every subject and cancels what `take` has booked ahead. The driver is done: `write`
   * does nothing after it.
   */
  cancel(): void;
}

/** A channel, its target, and how a value moves the target; `null` writes the value as it is. */
export type Driven<O> = [keyof O, Target, ((value: number) => number) | null];

/** An audio target can have one active automation writer. */
const attached = new WeakSet<Target>();

interface Bound<O> {
  targets: Driven<O>[];
  /** Frees a wired node to be wired again once it is detached or this driver cancelled. */
  release?: () => void;
}

function ms(name: string, value: number, least: number): number {
  if (!(value >= least && value < Number.POSITIVE_INFINITY))
    throw new RangeError(`blits-tone: ${name} is a finite number of ms, not ${value}`);
  return value;
}

export function drive<I, O, E = unknown>(
  mix: Mix<I, O>,
  opts: DriveOptions<E, I, O> = {},
): Driver<I, O> {
  const ahead = ms('ahead', opts.ahead ?? 150, 0);
  const grid = ms('grid', opts.grid ?? 5, Number.MIN_VALUE);
  const late = ms('late', opts.late ?? 50, 0);
  const seconds = opts.clock ?? immediate;
  const bound = new Map<I, Bound<O>>();
  let done = false;

  const take = opts.take;
  const booker = mix.book<E>({
    clock: () => seconds() * 1000,
    ahead,
    late,
    tag: opts.tag,
    score: opts.score,
    take: (item, when, lateBy) => take?.(item, when / 1000, lateBy),
  });

  /** Holds each of the subject's targets at `time`, s, and returns the latest time one held at. */
  const hold = (b: Bound<O>, time: number): number => {
    let latest = time;
    for (const [, target] of b.targets) latest = Math.max(latest, holdAt(target, time));
    return latest;
  };

  const bindTargets = (subject: I, targets: Driven<O>[], release?: () => void): void => {
    if (done) throw new Error('blits-tone: that driver is cancelled');
    if (bound.has(subject)) throw new Error('blits-tone: that subject is attached already');
    const unique = new Set<Target>();
    for (const [, target] of targets) {
      if (attached.has(target) || unique.has(target))
        throw new Error('blits-tone: that audio target is attached already');
      unique.add(target);
    }
    for (const target of unique) {
      attached.add(target);
      // Its host, or another driver, may have scheduled on it since this module last did.
      forget(target);
    }
    bound.set(subject, { targets, release });
  };

  const release = (
    b: Bound<O>,
    time: number | undefined,
    attempts: Attempts,
    reset?: ReadonlySet<Target>,
  ): void => {
    for (const [, target] of b.targets) {
      if (time !== undefined && !reset?.has(target)) attempts.run(() => holdAt(target, time));
      attached.delete(target);
    }
    attempts.run(() => b.release?.());
  };

  const detach = (subject: I, reset?: ReadonlySet<Target>): void => {
    const b = bound.get(subject);
    if (b === undefined) return;
    bound.delete(subject);
    const attempts = new Attempts();
    let time: number | undefined;
    attempts.run(() => {
      time = seconds();
    });
    release(b, time, attempts, reset);
    attempts.rethrow();
  };

  const host: Host<I, O> = {
    mix,
    kit: opts.kit,
    seconds,
    hold: holdAt,
    check() {
      if (done) throw new Error('blits-tone: that driver is cancelled');
      if (opts.kit === undefined)
        throw new Error('blits-tone: wire needs a kit, passed to drive as `kit`');
    },
    hook: bindTargets,
    unhook: detach,
    available: (target) => !attached.has(target),
  };

  return {
    wire: (node, ...[options]) => wire(host, node, options as WireOptions<typeof node> | undefined),
    synth: (options, ..._check: unknown[]) => createSound(host, () => new Synth(options)),
    polySynth: (options, ..._check: unknown[]) => createSound(host, () => new PolySynth(options)),
    oscillator: (options, ..._check: unknown[]) => createSound(host, () => new Oscillator(options)),
    noise: (options, ..._check: unknown[]) => createSound(host, () => new Noise(options)),

    attach(subject, targets) {
      bindTargets(
        subject,
        (Object.entries(targets) as [keyof O, Target | undefined][]).flatMap(([k, t]) =>
          t === undefined ? [] : [[k, t, null]],
        ),
      );
    },

    detach,

    write() {
      const now = mix.now;
      if (done || Number.isNaN(now) || bound.size === 0) return;
      const stamp = mix.timestamp;
      const est = booker.at(stamp);
      // A driver attached after the latest sync has no host-to-audio mapping yet.
      if (!Number.isFinite(est)) return;
      const read = seconds() * 1000;
      if (!Number.isFinite(read)) return;

      let from = Math.max(est, read);
      let held = from / 1000;
      for (const b of bound.values()) held = Math.max(held, hold(b, from / 1000));
      from = held * 1000;
      const time = (audio: number): number => mix.time(stamp + audio - est);
      const to = forwardEnd(time, from, Math.max(from, est + ahead));
      const reached = time(from);
      const rounding = 16 * Number.EPSILON * Math.max(1, Math.abs(stamp), from, Math.abs(now));
      // Running back, a write after the sync is behind the mix, and is the one pose there. Forward,
      // rounding alone can put it behind, where a trace knows no shapes.
      const back = reached < now - rounding;
      const start = back ? reached : Math.max(now, reached);
      const end = back ? start : Math.max(start, time(to));
      const moves = end > start;
      const raw = (t: number): number => est + mix.when(t) - stamp;
      const audio = (t: number): number => (moves ? Math.min(to, Math.max(from, raw(t))) : from);
      // Under a ramp of the rate a line in mix time is a curve on the audio clock.
      const steady =
        !moves || Math.abs(raw((start + end) / 2) - (raw(start) + raw(end)) / 2) < STEADY_MS;
      const length = end - start;
      // A trace gives a gridded mix's own steps only when asked for no spacing.
      const gridded = mix.grid > 0;
      const spacing = steady ? (length * grid) / (to - from) : length;
      const whole = moves
        ? mix.trace(start, end, gridded ? { bends: true } : { grid: spacing, bends: true })
        : mix.trace(start, start);
      let parts: Trace<I, O>[] | undefined;
      const runOf = (subject: I, channel: NumberChannel<O>): Run => {
        const run = whole.of(subject, channel);
        if (run.exact || (steady && !gridded)) return run;
        // One spacing in mix time cannot suit a clock whose rate varies, so each piece has its own.
        // A mix gridded for part of the window comes here too, read at the trace's own spacing.
        parts ??= pieces(time, from, to, start, end, grid).map((p) =>
          mix.trace(p.from, p.to, { grid: p.grid, bends: true }),
        );
        return join(parts.map((part) => part.of(subject, channel)));
      };
      for (const [subject, b] of bound)
        for (const [channel, target, move] of b.targets) {
          const run = runOf(subject, channel as NumberChannel<O>);
          const decibels = gainSpace(target);
          const parameter = move ?? ((value: number) => value);
          const bends = run.bends ?? [];
          let next = 0;
          for (let i = 0; i < run.at.length; i++) {
            const t = run.at[i] as number;
            // A value confined to the exact jump time has no duration on the audio clock.
            if (run.at[i - 1] === t && run.at[i + 1] === t) continue;
            const value = run.value[i] as number;
            if (!Number.isFinite(value)) continue;
            const at = audio(t);
            const t0 = run.at[i - 1] as number;
            const v0 = run.value[i - 1] as number;
            // A jump or the end of a gap applies at this point without moving the earlier audio.
            if (i === 0) {
              begin(target, parameter(value), at / 1000);
              continue;
            }
            if (t === t0 || !Number.isFinite(v0)) {
              set(target, parameter(value), at / 1000);
              continue;
            }
            while (next < bends.length && (bends[next] as Bend).index < i - 1) next++;
            const bend = bends[next]?.index === i - 1 ? bends[next] : undefined;
            if (bend !== undefined || ((!steady || decibels) && v0 !== value)) {
              const a0 = audio(t0);
              const along = (a: number): number => {
                const m = steady ? t0 + ((t - t0) * (a - a0)) / (at - a0) : time(a);
                const u = Math.min(1, Math.max(0, (m - t0) / (t - t0)));
                return v0 + (value - v0) * u + (bend === undefined ? 0 : bend.off(u));
              };
              if (decibels) {
                const gain = (a: number): number => dbToGain(parameter(along(a)));
                const first = gain(a0);
                const last = gain(at);
                lines(gain, a0, first, at, last, grid, (v, a) =>
                  ramp(target, gainToDb(v), a / 1000),
                );
              } else {
                lines(along, a0, v0, at, value, grid, (v, a) =>
                  ramp(target, parameter(v), a / 1000),
                );
              }
            }
            ramp(target, parameter(value), at / 1000);
          }
        }
    },

    cancel() {
      if (done) return;
      // Refused inside a read, before anything here changes, so a later call can try again.
      booker.cancel();
      // A `take`'s own `cancel` can have called this again.
      if (done) return;
      done = true;
      const bindings = [...bound.values()];
      bound.clear();
      const attempts = new Attempts();
      let time: number | undefined;
      attempts.run(() => {
        time = seconds();
      });
      for (const b of bindings) release(b, time, attempts);
      attempts.rethrow();
    },
  };
}
