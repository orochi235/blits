import { release } from '../../shared.js';
import type { Placement } from '../../types.js';
import { warnOnce } from '../../warn.js';
import { noted } from '../history/history.js';
import { cutMoved } from '../marks/arcs.js';
import type { Mixer } from '../mix/mixer.js';
import { reorigin } from '../voice/records/held.js';
import type { Voice } from '../voice/voice.js';
import type { Placed } from './anchor.js';
import { fadeMsFor, same } from './clock.js';
import { firstUnder, mixStart, mixTime, ownerRead, untilFromStart } from './map.js';
import { ownerAnchor, ownerReadingAt } from './origin.js';
import { descendants } from './owner.js';
import { type Answer, mixAt, resolve } from './resolve.js';
import { misfitted, refitEnds, refloor, restagger, retryFits, trackEndFit } from './spans.js';
import { unlisted } from './stints.js';

/** Registered by name, so a mix reads it off a spec another copy of this release's `play` made. */
const END_LENGTH: unique symbol = Symbol.for(`@msb235/blits/cue length@${release}`);
type ShowPlacement = Placement & { [END_LENGTH]?: number };

/** Keeps a show cue’s derived end relative to its selected start. */
export function endLength(anchor: Placement, length: number): Placement {
  const placement: ShowPlacement = { ...anchor, [END_LENGTH]: length };
  return placement;
}

/** The length `endLength` placed a voice's end by, whose own `end` anchor is then a stand-in. */
export function endLengthOf(anchor: Placed | undefined): number | undefined {
  return (anchor as (Placed & { [END_LENGTH]?: number }) | undefined)?.[END_LENGTH];
}

/** A voice's start as mix time. */
export function startOf<I, O>(voice: Voice<I, O>, marked = false): number {
  return voice.owner === null
    ? voice.start
    : mixStart(voice.owner, voice.start, marked, voice.startFloor);
}

export function pin<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, u: number): void {
  mix.pins ??= new Map();
  mix.pins.set(voice, u);
}

/** Register open timestamp edges for repinning and held-drive wakes. */
export function pinVoice<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  const canDrive = mix.clock.tape !== undefined;
  const start =
    voice.state === 'pending' ? ((canDrive ? voice.hostStart : undefined) ?? voice.pinned) : NaN;
  const out =
    canDrive && voice.state !== 'fading' && voice.state !== 'done' && !voice.outSet
      ? voice.hostOut
      : undefined;
  if (!Number.isNaN(start)) pin(mix, voice, start);
  else if (out !== undefined) pin(mix, voice, out);
}

/**
 * Puts each pending voice's start, given in host time, where the mix's rate puts it at mix time
 * `now`, default the mix's.
 */
export function repin<I, O>(mix: Mixer<I, O>, now = mix.sampled): void {
  const pins = mix.pins as Map<Voice<I, O>, number>;
  for (const voice of pins.keys()) {
    if (voice.state === 'pending' && !Number.isNaN(voice.pinned))
      startAt(mix, voice, mixAt(mix, voice.pinned), now);
    else if (
      !(voice.state === 'pending' && voice.hostStart !== undefined) &&
      (voice.hostOut === undefined ||
        voice.outSet ||
        voice.state === 'done' ||
        voice.state === 'fading')
    )
      pins.delete(voice);
  }
}

/**
 * Moves a voice's start, its clock with it, as of mix time `now`, default the mix's; false
 * where it is already there.
 */
export function startAt<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  start: number,
  now = mix.sampled,
): boolean {
  if (start === voice.start) return false;
  voice.start = start;
  voice.anchorNow = start;
  unlisted(voice);
  // A clock moved outright, as a seek moves it: what a record computed at this mix time is stale.
  voice.seeks++;
  reorigin(mix, voice, now);
  // A child cued under an owner still to start can play already, its subjects waiting on this clock.
  if (voice.holding !== null) descendants(voice, (v) => reorigin(mix, v, now));
  mix.markIx.clockMoved(mix, voice);
  noted(mix, voice);
  return true;
}

/**
 * Fixes every anchored voice's start and out from what its anchors answer now. A start is fixed
 * while the voice waits and an out until its fade begins; one whose target has no time now waits
 * again, and a target that has left keeps the time it last gave. Repeated so a chain of anchors
 * settles in one sync.
 */
type PlacedVoice<I, O> = (mix: Mixer<I, O>, voice: Voice<I, O>) => void;

export function place<I, O>(mix: Mixer<I, O>, placed?: PlacedVoice<I, O>): boolean {
  let moved = settle(mix, placed);
  // A span child newly placed by a refit is followed in this same sync.
  for (let round = 0; round < mix.cued.length; round++) {
    const ends = mix.endFits !== null && refitEnds(mix);
    if (!refloor(mix) && !ends) break;
    settle(mix, placed);
    moved = true;
  }
  return moved;
}

/** Run the placement phase shared by playback and previews. */
export function placeFrame<I, O>(mixes: readonly Mixer<I, O>[]): void {
  for (const mix of mixes) retryFits(mix);
  placeTogether(mixes);
}

/** Settle pins before anchors, then follow chains across members before any voice starts. */
export function placeTogether<I, O>(
  mixes: readonly Mixer<I, O>[],
  placed?: PlacedVoice<I, O>,
): void {
  let anchored = 0;
  let voices = 0;
  for (const mix of mixes) {
    if (mix.pins !== null && mix.pins.size > 0) repin(mix);
    if (mix.staggerFits !== null) restagger(mix);
    if (mix.endFits !== null) refitEnds(mix);
    if (mix.anchored > 0) {
      anchored++;
      voices += mix.cued.length;
    }
  }
  if (anchored === 0) return;
  for (let round = 0; round <= voices; round++) {
    let moved = false;
    for (const mix of mixes) if (mix.anchored > 0 && place(mix, placed)) moved = true;
    if (!moved || anchored === 1) break;
  }
}

/**
 * The time on its owner's clock a voice's anchored `out` or `end` answers now, as `resolve` gives
 * it: undefined while its target has none, null for none set or none left to follow. Without
 * `keep`, a read that only asks, it keeps nothing of what it reads.
 */
export function outTarget<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  anchor: Placed,
  keep = true,
): Answer {
  const length = endLengthOf(anchor);
  if (length !== undefined)
    return {
      time: voice.start === Infinity ? undefined : voice.start + length,
      at: undefined,
    };
  const by = anchor.out ?? anchor.end;
  return by === undefined
    ? { time: null, at: undefined }
    : resolve(mix, by, voice, undefined, 'out', keep);
}

/**
 * Where `startNext` and `outNext` put a voice, for whoever asked to read at once: one for them all,
 * since every anchored voice is asked each frame.
 */
const spot = { start: Number.NaN, floor: 0, out: 0, over: 0, early: false };

/** The mix time an owner's clock reads `t`: by the clocks it ran on where that has passed at `now`, else as it runs now. */
export function readsAt<I, O>(owner: Voice<I, O>, t: number, now: number): number {
  const at = mixTime(owner, t);
  return at <= now ? firstUnder(owner, t) : at;
}

/**
 * What an owner's clock read `fade` before it reads `t`, or before mix time `floor` where an anchor on a
 * clock standing still gave that.
 */
function fadeFrom<I, O>(
  owner: Voice<I, O>,
  t: number,
  floor: number | undefined,
  fade: number,
  now: number,
): number {
  const by = floor ?? readsAt(owner, t, now);
  const at = by - fade;
  if (!(at < now)) return ownerAnchor(owner, at);
  const read = ownerRead(owner, at);
  if (by <= now) return read;
  // Sent back past `t` since, it reads what it did then only after `t`.
  const runs = ownerAnchor(owner, at);
  return (read - t) * (runs - t) < 0 ? runs : read;
}

/**
 * Works out into `spot` where a waiting voice's anchor puts its start and its floor now, a start of
 * NaN for one left as it is; false where nothing places it. Without `keep`, as `resolve` has it.
 */
function startNext<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  anchor: Placed,
  keep: boolean,
): boolean {
  const by = anchor.start ?? anchor.in;
  if (!voice.placing || voice.state !== 'pending' || by === undefined) return false;
  const result = resolve(mix, by, voice, undefined, 'start', keep);
  const t = result.time;
  if (t === null) return false;
  const o = voice.owner;
  let start = t ?? Infinity;
  let floor = result.floor ?? -Infinity;
  if (anchor.start === undefined && t !== undefined && Number.isFinite(t)) {
    const fade = fadeMsFor(mix, voice.fade.in ?? 0);
    const enter =
      voice.arc === null || voice.arc.enter <= voice.anchorElapsed
        ? 0
        : untilFromStart(voice, voice.arc.enter);
    if (Number.isFinite(floor)) floor -= fade;
    if (o === null) start = t - Math.max(fade, enter);
    else {
      const fadeStart =
        fade === 0
          ? t
          : fadeFrom(o, t, typeof by === 'number' ? undefined : result.at, fade, mix.sampled);
      const arcStart = t - enter;
      start =
        enter === 0 || readsAt(o, fadeStart, mix.sampled) <= readsAt(o, arcStart, mix.sampled)
          ? fadeStart
          : arcStart;
    }
  }
  // Infinity is a host time the mix may never reach: the voice waits for it again.
  spot.start = Number.isFinite(start) || start === Infinity ? start : Number.NaN;
  spot.floor = floor;
  return true;
}

/** Whether an owner's clock reads `t` at mix time `at`: one it turned short of has a date it never read it at. */
export function readsThen<I, O>(
  mix: Mixer<I, O>,
  owner: Voice<I, O> | null,
  t: number,
  at: number,
): boolean {
  if (owner === null || at > mix.sampled) return true;
  // By a clock's own rounding: the date was worked out from this reading, or this from the date.
  return Math.abs(ownerReadingAt(owner, at) - t) <= 1e-6 * Math.max(1, Math.abs(t));
}

/**
 * Works out into `spot` where a voice's anchored `out` or `end` puts its fade out now, and `early`
 * where it ends before it starts; false where nothing moves it. Without `keep`, as `resolve` has it.
 */
function outNext<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  anchor: Placed,
  keep: boolean,
): boolean {
  if (voice.state === 'fading' || voice.outSet) return false;
  const { time: t, at: date, unmet } = outTarget(mix, voice, anchor, keep);
  if (t === null) return false;
  let at = Number.POSITIVE_INFINITY;
  let over = Number.NaN;
  let early = false;
  const m = date ?? (voice.owner === null || t === undefined ? t : mixTime(voice.owner, t));
  let start = t === undefined ? Infinity : startOf(voice);
  // A clock that turns can project the start onto a future return after the voice already opened. One
  // that turned short of the out never reads it, and goes out on that return.
  if (
    t !== undefined &&
    voice.state === 'live' &&
    voice.opened < start &&
    unmet !== true &&
    readsThen(mix, voice.owner, t, m as number)
  )
    start = voice.opened;
  if (t !== undefined && m !== undefined && (anchor.end === undefined || start !== Infinity)) {
    at = anchor.out !== undefined ? m : m - fadeMsFor(mix, voice.fade.out ?? 0);
    // A fade out begins no earlier than its voice starts, and one that has to end by `m`
    // is shortened to; an end before the start leaves the voice an instant at its start.
    if (at < start && Number.isFinite(start)) {
      at = start;
      if (anchor.end !== undefined) {
        over = m > start ? m - start : 0;
        early = m < start;
      }
    }
  }
  spot.out = at;
  spot.over = over;
  spot.early = early;
  return true;
}

/** Places every anchored voice, in rounds until none moves. */
function settle<I, O>(mix: Mixer<I, O>, placed?: PlacedVoice<I, O>): boolean {
  let any = false;
  for (let round = 0; round <= mix.cued.length; round++) {
    let moved = false;
    for (const voice of mix.cued) {
      const anchor = voice.spec.anchor;
      if (anchor === undefined || voice.state === 'done') continue;
      if (startNext(mix, voice, anchor, true)) {
        const { start, floor } = spot;
        const floorChanged = floor !== voice.startFloor;
        voice.startFloor = floor;
        if (!Number.isNaN(start)) {
          if (startAt(mix, voice, start)) {
            placed?.(mix, voice);
            moved = true;
          } else if (floorChanged) {
            mix.markIx.clockMoved(mix, voice);
            noted(mix, voice);
            placed?.(mix, voice);
            moved = true;
          }
        }
      }
      if (outNext(mix, voice, anchor, true)) {
        const { out, over } = spot;
        if (spot.early && !mix.projecting)
          warnOnce(
            voice,
            `${voice.spec.name ?? `voice ${voice.id}`}'s placement ends before it starts, so it plays as an instant`,
            'ends before start',
          );
        if (out !== voice.outAt || !same(over, voice.outOver)) {
          voice.outAt = out;
          voice.outOver = over;
          trackEndFit(mix, voice);
          cutMoved(mix, voice);
          noted(mix, voice);
          placed?.(mix, voice);
          moved = true;
        }
      }
    }
    if (!moved) break;
    any = true;
  }
  return any;
}

/**
 * Whether the next sync would put any voice's start or out elsewhere than it stands, by its pin or
 * its anchors as they answer now. Asking changes nothing.
 */
export function misplaced<I, O>(mix: Mixer<I, O>): boolean {
  if (mix.pins !== null)
    for (const voice of mix.pins.keys())
      if (
        voice.state === 'pending' &&
        !Number.isNaN(voice.pinned) &&
        mixAt(mix, voice.pinned) !== voice.start
      )
        return true;
  if (mix.anchored === 0)
    return (mix.staggerFits !== null || mix.endFits !== null) && misfitted(mix);
  for (const voice of mix.cued) {
    const anchor = voice.spec.anchor;
    if (anchor === undefined || voice.state === 'done') continue;
    if (
      startNext(mix, voice, anchor, false) &&
      (spot.floor !== voice.startFloor || !(Number.isNaN(spot.start) || spot.start === voice.start))
    )
      return true;
    if (
      outNext(mix, voice, anchor, false) &&
      (spot.out !== voice.outAt || !same(spot.over, voice.outOver))
    )
      return true;
  }
  return misfitted(mix);
}
