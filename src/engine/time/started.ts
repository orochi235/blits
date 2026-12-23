import type { Voice } from '../voice/voice.js';
import { firstUnder } from './map.js';
import { ownerReadingAt } from './origin.js';

interface Start {
  local: number;
  at: number;
  rebuilds: number[];
}

const started = new WeakMap<object, Start>();

/** A mix seek puts the voice back on a different set of clocks. */
export function forgetStart(voice: object): void {
  started.delete(voice);
}

export function copyStart(from: object, to: object): void {
  const start = started.get(from);
  if (start !== undefined) started.set(to, start);
}

/** When the owners a seek's frame runs forward for a while started, on the clocks they really have. */
const really = new WeakMap<object, number>();

/** Holds when an owner started while its clock and start stand in for its own; `undefined` lets go. */
export function holdStart(owner: object, at: number | undefined): void {
  if (at === undefined) really.delete(owner);
  else really.set(owner, at);
}

/**
 * The mix time a voice started, or will by its owners' controls now: where its owner's clock first read
 * its start, and no sooner than its owner started, though that clock is read on from before then.
 */
export function startedAt<I, O>(voice: Voice<I, O>, now: number): number {
  const owner = voice.owner;
  if (owner === null) return voice.start;
  const had = started.get(voice);
  if (had?.local === voice.start && had.at <= now) {
    let o: Voice<I, O> | null = owner;
    let i = 0;
    while (o !== null && o.rebuilds === had.rebuilds[i]) {
      o = o.owner;
      i++;
    }
    if (o === null && i === had.rebuilds.length) return had.at;
  }
  const t = firstUnder(owner, voice.start);
  // An owner standing still reads the child's start at every mix time since it stopped; the child
  // started no earlier than its cue, so its fade in counts from there.
  const at = Math.max(
    voice.startFloor,
    really.get(owner) ?? startedAt(owner, now),
    t < voice.cuedAt && (voice.cueOwnerTime ?? ownerReadingAt(owner, voice.cuedAt)) === voice.start
      ? voice.cuedAt
      : t,
  );
  if (Number.isFinite(at) && at <= now) {
    const rebuilds: number[] = [];
    for (let o: Voice<I, O> | null = owner; o !== null; o = o.owner) rebuilds.push(o.rebuilds);
    started.set(voice, { local: voice.start, at, rebuilds });
  }
  return at;
}
