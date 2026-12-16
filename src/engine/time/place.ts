import type { Placement } from '../../types.js';
import { warnOnce } from '../../warn.js';
import { noted } from '../history/history.js';
import type { Mixer } from '../mix/mixer.js';
import { reorigin } from '../voice/records/held.js';
import type { Voice } from '../voice/voice.js';
import { fadeMsFor, same, timeWith } from './clock.js';
import { ownerAnchor } from './origin.js';
import { descendants, mixTime } from './owner.js';
import { mixAt, resolve, resolveStart } from './resolve.js';
import { refloor } from './spans.js';

const END_LENGTH = Symbol('anchored show cue length');
type ShowPlacement = Placement & { [END_LENGTH]?: number };

/** Keeps a show cue's derived end with its start once the start can no longer move. */
export function endLength(anchor: Placement, length: number): Placement {
  const placement: ShowPlacement = { ...anchor, [END_LENGTH]: length };
  return placement;
}

/** A voice's start as mix time. */
export function startOf<I, O>(voice: Voice<I, O>, marked = false): number {
  return voice.owner === null
    ? voice.start
    : Math.max(voice.startFloor, mixTime(voice.owner, voice.start, marked));
}

export function pin<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, u: number): void {
  mix.pins ??= new Map();
  mix.pins.set(voice, u);
  voice.pinned = u;
}

/**
 * Puts each pending voice's start, given in host time, where the mix's rate puts it at mix time
 * `now`, default the mix's.
 */
export function repin<I, O>(mix: Mixer<I, O>, now = mix.sampled): void {
  const pins = mix.pins as Map<Voice<I, O>, number>;
  for (const [voice, u] of pins) {
    if (voice.state !== 'pending') pins.delete(voice);
    else startAt(mix, voice, mixAt(mix, u), now);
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
  voice.clocks = null;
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
export function place<I, O>(mix: Mixer<I, O>): void {
  settle(mix);
  // A span child newly placed by a refit is followed in this same sync.
  for (let round = 0; round < mix.cued.length && refloor(mix); round++) settle(mix);
}

/** Places every anchored voice, in rounds until none moves. */
function settle<I, O>(mix: Mixer<I, O>): void {
  for (let round = 0; round <= mix.cued.length; round++) {
    let moved = false;
    for (const voice of mix.cued) {
      const anchor = voice.spec.anchor;
      if (anchor === undefined || voice.state === 'done') continue;
      if (voice.placing && voice.state === 'pending') {
        const by = anchor.start ?? anchor.in;
        const result = by === undefined ? { time: null } : resolveStart(mix, by, voice);
        const t = result.time;
        if (t !== null) {
          const o = voice.owner;
          let start = t ?? Infinity;
          let floor = result.floor ?? -Infinity;
          if (anchor.start === undefined && t !== undefined && Number.isFinite(t)) {
            const fade = fadeMsFor(mix, voice.fade.in ?? 0);
            const enter =
              voice.arc === null || voice.arc.enter <= voice.anchorElapsed
                ? 0
                : timeWith(
                    {
                      anchorNow: 0,
                      anchorElapsed: voice.anchorElapsed,
                      rate: voice.rate,
                      ramp: voice.ramp,
                    },
                    voice.arc.enter,
                  );
            if (Number.isFinite(floor)) floor -= fade;
            if (o === null) start = t - Math.max(fade, enter);
            else {
              const fadeStart = fade === 0 ? t : ownerAnchor(o, mixTime(o, t) - fade);
              const arcStart = t - enter;
              start =
                enter === 0 || mixTime(o, fadeStart) <= mixTime(o, arcStart) ? fadeStart : arcStart;
            }
          }
          const floorChanged = floor !== voice.startFloor;
          voice.startFloor = floor;
          // Infinity is a host time the mix may never reach: the voice waits for it again.
          if (Number.isFinite(start) || start === Infinity) {
            if (startAt(mix, voice, start)) moved = true;
            else if (floorChanged) {
              mix.markIx.clockMoved(mix, voice);
              noted(mix, voice);
              moved = true;
            }
          }
        }
      }
      if (voice.state !== 'fading' && !voice.outSet) {
        const by = anchor.out ?? anchor.end;
        const length = (anchor as ShowPlacement)[END_LENGTH];
        const t =
          length !== undefined && voice.state !== 'pending'
            ? voice.start + length
            : by === undefined
              ? null
              : resolve(mix, by, voice, undefined, 'out');
        if (
          t === undefined ||
          (anchor.end !== undefined && voice.placing && voice.start === Infinity)
        ) {
          if (voice.outAt !== Number.POSITIVE_INFINITY || !Number.isNaN(voice.outOver)) {
            voice.outAt = Number.POSITIVE_INFINITY;
            voice.outOver = Number.NaN;
            noted(mix, voice);
            moved = true;
          }
        } else if (t !== null) {
          const m = voice.owner === null ? t : mixTime(voice.owner, t);
          const start = startOf(voice);
          let at = anchor.out !== undefined ? m : m - fadeMsFor(mix, voice.fade.out ?? 0);
          let over = Number.NaN;
          // A fade out begins no earlier than its voice starts, and one that has to end by `m`
          // is shortened to; an end before the start leaves the voice an instant at its start.
          if (at < start && Number.isFinite(start)) {
            at = start;
            if (anchor.end !== undefined) {
              over = m > start ? m - start : 0;
              if (m < start && !mix.projecting)
                warnOnce(
                  voice,
                  `${voice.spec.name ?? `voice ${voice.id}`}'s placement ends before it starts, so it plays as an instant`,
                );
            }
          }
          if (at !== voice.outAt || !same(over, voice.outOver)) {
            voice.outAt = at;
            voice.outOver = over;
            noted(mix, voice);
            moved = true;
          }
        }
      }
    }
    if (!moved) break;
  }
}
