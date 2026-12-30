import { sampleOf } from '../time/grid.js';
import { landAnnounced } from '../time/transport/announce.js';
import { departureReach } from '../voice/gone/departed.js';
import type { Mixer } from './mixer.js';
import { moveTogether, waits } from './move.js';

/**
 * Moves each of a transport's mixes that `moves` picks to mix time `now`. Every pinned start is
 * put where the rate puts it first, so a mix placing an anchor reads another's start as it now is.
 */
export function moveEach<I, O>(
  mixes: readonly Mixer<I, O>[],
  now: number,
  moves: (mix: Mixer<I, O>) => boolean = () => true,
  frame = false,
  skipped?: (mix: Mixer<I, O>) => void,
): void {
  const transport = mixes[0]?.transport;
  if (transport === undefined) return;
  let asking = now;
  const going: Mixer<I, O>[] = [];
  for (const mix of mixes) {
    asking = Math.min(asking, sampleOf(mix, now));
    if (moves(mix)) going.push(mix);
    else skipped?.(mix);
  }
  const outer = transport.askingAt;
  transport.askingAt = asking;
  try {
    moveTogether(going, now, frame ? transport : undefined);
    passDepartures(mixes, asking);
    landAnnounced(transport, now, asking);
  } finally {
    transport.askingAt = outer;
  }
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
  for (const m of mixes) m.departed.pass(departureReach(m, now));
}
