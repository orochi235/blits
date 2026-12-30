import { ownChannel } from './engine/fold/channels.js';
import { clone as cloneState } from './engine/mix/debug/clone.js';
import { mix } from './engine/mix/mixer.js';
import { fitsKit, hostLacks, motionChannel, waveWrites } from './engine/voice/cue.js';
import { VoiceHandle } from './engine/voice/handle.js';
import { keepIn, SampleSetting } from './engine/voice/sample-setting.js';
import { equal, referencesIn, roundTrip, sharedIn, snapshot } from './testing/deep.js';
import type { Channel, Kit, Patch, Setting } from './types.js';
import { wavePlanOf } from './values/motion/easing/wave.js';
import { historyPatch, motionOf } from './values/motion/motion.js';
import { Motions } from './values/motion/motions.js';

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
 * full weight at the start of its first pass, 1/60 s after the last frame. `state` and `host` are
 * required where their types exclude undefined, since a callback could read either.
 *
 * @category patch
 */
// biome-ignore lint/suspicious/noConfusingVoidType: `void` is how a patch with no state types it
export function setting<S extends void = void>(): Setting<S, unknown> & { sent: unknown[] };
export function setting<S = void, H = unknown>(
  fields: SettingFields<S, H>,
): Setting<S, H> & { sent: unknown[] };
export function setting<S, H>(
  fields: Partial<SettingFields<S, H>> = {},
): Setting<S, H> & { sent: unknown[] } {
  const sent: unknown[] = [];
  const made = new SampleSetting<S, H>(undefined as H, keepIn(), (event) => {
    sent.push(event);
  });
  made.dt = FRAME_MS;
  made.weight = 1;
  return Object.assign(made, fields, { sent });
}

/**
 * What `setting` takes: `state` and `host` wherever their types exclude undefined, and any other field.
 *
 * @category patch
 */
export type SettingFields<S = void, H = unknown> = Partial<
  Omit<Setting<S, H>, 'keep' | 'send' | 'state' | 'host'>
> &
  (undefined extends S ? { readonly state?: S } : { readonly state: S }) &
  (undefined extends H ? { readonly host?: H } : { readonly host: H });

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
 * What a patch does that a mix cannot rely on, one sentence per problem; empty when none. It plays the
 * patch in a mix of its own, so each callback is handed what play would hand it, including warmup reads, and samples
 * `at` across its phase in the next full pass after the steps, twice from fresh state. A patch
 * without a finite pass stays at phase zero as elapsed time advances. It checks that it writes only its `writes`, gives
 * the same delta each time, and leaves the subject alone; that `state` makes a new value per call,
 * that `step` lands the same from the same start, that `clone` gives back an equal state of its
 * own and `pack`/`unpack` an equal one through `structuredClone`, neither changing the state it is
 * given; that every field it `reads` is on `host`; and, given a kit, that `cue` would take it.
 * A custom clone's packed data is also compared where `pack` is given. Private fields go unchecked
 * without `pack`, and so do the values a callback closes over or is bound to: where `state` holds a
 * function that carries data, such as a `count`, the copy may hold another function of the same
 * source with an equal `count`. Keep owners held only in private fields are compared by identity.
 * A frozen class instance with mutable private state can be shared without a
 * diagnostic, and weak collection entries go unchecked. A change that shows only through a proxy, an
 * object from another realm, replaced built-in methods, or a getter whose answer changes may be
 * missed. A view answers only for the bytes viewed unless its buffer is held separately or carries own properties, so a
 * write through `view.buffer` to the rest goes unseen. Copies can separate disjoint views. To detect aliases in shared storage,
 * the checker briefly writes to shared buffers. The default clone is checked for whether it can
 * copy the state. A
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
  let wave: ReturnType<typeof wavePlanOf>;
  try {
    waveWrites(patch);
    wave = wavePlanOf(patch);
    if (opts.kit !== undefined) {
      fitsKit(patch, opts.kit);
      kit = opts.kit;
      motionChannel(kit, patch, false);
    }
  } catch (e) {
    note((e as Error).message);
  }
  for (const field of hostLacks(patch, host))
    note(`reads host.${field}, which the host given lacks`);

  const origins = new WeakMap<object, object>();
  const before = snapshot(subject, origins);
  let subjectChanged = false;
  const observed = <T>(f: () => T): T => {
    try {
      return f();
    } finally {
      subjectChanged ||= !equal(subject, before, true, origins);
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

  const stepped = patch.step === undefined ? 0 : steps * tick;
  const finite = patch.duration > 0 && Number.isFinite(patch.duration);
  // The first pass to start after the steps, read across its phase.
  const pass = finite ? Math.ceil(stepped / patch.duration) : 0;
  const samplesAt = finite
    ? [0, 0.25, 0.5, 0.75, 1].map((phase) => Math.max(stepped, (pass + phase) * patch.duration))
    : [...new Set(patch.step === undefined ? [0, steps * tick] : [stepped])];
  const motion = motionOf<I>(patch);
  const stray = new Set<PropertyKey>();

  /** What `at` gave, its declared channels read once, as the mix reads them. */
  const taken = (delta: unknown): Record<PropertyKey, unknown> | typeof failed => {
    if (typeof delta !== 'object' || delta === null) {
      note(`at() gives ${String(delta)}, not an object of channels`);
      return failed;
    }
    // The mix checks enumerable string keys as well as own enumerable symbols.
    for (const key in delta) if (!writes.has(key)) stray.add(key);
    for (const key of Object.getOwnPropertySymbols(delta))
      if (Object.prototype.propertyIsEnumerable.call(delta, key) && !writes.has(key))
        stray.add(key);
    const fields: Record<PropertyKey, unknown> = Object.create(null);
    for (const key of writes)
      if (key in delta) fields[key] = (delta as Record<PropertyKey, unknown>)[key];
    return fields;
  };

  /**
   * Plays the patch in a mix of its own for `steps` steps, then, with `sampling`, reads it across its
   * next pass with no more steps. The mix does the driving, so what each callback is handed is what
   * play hands it; the callbacks are only watched, and a throw is kept from the mix.
   */
  const run = (compareStart = false, sampling = false) => {
    let broke = false;
    let stepsLeft = steps;
    let reading = false;
    let value: unknown = failed;
    let kept = () => new Map<object, unknown>();
    // What the first read starts from, taken before it can keep anything more.
    let before: ReturnType<typeof keepState> | undefined;
    let state = undefined as S;
    let start: unknown;
    const built = patch.form === 'keys' && patch.keys !== undefined;
    const copy = motion === undefined ? undefined : new Motions(motion.shape);
    const captureStart = () => {
      before ??= keepState(kept(), state);
    };
    const motionPatch = copy === undefined ? undefined : historyPatch(patch, copy);
    const fromVoice = built || copy !== undefined;
    const watched = {
      // Told of above, and refused by the mix.
      reads: { value: undefined },
      wave: { value: undefined },
      state: {
        value:
          patch.state &&
          (() => {
            const made = attempt('state()', fresh);
            broke ||= made === failed;
            state = made === failed ? (undefined as S) : made;
            start = compareStart ? snapshot(state) : undefined;
            return state;
          }),
      },
      step: {
        value:
          patch.step &&
          ((held: S, dt: number, s: I, setting: Setting<S, H>) => {
            if (broke || stepsLeft === 0) return;
            stepsLeft--;
            broke =
              attempt('step()', () =>
                observed(() => patch.step?.call(patch, held, dt, s, setting)),
              ) === failed;
          }),
      },
      at: {
        value: (phase: number, s: I, setting: Setting<S, H>) => {
          if (broke) return {};
          if (reading) captureStart();
          const delta = attempt('at()', () =>
            observed(() => {
              const fields = taken((motionPatch ?? patch).at(phase, s, setting));
              if (reading && fields !== failed) value = snapshot(fields);
              return fields;
            }),
          );
          return delta === failed ? {} : delta;
        },
      },
    };
    const played = new Proxy(Object.defineProperties({}, watched) as Patch<I, O, S, H>, {
      get(target, key) {
        if (Object.hasOwn(target, key)) return Reflect.get(target, key);
        if (motionPatch !== undefined && Object.hasOwn(motionPatch, key))
          return Reflect.get(motionPatch, key);
        const value = Reflect.get(patch, key, patch);
        return typeof value === 'function' ? value.bind(patch) : value;
      },
    });
    const m = mix<I, O, H>(kit ?? openKit(patch, wave, opts.kit !== undefined), {
      name: 'checkPatch',
      lanes: false,
      host: host as H,
      ...(interval > 0 && { stepMs: interval }),
    });
    try {
      const handle = attempt('cue()', () =>
        m.cue({
          patch: played,
          subjects: [subject],
          ...(finite && { loop: pass + 1, freeze: 'after' as const }),
        }),
      );
      if (handle === failed) return failed;
      const voice = VoiceHandle.voiceOf(handle as VoiceHandle<I, O>);
      const held = () => voice?.subjects.get(subject);
      kept = () => held()?.kept ?? new Map();
      const frame = (at: number) => {
        const probed = attempt('at()', () =>
          observed(() => {
            if (fromVoice && reading) captureStart();
            m.sync(at);
            return m.probe(subject);
          }),
        );
        if (fromVoice && reading && probed !== failed) value = snapshot(held()?.delta);
      };
      const reads = sampling ? samplesAt : [];
      const samples: unknown[] = [];
      // Every frame up to the last step is played; the read at that moment is a frame of its own only
      // where it is later, since a mix reads a subject once a frame.
      for (let n = 0; n <= steps && !broke; n++) {
        if (patch.step === undefined && n > 0) break;
        if (n * tick === reads[0]) break;
        frame(n * tick);
      }
      for (const at of reads) {
        if (broke) break;
        value = failed;
        reading = true;
        frame(at);
        samples.push(value);
      }
      if (broke) return failed;
      return { state, start, kept: kept(), samples, before };
    } finally {
      m.close();
    }
  };

  const read = () => run(false, true);
  const first = read();
  const second = read();
  for (const key of stray) note(`at() writes ${String(key)}, which is not in writes`);
  if (first !== failed && second !== failed) {
    if (
      sameKeepState(first.before, second.before) &&
      first.samples.some((delta, i) => !equal(delta, second.samples[i]))
    )
      note('at() gives a different delta for the same phase, subject and state');
    const firstKept = [...first.kept.values()];
    const secondKept = [...second.kept.values()];
    const shared =
      sharedIn(secondKept, [first.state, ...firstKept], 'kept') ??
      sharedIn(firstKept, second.state, 'kept');
    if (shared !== undefined) note(`setting.keep() shares mutable ${shared} between records`);
  }
  const checked = new Map<object, Set<unknown>>();
  const checkKept = (kept: Map<object, unknown>, state: S) => {
    if (sharedIn([...kept.values()], state, 'kept') !== undefined)
      note('setting.keep() values share state that history stores separately');
    for (const [owner, value] of kept) {
      let seen = checked.get(owner);
      if (seen === undefined) {
        seen = new Set();
        checked.set(owner, seen);
      }
      if (seen.has(value)) continue;
      seen.add(value);
      checkDefault(value, note, attempt, true);
    }
  };
  if (first !== failed) checkKept(first.kept, first.state);
  if (second !== failed) checkKept(second.kept, second.state);

  if (patch.step || patch.state) {
    const step = patch.step !== undefined && steps > 0;
    const a = run(step);
    // Copy the first landing before the second run can change anything they share.
    const landed = a === failed || !step ? undefined : keepState(a.kept, a.state);
    const b = step ? run(true) : a;
    if (a !== failed && landed !== undefined && b !== failed && equal(a.start, b.start)) {
      if (!sameKeepState(landed, keepState(b.kept, b.state)))
        note('step() lands somewhere else from the same start and steps');
    }
    if (step && a !== failed && b !== failed) {
      const shared = sharedIn(b.state, a.state, 'state');
      if (shared !== undefined && !problems.some((p) => p.startsWith('state() hands')))
        note(`step() leaves records sharing mutable ${shared}`);
    }
    if (a !== failed) {
      checkKept(a.kept, a.state);
      if (patch.clone) {
        const baseline = patch.pack === undefined ? failed : run();
        checkClone(
          patch.clone.bind(patch),
          patch.pack?.bind(patch),
          a.state,
          baseline === failed ? failed : baseline.state,
          note,
          attempt,
        );
      } else checkDefault(a.state, note, attempt);
    }
    if (b !== failed && b !== a) checkKept(b.kept, b.state);
    if (patch.pack && patch.unpack) {
      const serialize = b === a && patch.clone !== undefined ? run() : b;
      if (serialize !== failed)
        checkPack(patch.pack.bind(patch), patch.unpack.bind(patch), serialize.state, note, attempt);
    }
    if (step) {
      const initial = attempt('state()', fresh);
      if (initial !== failed) {
        if (patch.clone === undefined) checkDefault(initial, note, attempt);
        else {
          const baseline = patch.pack === undefined ? failed : attempt('state()', fresh);
          checkClone(
            patch.clone.bind(patch),
            patch.pack?.bind(patch),
            initial,
            baseline,
            note,
            attempt,
          );
        }
        if (patch.pack && patch.unpack) {
          const record = attempt('state()', fresh);
          if (record !== failed)
            checkPack(patch.pack.bind(patch), patch.unpack.bind(patch), record, note, attempt);
        }
      }
    }
  }
  if ((patch.pack === undefined) !== (patch.unpack === undefined))
    note('pack and unpack come as a pair');
  if (subjectChanged || !equal(subject, before, true, origins))
    note('at(), step() or state() changed the subject');
  return problems;
}

/**
 * A kit for a patch checked without one, or with one that was `refused`: its wave's channels, its own
 * kit's, else ones that take any value. After a refusal its own come first, since `cue` holds it to
 * those and would refuse it again for the same mismatch.
 */
function openKit<I, O, S, H>(
  patch: Patch<I, O, S, H>,
  wave: ReturnType<typeof wavePlanOf>,
  refused: boolean,
): Kit<O> {
  const open: Partial<Channel<unknown>> = { merge: (_a, b) => b };
  const channels = new Map(wave?.writes.map((key, i) => [key, wave.channels[i]]));
  return Object.fromEntries(
    patch.writes.map((key) => {
      const waved = typeof key === 'symbol' ? undefined : channels.get(String(key));
      const own = ownChannel(patch.kit, key as keyof O);
      return [key, (refused ? (own ?? waved) : (waved ?? own)) ?? open];
    }),
  ) as unknown as Kit<O>;
}

const failed: unique symbol = Symbol('failed');
type Attempt = <T>(what: string, f: () => T) => T | typeof failed;

function keepState(kept: Map<object, unknown>, state: unknown) {
  const reachable = kept.size === 0 ? undefined : referencesIn(state);
  const owners = [...kept.keys()];
  const local = owners.map((owner) => (reachable?.has(owner) ? owner : undefined));
  return {
    owners,
    graph: snapshot([state, local, [...kept.values()]]),
  };
}

function sameKeepState(a: ReturnType<typeof keepState> | undefined, b: typeof a): boolean {
  if (a === undefined || b === undefined) return a === b;
  if (!equal(a.graph, b.graph)) return false;
  const local = a.graph[1] as (object | undefined)[];
  return a.owners.every((owner, i) => local[i] !== undefined || owner === b.owners[i]);
}

function checkDefault(
  state: unknown,
  note: (problem: string) => void,
  attempt: Attempt,
  kept = false,
): void {
  const label = kept ? 'default clone() of setting.keep() value' : 'default clone()';
  const was = snapshot(state);
  const copied = attempt(label, () => cloneState(state));
  if (copied === failed) return;
  if (!equal(copied, was)) {
    note(
      kept
        ? `${label} gives an unequal value`
        : `${label} gives an unequal state; provide patch.clone to preserve it`,
    );
    return;
  }
  const shared = sharedIn(copied, state, 'state');
  if (shared !== undefined)
    note(
      kept
        ? `${label} shares ${shared} with the live record`
        : `${label} shares ${shared}; provide patch.clone to copy it independently`,
    );
}

/** Measures mutations immediately, even when a callback later throws or validation retries it. */
function packState<S>(
  pack: (state: S) => unknown,
  state: S,
  label: string,
  note: (problem: string) => void,
  attempt: Attempt,
): unknown {
  const origins = new WeakMap<object, object>();
  const was = snapshot(state, origins);
  const data = attempt(label, () => pack(state));
  if (!equal(state, was, true, origins)) note('pack() changed the state it was given');
  return data;
}

/** Retain the fields stable across two encodings of the same state. */
function matchesPacked(a: unknown, b: unknown, actual: unknown): boolean {
  const pending: [unknown, unknown, unknown][] = [[a, b, actual]];
  const visited = new Map<object, Map<object, Set<object>>>();
  const object = (v: unknown): v is object => typeof v === 'object' && v !== null;
  const kind = (v: object) => {
    if (Array.isArray(v)) return Array;
    if (v instanceof Map) return Map;
    if (v instanceof Set) return Set;
    const proto = Object.getPrototypeOf(v);
    return proto === Object.prototype ? Object : proto === null ? null : undefined;
  };
  const entries = (value: object): Map<unknown, unknown> => {
    if (value instanceof Map) return value;
    if (value instanceof Set)
      return new Map([...value].filter((key) => !object(key)).map((key) => [key, key]));
    return new Map(Reflect.ownKeys(value).map((key) => [key, Reflect.get(value, key)]));
  };
  while (pending.length > 0) {
    const [x, y, z] = pending.pop() as [unknown, unknown, unknown];
    if (equal(x, y)) {
      if (!equal(x, z)) return false;
      continue;
    }
    if (!object(x) || !object(y)) continue;
    const container = kind(x);
    if (container === undefined || container !== kind(y)) continue;
    if (!object(z) || container !== kind(z)) return false;
    let bySecond = visited.get(x);
    if (bySecond === undefined) {
      bySecond = new Map();
      visited.set(x, bySecond);
    }
    let compared = bySecond.get(y);
    if (compared === undefined) {
      compared = new Set();
      bySecond.set(y, compared);
    }
    if (compared.has(z)) continue;
    compared.add(z);

    const first = entries(x);
    const second = entries(y);
    const actual = entries(z);
    const objectKeys = (map: Map<unknown, unknown>) => [...map.keys()].filter(object);
    const secondObjects = x instanceof Map ? objectKeys(second) : [];
    const actualObjects = x instanceof Map ? objectKeys(actual) : [];
    let ordinal = 0;
    let common = 0;
    for (const [key, value] of first) {
      const positional = x instanceof Map && object(key);
      const next = positional ? secondObjects[ordinal] : key;
      const found = positional ? actualObjects[ordinal++] : key;
      if (positional && next === undefined) continue;
      if (!second.has(next)) continue;
      if (positional && found === undefined) return false;
      if (!actual.has(found)) return false;
      common++;
      if (positional) pending.push([key, next, found]);
      pending.push([value, second.get(next), actual.get(found)]);
    }
    if (
      !(x instanceof Set) &&
      common === first.size &&
      common === second.size &&
      actual.size !== common
    )
      return false;
  }
  return true;
}

function checkClone<S>(
  clone: (state: S) => S,
  pack: ((state: S) => unknown) | undefined,
  state: S,
  baseline: S | typeof failed,
  note: (problem: string) => void,
  attempt: Attempt,
): void {
  const copiesOf = (source: S) => {
    const origins = new WeakMap<object, object>();
    const before = snapshot(source);
    const identities = snapshot(source, origins);
    const copy = (): S | typeof failed => {
      const made = attempt('clone()', () => clone(source));
      if (!equal(source, identities, true, origins)) note('clone() changed the state it was given');
      return made;
    };
    const copies: (S | typeof failed)[] = [copy(), copy()];
    const independent = copies.filter((made) => {
      if (made === failed) return false;
      if (!equal(made, before, true)) note('clone() gives a state unequal to the one it was given');
      else if (typeof source === 'object' && source !== null && made === source)
        note('clone() hands back the state itself, not a copy');
      else {
        const at = sharedIn(made, source, 'state');
        if (at === undefined) return true;
        note(`clone() shares ${at} with the state it was given, so changing the copy changes it`);
      }
      return false;
    });
    const [first, second] = independent;
    if (independent.length === 2 && sharedIn(second, first, 'state') !== undefined)
      note('clone() shares mutable state between copies');
    return copies;
  };
  // The packed checks stay on a record of their own, so `pack` cannot change what `clone` is given.
  if (pack !== undefined && baseline !== failed)
    checkPackedClone(pack, baseline, copiesOf, note, attempt);
  copiesOf(state);
}

/** Compares the packed data of `source`, before and after it is cloned, with that of its copies. */
function checkPackedClone<S>(
  pack: (state: S) => unknown,
  source: S,
  copiesOf: (source: S) => (S | typeof failed)[],
  note: (problem: string) => void,
  attempt: Attempt,
): void {
  const origins = new WeakMap<object, object>();
  const start = snapshot(source, origins);
  const encode = () => packState(pack, source, 'pack()', note, attempt);
  const first = encode();
  if (first === failed || !equal(source, start, true, origins)) return;
  const firstCopy = snapshot(first);
  const second = encode();
  if (second === failed || !equal(source, start, true, origins)) return;
  const stable = snapshot(second);
  const copies = copiesOf(source);
  const live = encode();
  if (live !== failed && !matchesPacked(firstCopy, stable, live))
    note('clone() changed the state it was given');
  for (const made of copies) {
    if (made === failed) continue;
    const packed = packState(pack, made, 'pack(clone())', note, attempt);
    if (packed !== failed && !matchesPacked(firstCopy, stable, packed))
      note('clone() gives a state with different packed data');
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
  const data = packState(pack, state, 'pack()', note, attempt);
  if (data === failed) return;
  let kept: unknown;
  let again: unknown;
  try {
    kept = roundTrip(data);
    again = roundTrip(data);
  } catch (e) {
    note(`pack() gives data structuredClone refuses: ${(e as Error)?.message ?? String(e)}`);
    return;
  }
  const stored = snapshot(kept);
  const repeated = packState(pack, state, 'pack()', note, attempt);
  const stable =
    repeated === failed ? failed : attempt('structuredClone(pack())', () => roundTrip(repeated));
  const live = sharedIn(kept, state, 'stored data');
  if (live !== undefined) note(`pack() leaves ${live} sharing mutable storage with live state`);
  else if (stable !== failed && sharedIn(kept, stable, 'stored data') !== undefined)
    note('pack() shares mutable stored data between encodings');
  const back = attempt('unpack()', () => unpack(kept));
  if (back === failed) return;
  const restored = snapshot(back);
  const changedData = (value: S): boolean => {
    const repacked = packState(pack, value, 'pack(unpack())', note, attempt);
    if (repacked === failed) return false;
    const copy = attempt('structuredClone(pack(unpack()))', () => roundTrip(repacked));
    return copy !== failed && stable !== failed && !matchesPacked(stored, stable, copy);
  };
  const changed = equal(restored, was, true) && changedData(back);
  const other = attempt('unpack()', () => unpack(again));
  if (
    !equal(restored, was, true) ||
    changed ||
    (other !== failed && (!equal(other, was, true) || changedData(other)))
  )
    note('unpack(pack(state)) through structuredClone gives another state');
  const shared =
    sharedIn(back, state, 'state') ??
    (other === failed
      ? undefined
      : (sharedIn(other, back, 'state') ?? sharedIn(other, state, 'state')));
  if (shared !== undefined) note(`unpack() shares mutable ${shared} between records`);
}
