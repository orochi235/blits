import type { Channel } from '../../types.js';
import { written } from '../lanes/pull/written.js';
import { copy, copyable } from '../mix/debug/clone.js';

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
    copies.push(channel.copy ?? copy);
  }
  const proto = keys.indexOf('__proto__');
  function Pose(this: Record<string, unknown>): void {
    if (proto >= 0) ownProto(this);
    for (let i = 0; i < keys.length; i++)
      this[keys[i] as string] = (copies[i] as (value: unknown) => unknown)(starts[i]);
  }
  Pose.prototype = Object.prototype;
  const P = Pose as unknown as new () => O;
  return () => new P();
}

/** Makes a prototype-named channel a data field on a normal pose. */
export function ownProto(pose: Record<string, unknown>): void {
  Object.defineProperty(pose, '__proto__', {
    value: undefined,
    writable: true,
    enumerable: true,
    configurable: true,
  });
}

/**
 * Whether a delta's prototype is `Object.prototype` or null; see `inherited`. Ask once a delta,
 * after a read of it, which can tell V8 the delta's shape and let it fold this to a constant:
 * asked first, it cost `fn` 1000×3 15% (bench/runs/2026-12-08-plain-variants.txt).
 */
export function plainDelta(delta: object): boolean {
  const proto = Object.getPrototypeOf(delta);
  return proto === Object.prototype || proto === null;
}

/**
 * Whether `value`, read as `delta[key]`, came from the delta's prototype rather than its own
 * fields: a channel named for an inherited property (`toString`) reads nothing from a delta that
 * leaves it out. A plain delta inherits only functions and `__proto__`'s prototype, so most reads
 * skip `Object.hasOwn`, which cost every fold about 15% (bench/README.md). The caller reads
 * `delta[key]` itself, so each read site keeps V8's lookup cache to its own channel names.
 */
export function inherited(delta: object, key: string, value: unknown, plain?: boolean): boolean {
  if (value === undefined) return false;
  const fromObject = typeof value === 'function' || value === Object.prototype;
  if (!fromObject && (plain ?? plainDelta(delta))) return false;
  return !Object.hasOwn(delta, key);
}

/** An in-place fold must receive a rest it can write into. */
export function checkFoldCopy(channel: Channel<unknown>, key: PropertyKey): void {
  const rest = channel.rest;
  if (channel.fold && !channel.copy && typeof rest === 'object' && rest !== null && !copyable(rest))
    throw new TypeError(
      `blits: channel ${String(key)} folds into a copy of its rest, which the mix cannot copy; give the channel a copy`,
    );
}

/**
 * Whether a pose field can reuse its array without changing another channel. Only `arrayNames`
 * can share it to harm: every other channel's field is given a fresh value in the same probe.
 */
export function exclusiveArray(
  pose: Record<string, unknown>,
  arrayNames: readonly string[],
  key: string,
  value: unknown,
): value is unknown[] {
  if (!Array.isArray(value)) return false;
  for (const name of arrayNames) if (name !== key && pose[name] === value) return false;
  return true;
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
export function createExclusive(arrayNames: readonly string[]): Exclusive {
  const reads = arrayNames
    .map((n) => {
      const s = JSON.stringify(n);
      return `if (k !== ${s} && o[${s}] === h) return false;`;
    })
    .join('\n');
  const make = written<() => Exclusive>(
    [],
    `return function exclusive(o, k, h) {\nif (!Array.isArray(h)) return false;\n${reads}\nreturn true;\n};`,
  );
  return make === undefined
    ? (pose, key, value): value is unknown[] => exclusiveArray(pose, arrayNames, key, value)
    : make();
}
