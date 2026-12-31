import type { Voice } from '../voice/voice.js';
import { firstUnder, openingFrom, plain, startUnder } from './map.js';
import { startOf } from './place.js';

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
 * The mix time a voice was placed to start, on its owners' clocks and no sooner than they were. One cued
 * or first synced after that starts later, and what it missed since is late.
 */
export function placedAt<I, O>(voice: Voice<I, O>): number {
  const { owner, start } = voice;
  return owner === null ? start : Math.max(placedAt(owner), firstUnder(owner, start));
}

/**
 * A voice's start as `marks` lists it, mix time: until it plays, where its owners' clocks come to it by
 * their controls now, and from then on where the clocks they ran on came to it, whatever they do since.
 */
export function markedStart<I, O>(voice: Voice<I, O>): number {
  const { owner, start } = voice;
  if (owner === null) return start;
  if (!Number.isFinite(voice.begunSeq) || !Number.isFinite(start) || plain(owner))
    return startOf(voice, true);
  let at = startUnder(owner, voice);
  // One the clocks turned short of has yet to play.
  if (!Number.isFinite(at)) return startOf(voice, true);
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner) at = Math.max(at, v.startFloor);
  return at;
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
  const open = really.get(owner) ?? startedAt(owner, now);
  let at: number;
  if (voice.joinedPlaying) {
    // A voice that joined already playing inherits the clock's fade date, except at an exact
    // held reading, where the cue supplies the date.
    const first = firstUnder(owner, voice.start);
    at = Math.max(
      voice.startFloor,
      open,
      first < voice.cuedAt && voice.cueOwnerTime === voice.start ? voice.cuedAt : first,
    );
  } else {
    at = openingFrom(owner, voice.start, Math.max(voice.startFloor, open, voice.cuedAt));
  }
  if (Number.isFinite(voice.begunSeq) && Number.isFinite(at) && at <= now) {
    const rebuilds: number[] = [];
    for (let o: Voice<I, O> | null = owner; o !== null; o = o.owner) rebuilds.push(o.rebuilds);
    started.set(voice, { local: voice.start, at, rebuilds });
  }
  return at;
}
