import { sampleOf } from '../time/grid.js';
import { repin } from '../time/place.js';
import { departureReach } from '../voice/gone/departed.js';
import type { Mixer } from './mixer.js';
import { move } from './move.js';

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

/** Advance the departure cutoff after every mix has placed for the frame. */
export function passDepartures<I, O>(mixes: readonly Mixer<I, O>[], now: number): void {
  for (const m of mixes) m.departed.pass(departureReach(m, sampleOf(m, now)));
}
