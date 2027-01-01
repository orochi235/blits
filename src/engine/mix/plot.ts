import type { PlotOptions } from '../../types.js';
import { production } from '../../warn.js';
import { beforeRead } from '../history/seek/cut.js';
import { type PlacedIn, Places, placementCall } from '../history/seek/places.js';
import { placementOp, replacePlacements } from '../history/tape/placement-ops.js';
import { record } from '../history/tape/tape.js';
import type { Mixer } from './mixer.js';
import { nextFrame } from './move.js';
import { refuseInRead } from './refuse.js';
import { confine } from './signals/bound.js';

const NUMBERS = ['', 'one number', 'two numbers', 'three numbers'];

/**
 * `Mix.plot`: the mix's subjects and their positions, `axes` numbers a subject side by side in
 * `xy`, read in place.
 */
export function plot<I, O>(
  this: Mixer<I, O>,
  subjects: readonly I[],
  xy: Float64Array,
  opts?: PlotOptions,
): void {
  refuseInRead(this, 'plot');
  this.attached();
  if (this.replaying) {
    placementOp(this, 'plot');
    return;
  }
  if (typeof opts === 'number')
    throw new TypeError('blits: plot takes its cell as an option: plot(subjects, xy, { cell })');
  const axes = opts?.axes ?? 2;
  if (axes !== 1 && axes !== 2 && axes !== 3)
    throw new RangeError(`blits: plot's axes is 1, 2 or 3, not ${axes}`);
  const cell = opts?.cell;
  if (xy.length < axes * subjects.length)
    throw new RangeError(
      `blits: plot takes ${NUMBERS[axes]} a subject on ${axes} ${axes === 1 ? 'axis' : 'axes'}: ${subjects.length} subjects need ${axes * subjects.length}, not ${xy.length}`,
    );
  if (cell !== undefined && !(cell > 0 && cell < Number.POSITIVE_INFINITY))
    throw new RangeError(`blits: plot's cell is a size above 0, not ${cell}`);
  replacePlacements(this);
  placementOp(this, 'plot');
  placesOf(this).set(subjects, xy, cell ?? Number.NaN, axes);
  this.moved();
}

/** `Mix.place`: the subject's index, its own or a new one, which a `within` finder names it by. */
export function place<I, O>(this: Mixer<I, O>, subject: I): number {
  refuseInRead(this, 'place');
  this.attached();
  const op = placementOp(this, 'place', subject);
  if (op?.superseded && op.index !== undefined) return op.index;
  const places = placesOf(this);
  if (this.transport.tape !== undefined) prunePlaces(this);
  const existing = places.at.get(subject);
  if (existing !== undefined) {
    if (!this.replaying && op !== undefined) op.index = existing;
    return existing;
  }
  if (this.replaying && op?.index !== undefined && !op.allocated) return op.index;
  let i: number;
  if (this.opts.history === undefined || Number.isNaN(this.sampled)) i = places.place(subject);
  else {
    const by = op?.call ?? placementCall(this.slot, subject);
    const when = placedAt(this, by);
    i = this.replaying
      ? places.replayPlace(
          subject,
          op?.index,
          when,
          this.transport.keepsFrom(),
          this.transport.seekEffects,
        )
      : places.place(subject, when);
    const made = record(this, 'place', (stage) => {
      if (by.replaced !== undefined) return;
      const target = stage.mix(this);
      if (target === undefined) return;
      const to = placesOf(target);
      if (to.at.has(subject)) return;
      // A copy's transport keeps no history: it reads as far back as the live one will from there.
      const live = this.transport;
      const reach = target.transport.now - (live.now - live.keepsFrom());
      if (target.projecting) target.places = to.withPlace(subject, i, by, reach);
      else to.replayPlace(subject, i, placedAt(target, by), reach, target.transport.seekEffects);
      changed(target);
    });
    if (made !== undefined) by.made = made;
  }
  if (!this.replaying && op !== undefined) {
    op.index = i;
    op.allocated = true;
  }
  changed(this);
  return i;
}

/** Prunes indices with the same exact-clock cutoff on a move, a host call, or an idle pause. */
export function prunePlaces<I, O>(mix: Mixer<I, O>, idle = false): void {
  const { transport, places } = mix;
  if (places === null || transport.pager !== null) return;
  if (transport.seekEffects !== null) {
    transport.seekEffects.defer(() => prunePlaces(mix, idle));
    return;
  }
  const paused = transport.pausedFrame();
  if (idle) places.pruneHeld(transport.keepsFrom(), transport.frames, paused);
  else places.prune(transport.keepsFrom(), transport.frames, paused);
}

/** A placement made on `mix` now, in the call `by`, by the frame and clock its history is kept by. */
function placedAt<I, O>(mix: Mixer<I, O>, by: PlacedIn) {
  return {
    seq: mix.seq,
    t: mix.transport.now,
    early: beforeRead(mix),
    dropOrder: mix.transport.dropOrder,
    by,
  };
}

/**
 * The mix's indices, made at the first `place` or `plot`. An `around` voice cued before then read 0
 * everywhere, so it takes its ball with nothing to undo.
 */
function placesOf<I, O>(mix: Mixer<I, O>): Places<I> {
  if (mix.places !== null) return mix.places;
  const places = new Places<I>((s) => mix.chains.get(s)?.slot ?? -1, !production());
  mix.places = places;
  for (const voice of mix.cued) if (voice.bound === null) confine(mix, voice);
  return places;
}

/** `Mix.moved`: the host wrote new positions into the `xy` it gave `plot`. */
export function moved<I, O>(this: Mixer<I, O>): void {
  refuseInRead(this, 'report a move');
  this.attached();
  if (this.places !== null) this.places.dirty = true;
  changed(this);
}

/**
 * `Mix.put`: moves one subject, writing into the `xy` `plot` gave or the mix's own, as many numbers
 * as it has axes, an axis left out as 0. The grid is built again only once a sixteenth of the
 * indices have left their cells.
 */
export function put<I, O>(this: Mixer<I, O>, subject: I, x: number, y = 0, z = 0): void {
  refuseInRead(this, 'put');
  this.attached();
  const op = placementOp(this, 'put', subject);
  if (op?.superseded) return;
  const places = this.places;
  const i = places?.at.get(subject);
  if (places === null || i === undefined) {
    throw new Error('blits: put takes a subject with an index: place or plot it first');
  }
  if (!places.hasRoom(i))
    throw new RangeError(
      `blits: put's subject is at index ${i}, past the positions plot was given: plot again with room for it`,
    );
  if (op !== undefined && !this.replaying) op.index = i;
  places.put(i, x, y, z);
  changed(this);
}

function changed<I, O>(mix: Mixer<I, O>): void {
  mix.placeRevision++;
  mix.frame = nextFrame();
  mix.lanes?.refill();
  mix.stir();
}
