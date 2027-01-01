import { calling, muteHeldTape, record, stampEntry } from '../history/tape/tape.js';
import { shows } from '../mix/each.js';
import type { Mixer } from '../mix/mixer.js';
import { refuseInAnyRead } from '../mix/refuse.js';
import { checkGrid, GridLine, type GridMark, nextBoundary } from './grid.js';
import { joinedHere } from './transport/joined.js';
import type { Transport } from './transport/transport.js';

type Any = Mixer<unknown, unknown>;

/** The ticker also samples paused, gridless mixes with live host input. */
export const tickerNext = Symbol();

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
  return (recorded ? line?.recordedAt(at) : line?.hostAt(at))?.grid ?? 0;
}

function futureSharedGrid(t: Transport, grid: number, joining: boolean): number | undefined {
  const retained = t.grids?.conflictAfter(t.now, grid);
  if (retained !== undefined || !joining) return retained;
  const tape = t.tape;
  if (tape === undefined) return;
  for (let i = tape.undoDepth(); ; i++) {
    const entry = stampEntry(t, tape, i);
    if (entry === undefined) break;
    if (entry.sharedGrids !== undefined)
      for (const next of entry.sharedGrids) if (next !== grid) return next;
  }
}

/** Whether a host write of any grid to this mix is free of shared-clock conflicts. */
export function canSetHostGrid(mix: Any): boolean {
  const t = mix.transport;
  return (
    !t.shared ||
    (gridForWrite(t.grids, t.now, false) === 0 && futureSharedGrid(t, 0, false) === undefined)
  );
}

/** The first incompatible grid at the other level, if any. */
function gridConflict(
  t: Transport,
  grid: number,
  mix: Any | null,
  shared: number,
  recorded: boolean,
  debuggerWrite = false,
  joining = false,
): Error | undefined {
  if (mix !== null) {
    if (shared > 0 && shared !== grid) return conflict(mix, grid, shared);
    if (!recorded && !debuggerWrite) {
      const next = futureSharedGrid(t, grid, joining);
      if (next !== undefined) return conflict(mix, grid, next);
    }
  } else if (grid > 0) {
    for (const member of t.members) {
      if (recorded && !joinedHere(t, member)) continue;
      const own = debuggerWrite
        ? (member.grids?.at(t.now).grid ?? 0)
        : gridForWrite(member.grids, t.now, recorded);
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
  const shared = gridForWrite(t.grids, t.now, t.replaying || t.projecting);
  const incompatible = gridConflict(t, grid, mix, shared, t.replaying || t.projecting, false, true);
  if (incompatible) throw incompatible;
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
  const shared =
    mix === null ? 0 : debuggerWrite ? sharedGrid(t) : gridForWrite(t.grids, at, recorded);
  const incompatible = gridConflict(t, grid, mix, shared, recorded, debuggerWrite);
  if (incompatible) throw incompatible;
  let line: GridLine;
  let reached: readonly Any[];
  if (mix === null) {
    // The stages of a read ahead share one line, and an earlier one is still to sample by it as it was.
    t.grids = (t.projecting ? t.grids?.copy() : t.grids) ?? new GridLine(0);
    line = t.grids;
    reached = t.members;
  } else {
    mix.grids ??= new GridLine(0);
    line = mix.grids;
    reached = [mix];
  }
  let changed = false;
  if (debuggerWrite) {
    line.debug(grid, at, t.seq, origin ?? (Number.isNaN(at) ? 0 : at));
  } else {
    let cleared = false;
    if (!recorded) {
      cleared = line.clearDebug();
      if (mix === null)
        for (const member of reached) if (member.grids?.clearDebug()) cleared = true;
    }
    const was = recorded ? line.recordedAt(at) : line.hostAt(at);
    const unchanged =
      was === (recorded ? line.made : line.hostCurrent) &&
      was.grid === grid &&
      (grid === 0 || (origin ?? (Number.isNaN(at) ? 0 : at)) === was.origin);
    if (unchanged && !cleared) return;
    if (!unchanged && !recorded && (t.callsAhead || t.drive !== null)) {
      line.hold(grid, at, t.seq, origin ?? at);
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
    if (!unchanged) {
      if (!recorded) line.release();
      line.set(grid, at, t.seq, origin, t.history === undefined);
      changed = true;
    }
  }
  t.hushed++;
  try {
    for (const m of reached) m.stir();
    if (changed && !t.projecting && mix === null) {
      const entry = record(t, 'grid', (stage) => stage.transport(t).setGrid(grid, null, origin));
      if (grid > 0) {
        const group = calling.get(t);
        if (group !== undefined && t.tape !== undefined) {
          group.sharedGrids ??= new Set();
          // Two different intervals already conflict with every possible member interval.
          if (group.sharedGrids.size < 2) group.sharedGrids.add(grid);
        } else if (entry !== undefined) entry.sharedGrids = new Set([grid]);
      }
    } else if (changed && !t.projecting && mix !== null)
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
 * reaches the next boundary on its grid, running either way, or where a recorded call plays again,
 * which may set a grid or a rate, or cue or drop a voice inside a cell. `timestamp` itself with no
 * grid, and Infinity where its clock never gets there, as one standing still doesn't.
 */
export function nextFrameAt(mix: Any, timestamp: number, hostFrames = false): number {
  // No frame reaches a dropped mix.
  if (mix.dropped) return Number.POSITIVE_INFINITY;
  const t = mix.transport;
  const held = t.debug?.held;
  const line = held?.lineAt(timestamp) ?? timestamp;
  const at = needsVisit(mix, line, hostFrames)
    ? line
    : byReplay(t, nextStepAt(t, mix.grids, line, hostFrames), line);
  return held?.deadline(at, line, timestamp) ?? at;
}

/** `at`, or the host timestamp from `timestamp` on at which `t` plays a recorded call again if sooner. */
function byReplay(t: Transport, at: number, timestamp: number): number {
  if (!(at > timestamp)) return at;
  const due = t.replaysAt;
  return due < at ? Math.max(due, timestamp) : at;
}

/**
 * `nextFrameAt`, by the grid settings already made alone: `t`'s, and those of a mix on it, `own`,
 * null for one with none or for the transport by itself.
 */
function nextStepAt(
  t: Transport,
  own: GridLine | null,
  timestamp: number,
  hostFrames: boolean,
): number {
  const shared = t.grids;
  // The first sync samples a new time whenever it comes.
  if (Number.isNaN(t.now)) return timestamp;
  if (own === null && shared === null) return hostFrames ? timestamp : t.nextGridless(timestamp);
  const now = t.time(timestamp);
  const top = nextBoundary(shared, own, now, 1);
  if (top === now) return hostFrames ? timestamp : t.nextGridless(timestamp);
  const at = t.leaves(timestamp, top, nextBoundary(shared, own, now, -1));
  return at < timestamp ? timestamp : at;
}

/**
 * `nextFrameAt` for every mix on a transport: the soonest any of them needs, one at rest needing
 * none while another does. With no mix, the transport's own clock on its own grid.
 */
export function nextFrameOn(t: Transport, timestamp: number, hostFrames = false): number {
  const held = t.debug?.held;
  const line = held?.lineAt(timestamp) ?? timestamp;
  const at = nextTransportStep(t, line, hostFrames);
  return held?.deadline(at, line, timestamp) ?? at;
}

function needsVisit(mix: Any, timestamp: number, hostFrames: boolean): boolean {
  return mix.moveOwed || (hostFrames && mix.grid > 0 && shows(mix, mix.clock.time(timestamp)));
}

function nextTransportStep(t: Transport, timestamp: number, hostFrames: boolean): number {
  if (t.members.length === 0)
    return byReplay(t, nextStepAt(t, null, timestamp, hostFrames), timestamp);
  let next = Number.POSITIVE_INFINITY;
  let resting = Number.POSITIVE_INFINITY;
  let awake = false;
  for (const m of t.members) {
    if (needsVisit(m, timestamp, hostFrames)) return timestamp;
    const at = nextStepAt(t, m.grids, timestamp, hostFrames);
    // Whether it rests matters only where it would be the soonest. Not `inert`, which puts it to sleep.
    if (awake && !(at < next)) continue;
    if (!m.stirred && m.restful()) resting = Math.min(resting, at);
    else {
      awake = true;
      next = at;
    }
  }
  return byReplay(t, awake ? next : resting, timestamp);
}

/** The setting held on `line` that is to be made for real now: a debugger's hold keeps the host's back. */
function dueOn(t: Transport, line: GridLine | null): GridMark | null {
  const over = line?.held ?? null;
  if (over === null || t.now < over.at) return null;
  return muteHeldTape.get(t)?.() ? null : over;
}

/** Decide which held grids survive before any hold is released or recorded. */
function promotionOn(t: Transport, shared: GridMark | null, mine: [Any, GridMark][]) {
  const was = gridForWrite(t.grids, t.now, true);
  const requested = shared?.grid ?? was;
  const sharedDue = shared !== null;
  const fits = (grid: number) => requested === 0 || grid === requested || (grid === 0 && sharedDue);
  if (
    shared !== null &&
    requested > 0 &&
    t.members.some((mix) => {
      if (!joinedHere(t, mix)) return false;
      const hold = dueOn(t, mix.grids);
      if (hold !== null && fits(hold.grid)) return false;
      const own = gridForWrite(mix.grids, t.now, true);
      return own > 0 && own !== requested;
    })
  )
    shared = null;
  const kept = mine.filter(([, { grid }]) =>
    shared === null && sharedDue ? grid === was : fits(grid),
  );
  return { shared, kept, was };
}

/**
 * Once no recorded call lies ahead, makes the grids the host set over the tape's for real, on the
 * cells they were counting. A conflict with a recorded grid none of the holds replaces drops the
 * hold. A hold from a time a drive ran back past waits for the clock to come to it again.
 */
export function commitGrids(t: Transport): void {
  if (t.replaying || t.callsAhead || t.drive !== null) return;
  const mine: [Any, GridMark][] = [];
  t.gridsHeld = false;
  const due = dueOn(t, t.grids);
  if (due === null) t.gridsHeld = (t.grids?.held ?? null) !== null;
  for (const m of t.members) {
    const over = dueOn(t, m.grids);
    if (over !== null) mine.push([m, over]);
    else if (m.grids?.held) t.gridsHeld = true;
  }
  // A dropped mix keeps the grid it was dropped with, which a drive back brings it back on.
  for (const d of t.dropped) if (d.mix.returnGrids?.held) t.gridsHeld = true;
  if (due === null && mine.length === 0) return;
  const { shared, kept, was } = promotionOn(t, due, mine);
  t.hushed++;
  try {
    if (due !== null) {
      // Earlier stages of a projection can still read the hold on this line.
      if (t.projecting) t.grids = t.grids?.copy() ?? null;
      t.grids?.release();
      for (const m of t.members) m.stir();
    }
    for (const [m] of mine) {
      m.grids?.release();
      m.stir();
    }
    // Each is a call of its own on the tape, checked again as it replays, so the transport's old grid
    // goes off before a mix's changes under it, and its new one on after.
    if (shared !== null) {
      const { grid } = shared;
      if (grid === 0 || (was > 0 && kept.some(([, o]) => o.grid !== was)))
        promote(t, 0, null, shared);
    }
    for (const [m, over] of kept) promote(t, over.grid, m, over);
    if (shared !== null && shared.grid > 0) promote(t, shared.grid, null, shared);
  } finally {
    t.unhush();
  }
}

/** Makes a grid for real that `over` held, on its cells. */
function promote(t: Transport, grid: number, mix: Any | null, over: GridMark): void {
  writeGrid(t, grid, mix, over.origin, false, true);
}

/** A seek the host made drops the grids set over the tape's: the ones recorded there stand. */
export function dropGrids(t: Transport): void {
  t.gridsHeld = false;
  if (dropGrid(t.grids)) for (const m of t.members) m.stir();
  for (const m of t.members) if (dropGrid(m.grids)) m.stir();
  // The seek may bring one of these back. One it leaves off still reads by the grid it stopped on.
  for (const d of t.dropped) dropGrid(d.mix.returnGrids);
}

function dropGrid(line: GridLine | null): boolean {
  if (line === null) return false;
  const edited = line.clearDebug();
  return line.release() !== null || edited;
}
