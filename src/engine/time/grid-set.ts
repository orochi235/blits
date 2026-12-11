import { record } from '../history/tape/tape.js';
import type { Mixer } from '../mix/mixer.js';
import { refuseInAnyRead } from '../mix/refuse.js';
import { checkGrid, GridLine, nextBoundary } from './grid.js';
import type { Transport } from './transport/transport.js';

type Any = Mixer<unknown, unknown>;

function conflict(mix: Any, grid: number, shared: number): Error {
  return new Error(
    `blits: ${mix.name ?? 'this mix'} asks for a grid of ${grid} ms on a transport whose grid is ${shared} ms; leave the mix's grid unset to take the transport's`,
  );
}

/** The grid the transport's own settings give at its clock, 0 for none. */
function sharedGrid(t: Transport): number {
  return t.grids?.at(t.now).grid ?? 0;
}

/**
 * Takes the `grid` a mix was made with: onto its own transport for a mix made alone, else as the
 * mix's own where its transport has none. Throws for one that differs from the transport's.
 */
export function joinGrid(mix: Any, grid: number | undefined): void {
  if (grid === undefined) return;
  checkGrid(grid);
  const t = mix.transport;
  if (!t.shared) {
    if (grid > 0) t.grids = new GridLine(grid);
    return;
  }
  const shared = sharedGrid(t);
  if (shared > 0) {
    if (grid !== shared) throw conflict(mix, grid, shared);
    return;
  }
  if (grid > 0) mix.grids = new GridLine(grid);
}

/**
 * Sets the grid from the clock's time on: the transport's where `mix` is null, else `mix`'s own.
 * A grid differing from one already in force at the other level throws. The write is a host call:
 * every mix it reaches is stirred, and the tape keeps it.
 */
export function setGrid(t: Transport, grid: number, mix: Any | null): void {
  refuseInAnyRead(t.members, 'set the grid');
  checkGrid(grid);
  const at = t.now;
  let line: GridLine;
  let reached: readonly Any[];
  if (mix === null) {
    if (grid > 0)
      for (const m of t.members) {
        const own = m.grids?.at(at).grid ?? 0;
        if (own > 0 && own !== grid) throw conflict(m, own, grid);
      }
    t.grids ??= new GridLine(0);
    line = t.grids;
    reached = t.members;
  } else {
    mix.attached();
    const shared = sharedGrid(t);
    if (shared > 0) {
      if (grid !== shared) throw conflict(mix, grid, shared);
      return;
    }
    mix.grids ??= new GridLine(0);
    line = mix.grids;
    reached = [mix];
  }
  if (line.current.grid === grid) return;
  line.set(grid, at, t.seq);
  t.hushed++;
  try {
    for (const m of reached) m.stir();
    if (mix === null) record(t, 'grid', (stage) => stage.transport(t).setGrid(grid, null));
    else
      record(mix, 'grid', (stage) => {
        const on = stage.mix(mix);
        on?.transport.setGrid(grid, on);
      });
  } finally {
    t.unhush();
  }
  if (t.members.length === 0) t.woke();
}

/**
 * The host timestamp from `timestamp` on at which `mix` next samples a new time: the next boundary
 * on its grid, `timestamp` itself with no grid, and Infinity where its clock never gets there.
 */
export function nextFrameAt(mix: Any, timestamp: number): number {
  if (mix.grids === null && mix.transport.grids === null) return timestamp;
  const t = mix.time(timestamp);
  if (Number.isNaN(t)) return timestamp;
  const b = nextBoundary(mix, t);
  if (b === t) return timestamp;
  const at = mix.when(b);
  return at < timestamp ? timestamp : at;
}

/** `nextFrameAt` for every mix on a transport: the soonest any of them needs. */
export function nextFrameOn(t: Transport, timestamp: number): number {
  let next = Number.POSITIVE_INFINITY;
  if (t.members.length === 0) return timestamp;
  for (const m of t.members) {
    const at = nextFrameAt(m, timestamp);
    if (at < next) next = at;
  }
  return next;
}
