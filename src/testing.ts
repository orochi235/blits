import { clone as cloneState } from './engine/mix/debug/clone.js';
import { fitsKit, motionChannel } from './engine/voice/cue.js';
import { equal, roundTrip, sharedIn, snapshot } from './testing/deep.js';
import type { Kit, Patch, Setting } from './types.js';
import { motionOf } from './values/motion/motion.js';
import { Motions } from './values/motion/motions.js';

const PENDING = Symbol();

export {
  checkDriver,
  type DriverMixOptions,
  type DriverRun,
  type DriverScene,
} from './engine/mix/debug/drivercheck.js';

/**
 * A `Setting` for calling a patch's `at` or `step` outside a mix: `keep` holds per owner as a mix's
 * does, and `send` keeps what is sent in `sent`. Any field may be given; the rest read a voice at
 * full weight at the start of its first pass, 1/60 s after the last frame.
 *
 * @category patch
 */
export function setting<S = void, H = unknown>(
  fields: Partial<Omit<Setting<S, H>, 'keep' | 'send'>> = {},
): Setting<S, H> & { sent: unknown[] } {
  const kept = new Map<object, unknown>();
  const sent: unknown[] = [];
  return {
    timestamp: 0,
    dt: 1000 / 60,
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
  const tick = opts.stepMs ?? 1000 / 60;
  const steps = opts.steps ?? 30;
  if (!(tick >= 0 && tick < Number.POSITIVE_INFINITY))
    throw new RangeError(`blits: checkPatch takes a finite stepMs of 0 or more, not ${tick}`);
  if (!Number.isSafeInteger(steps) || steps < 0)
    throw new RangeError(
      `blits: checkPatch takes a whole number of steps, 0 or more, not ${steps}`,
    );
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

  if (opts.kit !== undefined)
    try {
      fitsKit(patch, opts.kit);
      motionChannel(opts.kit, patch, false);
    } catch (e) {
      note((e as Error).message);
    }
  for (const field of patch.reads ?? [])
    if (typeof host !== 'object' || host === null || !(field in host))
      note(`reads host.${field}, which the host given lacks`);

  const before = snapshot(subject);
  const fresh = (): S => (patch.state ? patch.state(subject) : (undefined as S));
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
  const run = (): { state: S; base: Setting<S, H> } | typeof failed => {
    const state = attempt('state()', fresh);
    if (state === failed) return failed;
    const base = setting<S, H>({ state, host, dt: tick });
    if (patch.step) {
      const done = attempt('step()', () => {
        for (let n = 1; n <= steps; n++)
          patch.step?.(state, tick, subject, { ...base, timestamp: n * tick, elapsed: n * tick });
      });
      if (done === failed) return failed;
    }
    return { state, base };
  };

  const phases =
    patch.duration > 0 && Number.isFinite(patch.duration) ? [0, 0.25, 0.5, 0.75, 1] : [0];
  const motion = motionOf<I>(patch);
  const sample = (phase: number, current: Setting<S, H>) => {
    if (motion === undefined) return patch.at(phase, subject, current);
    const known = motion.read(subject, current.elapsed);
    if (known !== undefined) return { [patch.writes[0] as keyof O]: known.value };
    const scratch = new Motions(motion.shape);
    scratch.slot(subject);
    return { [patch.writes[0] as keyof O]: scratch.read(subject, current.elapsed)?.value };
  };
  const read = () => {
    const r = run();
    if (r === failed) return failed;
    return phases.map((phase) => {
      const elapsed = phase === 0 ? 0 : phase * patch.duration;
      const timestamp = steps * tick + elapsed;
      return attempt('at()', () => snapshot(sample(phase, { ...r.base, timestamp, elapsed })));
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
    const a = run();
    // Copied before the second run, which may reach the first's state through a shared part.
    const landed = a === failed ? failed : snapshot(a.state);
    const b = run();
    if (landed !== failed && b !== failed && !equal(landed, b.state))
      note('step() lands somewhere else from the same start and steps');
    if (a !== failed) {
      if (patch.clone)
        checkClone(patch.clone.bind(patch), patch.pack?.bind(patch), a.state, note, attempt);
      else attempt('default clone()', () => cloneState(a.state));
    }
    if ((patch.pack === undefined) !== (patch.unpack === undefined))
      note('pack and unpack come as a pair');
    else if (b !== failed && patch.pack && patch.unpack)
      checkPack(patch.pack.bind(patch), patch.unpack.bind(patch), b.state, note, attempt);
  }
  if (!equal(subject, before, true)) note('at(), step() or state() changed the subject');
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
  try {
    kept = roundTrip(data);
  } catch (e) {
    note(`pack() gives data structuredClone refuses: ${(e as Error)?.message ?? String(e)}`);
    return;
  }
  const back = attempt('unpack()', () => unpack(kept));
  if (back !== failed && !equal(back, was))
    note('unpack(pack(state)) through structuredClone gives another state');
}
