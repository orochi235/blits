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

/** The grid in the timeline a write is changing. */
function gridForWrite(line: GridLine | null, at: number, recorded: boolean): number {
  return (recorded ? line?.recordedAt(at) : line?.at(at))?.grid ?? 0;
}

/** The first incompatible grid at the other level, if any. */
function gridConflict(
  t: Transport,
  grid: number,
  mix: Any | null,
  shared: number,
  recorded: boolean,
): Error | undefined {
  if (mix !== null) {
    if (shared > 0 && shared !== grid) return conflict(mix, grid, shared);
  } else if (grid > 0) {
    for (const member of t.members) {
      const own = gridForWrite(member.grids, t.now, recorded);
      if (own > 0 && own !== grid) return conflict(member, own, grid);
    }
  }
}

/**
 * Takes the `grid` a mix was made with: onto its own transport for a mix made alone, else as the
 * mix's own, for whenever its transport has none. Throws for one that differs from the transport's.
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
  if (shared > 0 && grid !== shared) throw conflict(mix, grid, shared);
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
): void {
  writeGrid(t, grid, mix, origin, debuggerWrite, false);
}

function writeGrid(
  t: Transport,
  grid: number,
  mix: Any | null,
  origin: number | undefined,
  debuggerWrite: boolean,
  promoting: boolean,
): void {
  refuseInAnyRead(t.members, 'set the grid');
  checkGrid(grid);
  const at = t.now;
  mix?.attached();
  // A projection's copies are only ever written by the calls the tape plays on them.
  const recorded = t.replaying || t.projecting || promoting;
  const shared = mix === null ? 0 : gridForWrite(t.grids, at, recorded);
  const incompatible = gridConflict(t, grid, mix, shared, recorded);
  if (incompatible) {
    if (!promoting) throw incompatible;
    for (const m of mix === null ? t.members : [mix]) m.stir();
    return;
  }
  let line: GridLine;
  let reached: readonly Any[];
  if (mix === null) {
    t.grids ??= new GridLine(0);
    line = t.grids;
    reached = t.members;
  } else {
    mix.grids ??= new GridLine(0);
    line = mix.grids;
    reached = [mix];
  }
  // A call the tape plays again goes under a grid held over it, so the tape's own is what it changes.
  const was = recorded ? line.made : line.at(at);
  // One held from a time a drive has run back past would take over from this one there.
  const pending = !recorded && line.held !== null && at < line.held.at;
  if (was.grid === grid && !pending) {
    // The host's write over a debugger's equal one is still made, on its cells, for the tape to keep.
    if (!debuggerWrite && was.debuggerWrite) origin ??= was.origin;
    else if (grid === 0 || (origin ?? (Number.isNaN(at) ? 0 : at)) === was.origin) return;
  }
  if (!recorded && (t.callsAhead || t.drive !== null)) {
    line.hold(grid, at, t.seq, origin ?? at, debuggerWrite);
    t.gridsHeld = true;
    t.hushed++;
    try {
      for (const m of reached) m.stir();
      t.woke();
    } finally {
      t.unhush();
    }
    return;
  }
  // The host's latest write stands over one it held before; a debugger's leaves the host's to be taped.
  if (!recorded && (pending || !debuggerWrite)) line.release();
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
 * The host timestamp from `timestamp` on at which `mix` next samples a new time: where its clock
 * reaches the next boundary on its grid, running either way. `timestamp` itself with no grid, and
 * Infinity where its clock never gets there, as one standing still doesn't.
 */
export function nextFrameAt(mix: Any, timestamp: number): number {
  // No frame reaches a dropped mix.
  if (mix.dropped) return Number.POSITIVE_INFINITY;
  if (mix.grids === null && mix.clock.grids === null) return timestamp;
  const t = mix.time(timestamp);
  if (Number.isNaN(t)) return timestamp;
  const top = nextBoundary(mix, t, 1);
  if (top === t) return timestamp;
  const at = mix.transport.leaves(timestamp, top, nextBoundary(mix, t, -1));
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
 * cells they were counting. A grid that conflicts with the tape is dropped, and one held from a time
 * a drive ran back past waits for the clock to come to it again.
 */
export function commitGrids(t: Transport): void {
  if (t.replaying || t.callsAhead || t.drive !== null) return;
  t.gridsHeld = false;
  for (const [line, mix] of heldLines(t)) {
    const over = line.held as NonNullable<GridLine['held']>;
    if (t.now < over.at || (!over.debuggerWrite && muteHeldTape.get(t)?.())) {
      t.gridsHeld = true;
      continue;
    }
    line.release();
    writeGrid(t, over.grid, mix, over.origin, over.debuggerWrite ?? false, true);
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
