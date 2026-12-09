import { clone as cloneState } from './engine/mix/debug/clone.js';
import { fitsKit, motionChannel, waveWrites } from './engine/voice/cue.js';
import { equal, roundTrip, sharedIn, snapshot } from './testing/deep.js';
import type { Channel, Kit, Patch, Setting } from './types.js';
import { motionOf } from './values/motion/motion.js';
import { Motions } from './values/motion/motions.js';
import { builtOf, intosOf, readKeys } from './values/motion/patch.js';

const PENDING = Symbol();
const FRAME_MS = 1000 / 60;

export {
  checkDriver,
  type DriverMixOptions,
  type DriverRun,
  type DriverScene,
} from './engine/mix/debug/drivercheck.js';

/**
 * A `Setting` for calling a patch's `at` or `step` outside a mix: `keep` holds per owner as a mix's
 * does, and `send` keeps what is sent in `sent`. Any field may be given; the rest read a voice at
 * full weight at the start of its first pass, 1/60 s after the last frame. Omitted `state` and
 * `host` are `undefined` at runtime. Supply each one the tested callback reads.
 *
 * @category patch
 */
export function setting<S = void, H = unknown>(
  fields: Partial<Omit<Setting<S, H>, 'keep' | 'send'>> = {},
): Setting<S, H> & { sent: unknown[] } {
  return keptSetting(fields, new Map());
}

function keptSetting<S, H>(
  fields: Partial<Omit<Setting<S, H>, 'keep' | 'send'>>,
  kept: Map<object, unknown>,
): Setting<S, H> & { sent: unknown[] } {
  const sent: unknown[] = [];
  return {
    timestamp: 0,
    dt: FRAME_MS,
    elapsed: 0,
    pass: 0,
    weight: 1,
    state: undefined as S,
    host: undefined as H,
    ...fields,
    keep<K>(owner: object, init: () => K): K {
      if (kept.has(owner)) {
        const value = kept.get(owner);
        if (value === PENDING)
          throw new Error('blits: setting.keep cannot initialize the same owner recursively');
        return value as K;
      }
      kept.set(owner, PENDING);
      try {
        const value = init();
        kept.set(owner, value);
        return value;
      } catch (err) {
        kept.delete(owner);
        throw err;
      }
    },
    send(event: unknown) {
      sent.push(event);
    },
    sent,
  };
}

/** @category patch */
export interface CheckOptions<I, O, H = unknown> {
  /** The subject to read the patch for. */
  subject: I;
  /** A kit the patch should play in: each channel it writes, of the kind it was written for. */
  kit?: Kit<O>;
  /** What the patch's `reads` find on `setting.host`. */
  host?: H;
  /** The interval `step` is given, as under `stepMs`. Default 1000 / 60. */
  stepMs?: number;
  /** How many steps to run before reading state. Default 30. */
  steps?: number;
}

/**
 * What a patch does that a mix cannot rely on, one sentence per problem; empty when none. It reads
 * `at` across its phase, twice from fresh state, after the steps and with the timestamp running on
 * from the last step's (at phase 0 alone for a patch without a finite pass), and checks that it writes only its `writes`, gives
 * the same delta each time, and leaves the subject alone; that `state` makes a new value per call,
 * that `step` lands the same from the same start, that `clone` gives back an equal state of its
 * own and `pack`/`unpack` an equal one through `structuredClone`, neither changing the state it is
 * given; that every field it `reads` is on `host`; and, given a kit, that `cue` would take it.
 * A custom clone's packed data is also compared where `pack` is given. Private fields go unchecked
 * without `pack`. The default clone is checked for whether it can copy the state. A
 * callback that throws is a problem too. Meant for a library's own tests:
 * `expect(checkPatch(glow, { subject })).toEqual([])`.
 *
 * @category patch
 */
export function checkPatch<I, O, S = void, H = unknown>(
  patch: Patch<I, O, S, H>,
  opts: CheckOptions<I, O, H>,
): string[] {
  const { subject, host } = opts;
  const interval = opts.stepMs ?? FRAME_MS;
  const steps = opts.steps ?? 30;
  if (!(interval >= 0 && interval < Number.POSITIVE_INFINITY))
    throw new RangeError(`blits: checkPatch takes a finite stepMs of 0 or more, not ${interval}`);
  if (!Number.isSafeInteger(steps) || steps < 0)
    throw new RangeError(
      `blits: checkPatch takes a whole number of steps, 0 or more, not ${steps}`,
    );
  const tick = interval || FRAME_MS;
  const problems: string[] = [];
  const note = (problem: string) => {
    if (!problems.includes(problem)) problems.push(problem);
  };
  const attempt = <T>(what: string, f: () => T): T | typeof failed => {
    try {
      return f();
    } catch (e) {
      note(`${what} threw: ${(e as Error)?.message ?? String(e)}`);
      return failed;
    }
  };
  const writes = new Set<PropertyKey>(
    (patch.writes as readonly PropertyKey[]).map((w) => (typeof w === 'symbol' ? w : String(w))),
  );

  let kit: Kit<O> | undefined;
  try {
    waveWrites(patch);
    if (opts.kit !== undefined) {
      fitsKit(patch, opts.kit);
      kit = opts.kit;
      motionChannel(kit, patch, false);
    }
  } catch (e) {
    note((e as Error).message);
  }
  for (const field of patch.reads ?? [])
    if (typeof host !== 'object' || host === null || !(field in host))
      note(`reads host.${field}, which the host given lacks`);

  const before = snapshot(subject);
  let subjectChanged = false;
  const observed = <T>(f: () => T): T => {
    try {
      return f();
    } finally {
      subjectChanged ||= !equal(subject, before, true);
    }
  };
  const fresh = (): S =>
    patch.state ? observed(() => patch.state?.(subject) as S) : (undefined as S);
  if (patch.state)
    attempt('state()', () => {
      const a = fresh();
      const b = fresh();
      const at = sharedIn(b, a, 'state');
      if (at === 'state') note('state() hands every subject the same object, so they share state');
      else if (at !== undefined)
        note(`state() hands every subject the same ${at}, so they share state`);
    });

  /** Fresh state after `steps` steps, and the setting that keeps for it, as a mix keeps per voice. */
  const run = (compareStart = false) => {
    const state = attempt('state()', fresh);
    if (state === failed) return failed;
    const start = compareStart ? snapshot(state) : undefined;
    const kept = new Map<object, unknown>();
    const base = keptSetting<S, H>({ state, host, dt: tick }, kept);
    const step = patch.step;
    if (step !== undefined) {
      const done = attempt('step()', () => {
        for (let n = 1; n <= steps; n++) {
          const timestamp = n * tick;
          observed(() =>
            step.call(patch, state, tick, subject, { ...base, timestamp, elapsed: timestamp }),
          );
        }
      });
      if (done === failed) return failed;
    }
    return { state, start, base, kept };
  };

  const phases =
    patch.duration > 0 && Number.isFinite(patch.duration) ? [0, 0.25, 0.5, 0.75, 1] : [0];
  const motion = motionOf<I>(patch);
  const keyed =
    kit !== undefined && patch.form === 'keys' && patch.keys
      ? attempt('keys()', () => builtOf(patch))
      : undefined;
  const checkedKit = kit;
  const channels =
    checkedKit === undefined ? [] : patch.writes.map((key) => checkedKit[key] as Channel<unknown>);
  const lerps = channels.map((channel) => channel.lerp);
  const intos = keyed === undefined || keyed === failed ? undefined : intosOf(keyed, channels);

  const read = () => {
    const r = run();
    if (r === failed || keyed === failed) return failed;
    const scratch = motion === undefined ? undefined : new Motions(motion.shape);
    const arrays: Parameters<typeof readKeys>[7] = [];
    return phases.map((phase) => {
      const elapsed = phase === 0 ? 0 : phase * patch.duration;
      const timestamp = steps * tick + elapsed;
      return attempt('at()', () =>
        observed(() => {
          if (scratch !== undefined) {
            scratch.slot(subject);
            return { [patch.writes[0] as keyof O]: scratch.read(subject, elapsed)?.value };
          }
          if (keyed !== undefined)
            return snapshot(readKeys(keyed, phase, {}, undefined, lerps, undefined, intos, arrays));
          return snapshot(patch.at(phase, subject, { ...r.base, timestamp, elapsed }));
        }),
      );
    });
  };
  const first = read();
  const second = read();
  const stray = new Set<PropertyKey>();
  for (const deltas of [first, second] as (typeof first)[])
    if (deltas !== failed)
      for (const delta of deltas)
        if (delta === failed) continue;
        else if (typeof delta !== 'object' || delta === null)
          note(`at() gives ${String(delta)}, not an object of channels`);
        else
          for (const key of Reflect.ownKeys(delta as object)) if (!writes.has(key)) stray.add(key);
  for (const key of stray) note(`at() writes ${String(key)}, which is not in writes`);
  if (first !== failed && second !== failed && !equal(first, second))
    note('at() gives a different delta for the same phase, subject and state');

  if (patch.step || patch.state) {
    const step = patch.step !== undefined && steps > 0;
    const a = run(step);
    // Copy the first landing before the second run can change anything they share.
    const landed = a === failed || !step ? failed : snapshot([a.state, ...a.kept.values()]);
    const owners = a === failed ? [] : [...a.kept.keys()];
    const b = step ? run(true) : a;
    if (a !== failed && landed !== failed && b !== failed && equal(a.start, b.start)) {
      if (
        owners.length !== b.kept.size ||
        owners.some((owner) => !b.kept.has(owner)) ||
        !equal(landed, [b.state, ...owners.map((owner) => b.kept.get(owner))])
      )
        note('step() lands somewhere else from the same start and steps');
    }
    if (a !== failed) {
      if (patch.clone)
        checkClone(patch.clone.bind(patch), patch.pack?.bind(patch), a.state, note, attempt);
      else {
        const was = snapshot(a.state);
        const copied = attempt('default clone()', () => cloneState(a.state));
        if (copied !== failed) {
          if (!equal(copied, was))
            note('default clone() gives an unequal state; provide patch.clone to preserve it');
          else {
            const shared = sharedIn(copied, a.state, 'state');
            if (shared !== undefined)
              note(
                `default clone() shares ${shared}; provide patch.clone to copy it independently`,
              );
          }
        }
      }
    }
    if (b !== failed && patch.pack && patch.unpack)
      checkPack(patch.pack.bind(patch), patch.unpack.bind(patch), b.state, note, attempt);
  }
  if ((patch.pack === undefined) !== (patch.unpack === undefined))
    note('pack and unpack come as a pair');
  if (subjectChanged || !equal(subject, before, true))
    note('at(), step() or state() changed the subject');
  return problems;
}

const failed: unique symbol = Symbol('failed');
type Attempt = <T>(what: string, f: () => T) => T | typeof failed;

function checkClone<S>(
  clone: (state: S) => S,
  pack: ((state: S) => unknown) | undefined,
  state: S,
  note: (problem: string) => void,
  attempt: Attempt,
): void {
  const was = snapshot(state);
  const c = attempt('clone()', () => clone(state));
  if (c === failed) return;
  if (!equal(state, was)) note('clone() changed the state it was given');
  if (!equal(c, was)) note('clone() gives a state unequal to the one it was given');
  else if (typeof state === 'object' && state !== null && c === state)
    note('clone() hands back the state itself, not a copy');
  else {
    const at = sharedIn(c, state, 'state');
    if (at !== undefined)
      note(`clone() shares ${at} with the state it was given, so changing the copy changes it`);
    else if (pack) {
      const packed = attempt('pack()', () => snapshot(pack(state)));
      if (packed !== failed) {
        const copied = attempt('pack(clone())', () => pack(c));
        if (copied !== failed && !equal(packed, copied))
          note('clone() gives a state with different packed data');
      }
    }
  }
}

function checkPack<S>(
  pack: (state: S) => unknown,
  unpack: (data: unknown) => S,
  state: S,
  note: (problem: string) => void,
  attempt: Attempt,
): void {
  const was = snapshot(state);
  const data = attempt('pack()', () => pack(state));
  if (data === failed) return;
  if (!equal(state, was)) note('pack() changed the state it was given');
  let kept: unknown;
  let again: unknown;
  try {
    kept = roundTrip(data);
    again = roundTrip(data);
  } catch (e) {
    note(`pack() gives data structuredClone refuses: ${(e as Error)?.message ?? String(e)}`);
    return;
  }
  const back = attempt('unpack()', () => unpack(kept));
  if (back === failed) return;
  const restored = snapshot(back);
  const other = attempt('unpack()', () => unpack(again));
  if (!equal(restored, was) || (other !== failed && !equal(other, was)))
    note('unpack(pack(state)) through structuredClone gives another state');
  const shared =
    sharedIn(back, state, 'state') ??
    (other === failed
      ? undefined
      : (sharedIn(other, back, 'state') ?? sharedIn(other, state, 'state')));
  if (shared !== undefined) note(`unpack() shares mutable ${shared} between records`);
}
