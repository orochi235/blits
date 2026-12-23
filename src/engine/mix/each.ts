import { sampleOf } from '../time/grid.js';
import { repin } from '../time/place.js';
import { departureReach } from '../voice/gone/departed.js';
import type { Mixer } from './mixer.js';
import { move, waits } from './move.js';

/**
 * Moves each of a transport's mixes that `moves` picks to mix time `now`. Every pinned start is
 * put where the rate puts it first, so a mix placing an anchor reads another's start as it now is.
 */
export function moveEach<I, O>(
  mixes: readonly Mixer<I, O>[],
  now: number,
  moves: (mix: Mixer<I, O>) => boolean = () => true,
): void {
  const going = mixes.filter(moves);
  for (const m of going)
    if (m.pins !== null && m.pins.size > 0 && !Number.isNaN(m.now)) repin(m, sampleOf(m, now));
  for (const m of going) move(m, now);
  passDepartures(mixes, now);
}

/** Whether a frame lands what waits: any but one where host time moved with nothing holding the mix clock. */
export function landsWaiting(later: boolean, paced: boolean, rebased: boolean): boolean {
  return !later || paced || rebased;
}

/**
 * Whether a frame taking the mix clock from `was` to `now` moves `mix`, for a sync and for the
 * replay of one alike. A mix whose grid holds its sampling time where it stood keeps its poses,
 * unless the frame lands what waits (`landsWaiting`) and something on the mix does.
 */
export function advances<I, O>(
  mix: Mixer<I, O>,
  was: number,
  now: number,
  lands: boolean,
): boolean {
  return (now !== was && shows(mix, was, now)) || (lands && waits(mix));
}

/** Whether a move of the clock from `was` to `now` shows on `mix`, whose grid may round both alike. */
function shows<I, O>(mix: Mixer<I, O>, was: number, now: number): boolean {
  if (mix.grids === null && mix.clock.grids === null) return true;
  return sampleOf(mix, now) !== sampleOf(mix, was);
}

/** Advance the departure cutoff after every mix has placed for the frame. */
export function passDepartures<I, O>(mixes: readonly Mixer<I, O>[], now: number): void {
  for (const m of mixes) m.departed.pass(departureReach(m, sampleOf(m, now)));
}
