import type { PlotOptions } from '../../types.js';
import { production, warnOnce } from '../../warn.js';
import { beforeRead } from '../history/seek/cut.js';
import { Places } from '../history/seek/places.js';
import { record } from '../history/tape/tape.js';
import type { Mixer } from './mixer.js';
import { nextFrame } from './move.js';
import { refuseInRead } from './refuse.js';
import { confine } from './signals/bound.js';

const NUMBERS = ['', 'one number', 'two numbers', 'three numbers'];

/** By mix, what the old `plot` shape warns about, once. */
const oldShape = new WeakMap<object, object>();

/**
 * `Mix.plot`: the mix's subjects and their positions, `axes` numbers a subject side by side in
 * `xy`, read in place. A number for `opts` is the old shape, `cell` alone, kept for one release.
 */
export function plot<I, O>(
  this: Mixer<I, O>,
  subjects: readonly I[],
  xy: Float64Array,
  opts?: PlotOptions | number,
): void {
  refuseInRead(this, 'plot');
  this.attached();
  let o: PlotOptions | undefined = opts as PlotOptions | undefined;
  if (typeof opts === 'number') {
    let about = oldShape.get(this);
    if (about === undefined) {
      about = {};
      oldShape.set(this, about);
    }
    warnOnce(about, "plot's cell is an option now: plot(subjects, xy, { cell })");
    o = { cell: opts };
  }
  const axes = o?.axes ?? 2;
  if (axes !== 1 && axes !== 2 && axes !== 3)
    throw new RangeError(`blits: plot's axes is 1, 2 or 3, not ${axes}`);
  const cell = o?.cell;
  if (xy.length < axes * subjects.length)
    throw new RangeError(
      `blits: plot takes ${NUMBERS[axes]} a subject on ${axes} ${axes === 1 ? 'axis' : 'axes'}: ${subjects.length} subjects need ${axes * subjects.length}, not ${xy.length}`,
    );
  if (cell !== undefined && !(cell > 0 && cell < Number.POSITIVE_INFINITY))
    throw new RangeError(`blits: plot's cell is a size above 0, not ${cell}`);
  placesOf(this).set(subjects, xy, cell ?? Number.NaN, axes);
  this.moved();
}

/** `Mix.place`: the subject's index, its own or a new one, which a `within` finder names it by. */
export function place<I, O>(this: Mixer<I, O>, subject: I): number {
  refuseInRead(this, 'place');
  this.attached();
  const places = placesOf(this);
  if (this.transport.tape !== undefined) places.prune(this.transport.keepsFrom());
  const existing = places.at.get(subject);
  if (existing !== undefined) return existing;
  const i = places.place(subject);
  this.placeRevision++;
  if (this.opts.history !== undefined && !Number.isNaN(this.sampled)) {
    places.notePlace(subject, i, { seq: this.seq, t: this.sampled, early: beforeRead(this) });
    record(this, 'place', (stage) => {
      const target = stage.mix(this);
      if (target === undefined) return;
      const to = placesOf(target);
      if (to.at.has(subject)) return;
      if (target.projecting) target.places = to.withPlace(subject, i);
      else {
        const index = to.replayPlace(subject, i);
        to.notePlace(subject, index, {
          seq: target.seq,
          t: target.sampled,
          early: beforeRead(target),
        });
      }
      target.placeRevision++;
      target.lanes?.refill();
      target.stir();
    });
  }
  // A paused sync needs to open the next finder frame even when mix time stands still.
  this.lanes?.refill();
  this.stir();
  return i;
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
  const places = this.places;
  const i = places === null ? undefined : places.at.get(subject);
  if (places === null || i === undefined)
    throw new Error('blits: put takes a subject with an index: place or plot it first');
  if (!places.hasRoom(i))
    throw new RangeError(
      `blits: put's subject is at index ${i}, past the positions plot was given: plot again with room for it`,
    );
  places.put(i, x, y, z);
  changed(this);
}

function changed<I, O>(mix: Mixer<I, O>): void {
  mix.placeRevision++;
  mix.frame = nextFrame();
  mix.lanes?.refill();
  mix.stir();
}
