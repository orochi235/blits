import type { Channel } from '../../types.js';
import { written } from '../lanes/pull/written.js';
import { copyable, copy as copyValue, hasArrayFields } from '../mix/debug/clone.js';

// A local const for the reason `fold.ts` gives: `owned` runs on every fold of an array channel.
const copy = copyValue;

/**
 * A maker of empty poses for one kit: plain objects holding each channel with a rest, in kit order,
 * each initialized from its own copy of the rest.
 *
 * `{}` shares V8's chain of shapes with every small object literal, so a host's
 * `kit({ gain: mul() })` leaves `gain` a field that boxes each number stored in it. A constructor of
 * the mix's own starts a chain of its own, where a number field stays a double.
 */
export function blanks<O>(
  names: readonly string[],
  channels: readonly Channel<unknown>[],
): () => O {
  const keys: string[] = [];
  const starts: unknown[] = [];
  const copies: ((value: unknown) => unknown)[] = [];
  for (let i = 0; i < names.length; i++) {
    const channel = channels[i] as Channel<unknown>;
    const rest = channel.rest;
    if (rest === undefined) continue;
    keys.push(names[i] as string);
    starts.push(rest);
    copies.push(channel.copy?.bind(channel) ?? copy);
  }
  function Pose(this: Record<string, unknown>): void {
    for (let i = 0; i < keys.length; i++)
      this[keys[i] as string] = (copies[i] as (value: unknown) => unknown)(starts[i]);
  }
  Pose.prototype = Object.prototype;
  const P = Pose as unknown as new () => O;
  return () => new P();
}

/** Checks a channel can weigh and copy its rest when folded, and claims no fade without one. */
export function checkFold(channel: Channel<unknown>, key: PropertyKey): void {
  const rest = channel.rest;
  if (rest === undefined && channel.scale !== undefined)
    throw new TypeError(
      `blits: channel ${String(key)} has a scale but no rest to fade toward, so a weight would never scale it; give it a rest or drop the scale`,
    );
  if (rest === undefined && channel.fold !== undefined)
    throw new TypeError(`blits: channel ${String(key)} needs a rest to fold into`);
  if (rest !== undefined && channel.scale === undefined)
    throw new TypeError(`blits: channel ${String(key)} has a rest but no scale`);
  if (
    channel.fold &&
    !channel.copy &&
    (typeof rest === 'function' || (typeof rest === 'object' && rest !== null && !copyable(rest)))
  )
    throw new TypeError(
      `blits: channel ${String(key)} folds into a copy of its rest, which the mix cannot copy; give the channel a copy`,
    );
}

/**
 * A value of a channel's copied for a pose to own, by the channel's `copy` where it has one, as a
 * channel may keep something by each array it makes.
 */
export function owned(channel: Channel<unknown>, value: unknown): unknown {
  return channel.copy ? channel.copy(value) : copy(value);
}

/** Whether `[...rest]` is the copy `owned` makes of an array rest of numbers, asked once a channel. */
export function spreads(channel: Channel<unknown>, rest: readonly number[]): boolean {
  return channel.copy === undefined && !hasArrayFields(rest);
}

/** Writes a pose field, shadowing an inherited property that refuses a plain store. */
export function writeField(pose: Record<string, unknown>, key: string, value: unknown): void {
  try {
    pose[key] = value;
  } catch (error) {
    shadowField(pose, key, value, error);
  }
}

/** The slow path of a plain store, also used by the generated lanes copier. */
export function shadowField(
  pose: Record<string, unknown>,
  key: string,
  value: unknown,
  error: unknown,
): void {
  if (Object.hasOwn(pose, key)) throw error;
  for (
    let proto = Object.getPrototypeOf(pose);
    proto !== null;
    proto = Object.getPrototypeOf(proto)
  ) {
    const descriptor = Object.getOwnPropertyDescriptor(proto, key);
    if (descriptor === undefined) continue;
    if ('value' in descriptor ? descriptor.writable : descriptor.set !== undefined) throw error;
    defineField(pose, key, value);
    return;
  }
  throw error;
}

function defineField(pose: Record<string, unknown>, key: string, value: unknown): void {
  Object.defineProperty(pose, key, { value, writable: true, configurable: true, enumerable: true });
}

/**
 * Clears a channel no voice contributed to from a pose that has it, its own or inherited: its own
 * is deleted, and one still inherited, whatever it reads as, is covered by an undefined of the pose's
 * own that a fold can write, as an accessor may refuse a write. The caller asks
 * `key in pose` first: a miss is one inline-cached load, where a call here is one on every probe.
 */
export function clearAbsent(pose: Record<string, unknown>, key: string): void {
  if (Object.hasOwn(pose, key)) delete pose[key];
  if (key in pose)
    Object.defineProperty(pose, key, {
      set(this: Record<string, unknown>, value: unknown) {
        defineField(this, key, value);
      },
      configurable: true,
    });
}

/**
 * Whether a pose field can reuse its array without changing another channel's value. A frozen one
 * passes: the caller writes it with `overwrite`, whose first store throws before any is changed.
 */
export function exclusiveArray(
  pose: Record<string, unknown>,
  arrayNames: readonly string[],
  arrayRests: ReadonlySet<unknown>,
  key: string,
  value: unknown,
): value is unknown[] {
  if (!Array.isArray(value) || !Object.hasOwn(pose, key) || arrayRests.has(value)) return false;
  for (const name of arrayNames) if (name !== key && pose[name] === value) return false;
  return true;
}

/**
 * Copies `from` into `held` and says whether it could: false for an array a host froze, whose
 * first store throws, so nothing was written. `isFrozen` on every reuse cost 6–9% of `tweens`.
 */
export function overwrite(held: unknown[], from: readonly unknown[], n: number): boolean {
  try {
    for (let a = 0; a < n; a++) held[a] = from[a];
    return true;
  } catch {
    return false;
  }
}

/** `exclusiveArray` for one kit's `arrayNames`. */
export type Exclusive = (
  pose: Record<string, unknown>,
  key: string,
  value: unknown,
) => value is unknown[];

/**
 * `exclusiveArray` for one kit, written out with each array channel's name in place: one site
 * reading every name in turn is a slow lookup, 13% of `probed` with two array channels.
 */
export function createExclusive(
  arrayNames: readonly string[],
  arrayRests: ReadonlySet<unknown>,
): Exclusive {
  const reads = arrayNames
    .map((n) => {
      const s = JSON.stringify(n);
      return `if (k !== ${s} && o[${s}] === h) return false;`;
    })
    .join('\n');
  const make = written<(rests: readonly unknown[]) => Exclusive>(
    ['rests'],
    `${restBinds(arrayRests.size)}\nreturn function exclusive(o, k, h) {\nif (!Array.isArray(h)) return false;\n${reads}\nreturn Object.hasOwn(o, k)${restTests(arrayRests.size)};\n};`,
  );
  return make === undefined
    ? (pose, key, value): value is unknown[] =>
        exclusiveArray(pose, arrayNames, arrayRests, key, value)
    : make([...arrayRests]);
}

/**
 * Binds each of `count` array rests, given as `rests`, to a constant of a written source, for
 * `restTests`: an identity compare each, where `Set.has` hashed the array on every probe.
 */
export function restBinds(count: number): string {
  let out = '';
  for (let i = 0; i < count; i++) out += `const r${i} = rests[${i}]; `;
  return out;
}

/** ` && h !== r0 && h !== r1`: `h` is none of the rests `restBinds` bound. */
export function restTests(count: number): string {
  let out = '';
  for (let i = 0; i < count; i++) out += ` && h !== r${i}`;
  return out;
}
