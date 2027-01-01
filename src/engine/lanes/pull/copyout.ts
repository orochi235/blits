import {
  clearAbsent,
  exclusiveArray,
  owned,
  restBinds,
  restTests,
  shadowField,
  writeField,
} from '../../fold/blank.js';
import type { Laned } from '../lane.js';
import type { Lanes } from '../lanes.js';
import { written } from './written.js';

/** Writes a subject's laned values into a pose. */
export type Copier = (pose: Record<string, unknown>, slot: number) => void;

/**
 * Writes a subject's laned values into a pose, each array channel into the array the pose holds
 * for it where that is the length a new one would be, as a host's `out` holds from its last probe.
 */
export function copy<I, O>(this: Lanes<I, O>, slot: number, pose: Record<string, unknown>): void {
  if (this.copier === null)
    this.copier = copier(this.laned, this.host.arrayNames, this.host.arrayRests);
  this.copier(pose, slot);
}

/**
 * The array to hold an array channel's values for `slot`: `held` written over where it fits, which the
 * caller gives only where the channel's `reuse` allows it.
 */
export function filled(ch: Laned, slot: number, held: unknown): number[] {
  // Made as the general path makes it, a copy of rest, so poses from either path share a shape.
  const start = ch.start;
  const axes = ch.axes;
  const base = slot * axes;
  if (
    Array.isArray(held) &&
    held !== start &&
    held.length === (start.length > axes ? start.length : axes)
  ) {
    // A host's frozen array throws on the first store, before any is changed: make a new one.
    try {
      for (let a = 0; a < axes; a++) held[a] = ch.values[base + a] as number;
      for (let a = axes; a < start.length; a++) held[a] = start[a] as number;
      return held;
    } catch {}
  }
  return made(ch, slot);
}

/**
 * A new array of an array channel's values for `slot`. Apart from `filled`, which runs for every
 * subject of every frame: with this written in it, `spring` 10,000x1 read 3% slower.
 */
function made(ch: Laned, slot: number): number[] {
  const start = ch.start;
  const axes = ch.axes;
  const base = slot * axes;
  const spread = ch.spreads && ch.channel.copy === undefined;
  if (start.length === 0 && !spread) {
    // With no rest to copy, the channel's `copy` is handed the values, and may freeze what it makes.
    const values = new Array<number>(axes);
    for (let a = 0; a < axes; a++) values[a] = ch.values[base + a] as number;
    return owned(ch.channel, values) as number[];
  }
  const arr = spread ? [...start] : (owned(ch.channel, start) as number[]);
  for (let a = 0; a < axes; a++) arr[a] = ch.values[base + a] as number;
  return arr;
}

/** The methods `Reuse` answers for, each with the name a copier keeps it under. */
const METHODS = { copy: 'p', merge: 'm', scale: 'w', lerp: 'l', fold: 'd' };

/** Binds channel `c` and its methods as they stand when its copier is made. */
const methods = (c: number): string =>
  ` const k${c} = c${c}.channel;` +
  Object.entries(METHODS)
    .map(([method, to]) => ` const ${to}${c} = k${c}.${method};`)
    .join('');

/**
 * Whether channel `c` still has the methods `methods` bound: what `Reuse.now` asks, written out for each
 * channel, where one place asking it of every channel meets each shape a channel has.
 */
const same = (c: number): string =>
  Object.entries(METHODS)
    .map(([method, to]) => `k${c}.${method} === ${to}${c}`)
    .join(' && ');

/**
 * A copier for these channels, written out with each channel's name in place: a store under a name
 * that varies boxes every number it writes. Where `Function` is refused, a loop over them.
 */
export function copier(
  laned: readonly Laned[],
  arrayNames: readonly string[],
  arrayRests: ReadonlySet<unknown>,
): Copier {
  const lines: string[] = [];
  for (let c = 0; c < laned.length; c++) {
    const ch = laned[c] as Laned;
    const name = JSON.stringify(ch.name);
    const key = `o[${name}]`;
    const at = ch.scalar ? 's' : `s * ${ch.axes}`;
    const absent = `if (${name} in o) clear(o, ${name});`;
    // Each other array channel by its own name: a name read through a variable is a slow lookup.
    const apart = arrayNames
      .filter((n) => n !== ch.name)
      .map((n) => ` && h !== o[${JSON.stringify(n)}]`)
      .join('');
    const store = (value: string) =>
      `try { ${key} = ${value}; } catch (e) { shadow(o, ${name}, ${value}, e); }`;
    const write = ch.scalar
      ? store('v')
      : ch.reuse.now
        ? `{ const h = ${key}, a = f(c${c}, s, Array.isArray(h) && (${same(c)} || c${c}.reuse.now)${restTests(arrayRests.size)}${apart} && Object.hasOwn(o, ${name}) ? h : undefined); if (a !== h) { ${store('a')} } }`
        : `{ const a = f(c${c}, s, undefined); ${store('a')} }`;
    lines.push(`{ const v = c${c}.values[${at}];`);
    lines.push(ch.op === 'last' ? `if (v !== v) { ${absent} } else ${write} }` : `${write} }`);
  }
  const bind =
    laned.map((_, c) => `const c${c} = chans[${c}];${methods(c)}`).join(' ') +
    restBinds(arrayRests.size);
  const make = written<
    (
      chans: readonly Laned[],
      fill: typeof filled,
      clear: typeof clearAbsent,
      rests: readonly unknown[],
      shadow: typeof shadowField,
    ) => Copier
  >(
    ['chans', 'f', 'clear', 'rests', 'shadow'],
    `${bind}\nreturn function copyLaned(o, s) {\n${lines.join('\n')}\n};`,
  );
  return make === undefined
    ? (pose, slot) => loop(laned, arrayNames, arrayRests, pose, slot)
    : make(laned, filled, clearAbsent, [...arrayRests], shadowField);
}

function loop(
  laned: readonly Laned[],
  arrayNames: readonly string[],
  arrayRests: ReadonlySet<unknown>,
  pose: Record<string, unknown>,
  slot: number,
): void {
  for (let c = 0; c < laned.length; c++) {
    const ch = laned[c] as Laned;
    const v = ch.values[ch.scalar ? slot : slot * ch.axes] as number;
    if (ch.op === 'last' && Number.isNaN(v)) {
      if (ch.name in pose) clearAbsent(pose, ch.name);
    } else if (ch.scalar) writeField(pose, ch.name, v);
    else {
      const held = pose[ch.name];
      const arr = filled(
        ch,
        slot,
        ch.reuse.now && exclusiveArray(pose, arrayNames, arrayRests, ch.name, held)
          ? held
          : undefined,
      );
      if (arr !== held) writeField(pose, ch.name, arr);
    }
  }
}
