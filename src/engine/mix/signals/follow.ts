import { refuse } from '../../../refuse.js';
import type { Band, Setting, Signal } from '../../../types.js';
import { reading } from './reading.js';
import { type Followed, following, notesOf } from './signals.js';

interface Slewed {
  value: number;
  /** The timestamp this value was taken at; NaN until first sight. */
  seen: number;
  starting?: boolean;
  wake?: number | undefined;
  moving?: boolean;
}

/**
 * Where a follower starts for a subject: on its input, or at `from`, seen now so the next frame
 * moves. Under reduced motion it starts on its input, since every later frame would snap there.
 */
const firstSight = (
  target: number,
  from: number | undefined,
  setting: Setting<unknown, unknown>,
): Slewed =>
  from === undefined || !Number.isFinite(setting.dt)
    ? { value: target, seen: Number.NaN }
    : { value: from, seen: setting.timestamp, starting: true };

/** The explicit start stays in effect for all finite reads at its timestamp. */
function atStart(held: Slewed, setting: Setting<unknown, unknown>): boolean {
  return held.starting === true && held.seen === setting.timestamp && Number.isFinite(setting.dt);
}

/** Notes a read that left a follower at `value`, heading for `target`. */
function note(f: Followed | undefined, value: number, target: number): void {
  if (f === undefined || !reading.live || reading.mix === null) return;
  const frame = reading.mix.frame;
  f.readAt = frame;
  if (!Object.is(value, target)) f.movedAt = frame;
}

/** Records a change in an easing weight on the record that owns the follower. */
function noteFollower(
  f: Followed | undefined,
  held: Slewed,
  target: number,
  setting: Setting<unknown, unknown>,
): void {
  note(f, held.value, target);
  const voice = reading.weight;
  if (voice === null || !reading.live || setting.keep !== voice.setting.keep) return;
  const moving = !Object.is(held.value, target);
  if (moving === (held.moving === true)) return;
  held.moving = moving;
  const change = moving ? 1 : -1;
  if (voice.blend !== null) {
    voice.blend.of.readMoving += change;
    return;
  }
  const rec = voice.keepOn;
  if (rec === null) return;
  if (voice.followersRebuilt !== voice.rebuilds) {
    voice.followersRebuilt = voice.rebuilds;
    voice.followersMoving = 0;
  }
  rec.followersMoving = (rec.followersMoving ?? 0) + change;
  voice.followersMoving += change;
}

/** Ms since a follower last moved on, less any its mix slept through. */
function gapOf(f: Followed | undefined, held: Slewed, setting: Setting<unknown, unknown>): number {
  const seen =
    f !== undefined && f.wake !== (held.wake ?? 0) ? Math.max(held.seen, f.wokeAt) : held.seen;
  return Math.max(0, Math.min(setting.timestamp - seen, setting.dt));
}

/** A projected stop before the pending wake must leave that wake for the next stop. */
function sawWake(f: Followed | undefined, held: Slewed, timestamp: number): void {
  if (f === undefined || f.wake >= 0 || timestamp >= f.wokeAt) held.wake = f?.wake;
}

/** Refuses a follower's times below 0 or NaN, and a start that is not a finite number. */
function checkFollow(who: string, riseMs: number, fallMs: number, from: number | undefined): void {
  if (!(riseMs >= 0)) refuse(who, 'riseMs', '0 or more', riseMs);
  if (!(fallMs >= 0)) refuse(who, 'fallMs', '0 or more', fallMs);
  if (from !== undefined && !Number.isFinite(from)) refuse(who, 'from', 'finite', from);
}

/**
 * Whether a follower takes its input at once, at any read, even a second one in a frame: where it
 * follows this way at once, `dt` is infinite, as under reduced motion, or it holds a NaN its input
 * read, which no step could leave.
 */
const snaps = (
  held: Slewed,
  target: number,
  riseMs: number,
  fallMs: number,
  setting: Setting<unknown, unknown>,
): boolean =>
  !((target > held.value ? riseMs : fallMs) > 0) ||
  !Number.isFinite(setting.dt) ||
  Number.isNaN(held.value);

/**
 * What `slew` takes.
 *
 * @category signal
 */
export interface SlewOptions {
  /** Ms per unit climbing; 0 follows at once. Default 0. */
  riseMs?: number;
  /** Ms per unit draining; 0 follows at once. Default 0. */
  fallMs?: number;
  /** Where a subject starts, unless `dt` is infinite. Default: on its input. */
  from?: number;
}

/**
 * Where a value slewing toward `target` stands `ms` later, moving no faster than
 * {@link SlewOptions.riseMs | `riseMs`} per unit climbing or {@link SlewOptions.fallMs | `fallMs`}
 * draining, and never past `target`. The step {@link slew | `slew`} takes each read, for a host
 * limiting a value outside a mix. An infinite `ms`, as under reduced motion, lands on the target.
 *
 * @category signal
 */
export function slewStep(
  value: number,
  target: number,
  ms: number,
  { riseMs = 0, fallMs = 0 }: Pick<SlewOptions, 'riseMs' | 'fallMs'> = {},
): number {
  const per = target > value ? riseMs : fallMs;
  if (!(per > 0) || ms === Infinity || Number.isNaN(value)) return target;
  return slewToward(value, target, ms, per);
}

function slewToward(value: number, target: number, ms: number, per: number): number {
  const step = ms / per;
  return target > value ? Math.min(target, value + step) : Math.max(target, value - step);
}

/**
 * A signal that follows another at a limited speed, in straight lines. No faster than {@link SlewOptions.riseMs | `riseMs`}
 * per unit climbing or {@link SlewOptions.fallMs | `fallMs`} draining. The mix keeps its state per voice and subject, so two
 * voices handed the same slew each follow on their own. A subject starts on its input, or at {@link SlewOptions.from | `from`}
 * unless {@link Setting.dt | `dt`} is infinite.
 *
 * @category signal
 */
export function slew<I, H = unknown>(
  of: Signal<I, H>,
  { riseMs = 0, fallMs = 0, from }: SlewOptions = {},
): Signal<I, H> {
  checkFollow('slew', riseMs, fallMs, from);
  const read = (subject: I, setting: Setting<unknown, H>): number => {
    const f = notesOf(read);
    const target = of(subject, setting);
    const held = setting.keep<Slewed>(read, () => firstSight(target, from, setting));
    const at = snaps(held, target, riseMs, fallMs, setting);
    if (atStart(held, setting) || (!at && setting.timestamp === held.seen)) {
      // A subject seen first at `from` this frame counts as moving if `from` is off its input.
      sawWake(f, held, setting.timestamp);
      noteFollower(f, held, target, setting);
      return held.value;
    }
    // No longer than `dt`, which `maxDt` caps, as every step is.
    const next =
      at || Number.isNaN(held.seen)
        ? target
        : slewToward(
            held.value,
            target,
            gapOf(f, held, setting),
            target > held.value ? riseMs : fallMs,
          );
    held.starting = false;
    sawWake(f, held, setting.timestamp);
    held.value = next;
    held.seen = setting.timestamp;
    noteFollower(f, held, target, setting);
    return next;
  };
  return following(read, of);
}

/**
 * What `lag` takes.
 *
 * @category signal
 */
export interface LagOptions {
  /** The time constant climbing, ms; 0 follows at once. Default 0. */
  riseMs?: number;
  /** The time constant draining, ms; 0 follows at once. Default 0. */
  fallMs?: number;
  /** Within this of its input it lands on it; 0 keeps the curve exact. Default 1e-6. */
  floor?: number;
  /** Where a subject starts, unless `dt` is infinite. Default: on its input. */
  from?: number;
}

/**
 * Closes the same fraction of the distance to its input in every equal stretch of time. The
 * exponential counterpart to `slew`: the fraction is `1 − exp(−gap / ms)`, so it reads the same
 * however the frames that sample it are spaced while the input holds still. {@link LagOptions.riseMs | `riseMs`} and {@link LagOptions.fallMs | `fallMs`}
 * are time constants: after one, 63% of the way is covered. 0 follows at once. Within {@link LagOptions.floor | `floor`} of
 * its input it lands on it, so a subject can reach rest; pass 0 to keep the curve exact. The mix
 * keeps its state per voice and subject. A subject starts on its input, or at {@link LagOptions.from | `from`} unless {@link Setting.dt | `dt`} is
 * infinite.
 *
 * @category signal
 */
export function lag<I, H = unknown>(
  of: Signal<I, H>,
  { riseMs = 0, fallMs = 0, floor = 1e-6, from }: LagOptions = {},
): Signal<I, H> {
  checkFollow('lag', riseMs, fallMs, from);
  if (!(floor >= 0)) refuse('lag', 'floor', '0 or more', floor);
  const read = (subject: I, setting: Setting<unknown, H>): number => {
    const f = notesOf(read);
    const target = of(subject, setting);
    const held = setting.keep<Slewed>(read, () => firstSight(target, from, setting));
    const at = snaps(held, target, riseMs, fallMs, setting);
    if (atStart(held, setting)) {
      sawWake(f, held, setting.timestamp);
      noteFollower(f, held, target, setting);
      return held.value;
    }
    let next = target;
    if (!at && !Number.isNaN(held.seen)) {
      const ms = target > held.value ? riseMs : fallMs;
      const gap = gapOf(f, held, setting);
      // From the target, so a tail too small to add back to the start still shows.
      next = gap === 0 ? held.value : target - (target - held.value) * Math.exp(-gap / ms);
      if (Math.abs(target - next) <= floor) next = target;
    }
    held.starting = false;
    sawWake(f, held, setting.timestamp);
    held.value = next;
    held.seen = setting.timestamp;
    noteFollower(f, held, target, setting);
    return next;
  };
  return following(read, of);
}

interface Gated {
  on: boolean;
}

/**
 * A signal that is 1 while its input is high and 0 while it is low, with a gap between the two
 * switching points so an input hovering near one doesn't flicker. It drops to 0 at
 * {@link Band.off | `off`}, rises to 1 at `on`, and between the two holds whatever it was.
 *
 * @category signal
 */
export function gate<I, H = unknown>(of: Signal<I, H>, band: Band | number): Signal<I, H> {
  const on = typeof band === 'number' ? band : band.on;
  const off = typeof band === 'number' ? band : band.off;
  if (Number.isNaN(on)) refuse('gate', 'band.on', 'a number', on);
  if (!(off <= on)) refuse('gate', 'band.off', `a number no more than band.on (${on})`, off);
  const read = (subject: I, setting: Setting<unknown, H>): number => {
    const f = notesOf(read);
    const input = of(subject, setting);
    // Every read updates it, a second one at the same mix time too: a read with the same input
    // changes nothing, and a paused clock repeats its time across frames.
    const held = setting.keep<Gated>(read, () => ({ on: input >= on }));
    held.on = input >= on ? true : input <= off ? false : held.on;
    note(f, 0, 0);
    return held.on ? 1 : 0;
  };
  return following(read, of);
}
