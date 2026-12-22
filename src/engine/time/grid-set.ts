import { muteHeldTape, record } from '../history/tape/tape.js';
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
 * every mix it reaches is stirred, and the tape keeps it. Made while recorded calls lie ahead, as a
 * rate write is, it stands over them untaped instead of cutting them: see `GridLine.hold`.
 */
export function setGrid(
  t: Transport,
  grid: number,
  mix: Any | null,
  origin?: number,
  debuggerWrite = false,
  committing = false,
): void {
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
  const current = line.current;
  if (!committing && current.grid === grid) {
    if (debuggerWrite || !current.debuggerWrite) return;
    origin ??= current.origin;
  }
  if (!t.replaying && (t.callsAhead || t.drive !== null)) {
    line.hold(grid, at, t.seq, origin ?? at, debuggerWrite);
    t.gridsHeld = true;
    for (const m of reached) m.stir();
    t.woke();
    return;
  }
  line.set(grid, at, t.seq, origin, debuggerWrite);
  t.hushed++;
  try {
    for (const m of reached) m.stir();
    if (!debuggerWrite && mix === null)
      record(t, 'grid', (stage) => stage.transport(t).setGrid(grid, null, origin));
    else if (!debuggerWrite && mix !== null)
      record(mix, 'grid', (stage) => {
        const on = stage.mix(mix);
        on?.transport.setGrid(grid, on, origin);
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
  // No frame reaches a dropped mix.
  if (mix.dropped) return Number.POSITIVE_INFINITY;
  if (mix.grids === null && mix.clock.grids === null) return timestamp;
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

/** Each line's setting made over the tape, from the transport's down. */
function heldLines(t: Transport): [GridLine, Any | null][] {
  const lines: [GridLine, Any | null][] = [];
  if (t.grids?.held) lines.push([t.grids, null]);
  for (const m of t.members) if (m.grids?.held) lines.push([m.grids, m]);
  return lines;
}

/**
 * Once no recorded call lies ahead, makes the grids the host set over the tape's for real, on the
 * cells they were counting, so the tape keeps them from here.
 */
export function commitGrids(t: Transport): void {
  if (t.replaying || t.callsAhead || t.drive !== null) return;
  t.gridsHeld = false;
  for (const [line, mix] of heldLines(t)) {
    const over = line.held as NonNullable<GridLine['held']>;
    if (!over.debuggerWrite && muteHeldTape.get(t)?.()) {
      t.gridsHeld = true;
      continue;
    }
    line.release();
    setGrid(t, over.grid, mix, over.origin, over.debuggerWrite, true);
  }
}

/** A seek the host made drops the grids set over the tape's: the ones recorded there stand. */
export function dropGrids(t: Transport): void {
  t.gridsHeld = false;
  for (const [line, mix] of heldLines(t)) {
    line.release();
    for (const m of mix === null ? t.members : [mix]) m.stir();
  }
}
