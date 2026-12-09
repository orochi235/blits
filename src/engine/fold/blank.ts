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

/** Checks a channel can weigh and copy its rest when folded. */
export function checkFold(channel: Channel<unknown>, key: PropertyKey): void {
  const rest = channel.rest;
  if (rest !== undefined && channel.scale === undefined)
    throw new TypeError(`blits: channel ${String(key)} has a rest but no scale`);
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
  arrayRests: ReadonlySet<unknown>,
  key: string,
  value: unknown,
): value is unknown[] {
  if (
    !Array.isArray(value) ||
    !Object.hasOwn(pose, key) ||
    Object.isFrozen(value) ||
    arrayRests.has(value)
  )
    return false;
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
  const make = written<(rests: ReadonlySet<unknown>) => Exclusive>(
    ['rests'],
    `return function exclusive(o, k, h) {\nif (!Array.isArray(h) || !Object.hasOwn(o, k) || Object.isFrozen(h) || rests.has(h)) return false;\n${reads}\nreturn true;\n};`,
  );
  return make === undefined
    ? (pose, key, value): value is unknown[] =>
        exclusiveArray(pose, arrayNames, arrayRests, key, value)
    : make(arrayRests);
}
