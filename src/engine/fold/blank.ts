import type { Channel } from '../../types.js';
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

/** An in-place fold must receive a rest it can write into. */
export function checkFoldCopy(channel: Channel<unknown>, key: PropertyKey): void {
  const rest = channel.rest;
  if (channel.fold && !channel.copy && typeof rest === 'object' && rest !== null && !copyable(rest))
    throw new TypeError(
      `blits: channel ${String(key)} folds into a copy of its rest, which the mix cannot copy; give the channel a copy`,
    );
}

/** Whether a pose field can reuse its array without changing another channel. */
export function exclusiveArray(
  pose: Record<string, unknown>,
  names: readonly string[],
  key: string,
  value: unknown,
): value is unknown[] {
  if (!Array.isArray(value)) return false;
  for (const name of names) if (name !== key && pose[name] === value) return false;
  return true;
}
