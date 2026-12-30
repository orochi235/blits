import { seekUntold } from '../../history/seek/entry.js';
import { nextStamp, replay } from '../../history/tape/tape.js';
import { preparedFloor } from '../../history/unpage.js';
import { moveEach } from '../../mix/each.js';
import type { Mixer } from '../../mix/mixer.js';
import { nextFrame, waits } from '../../mix/move.js';
import { timeRounding } from '../../trace/trace-time.js';
import { type Clock, clampTime, elapsedWith, ended, rateWith, retime } from '../clock.js';
import { crossingFrom, nextRead, runsThrough } from '../map.js';
import { misplaced } from '../place.js';
import { landDriveAnnouncements } from './announce.js';
import { heldHost } from './drive-host.js';
import type { Pace } from './pace.js';
import { jumpFrom, type Stamp } from './stamps.js';
import type { Transport } from './transport.js';

/** The drive a transport runs under while the host runs it by a rate below 0: see `Transport.drive`. */
export interface Drive {
  clock: Clock;
  wall: number;
  /** Host time `u` when the drive began, where `wall` read 0. */
  u: number;
  /** The mix's own pace as the drive began: seeks under the drive cut the live one back. */
  readonly pace: Pace | null;
  /** The clocks it ran before `clock`, oldest first, each until the `wall` the next is anchored at. */
  readonly ran: Clock[];
  /** On a dropped mix's stopped copy, the earliest time it would have run back to: see `driveFloor`. */
  readonly floor?: number;
}

/** A host action's position on a drive, independent of the pace position it winds back. */
export interface DrivePoint {
  readonly origin: number;
  readonly wall: number;
}

export function drivePoint(drive: Drive | null): DrivePoint | undefined {
  return drive === null ? undefined : { origin: drive.u, wall: drive.wall };
}

/** A drive beginning now, on `clock`, whose `wall` starts at 0. */
export function driveOn(transport: Transport, clock: Clock): Drive {
  const pace = transport.pace?.until(Number.POSITIVE_INFINITY) ?? null;
  return { clock, wall: 0, u: transport.u, pace, ran: [] };
}

/** Logs the clock `drive` ran until now, which is about to change or be replaced. */
export function logRun(drive: Drive): void {
  if (drive.clock.anchorNow < drive.wall) drive.ran.push({ ...drive.clock });
}

/**
 * The offset between the host's timestamps and host time `u` as they stood before a drive under way
 * began, a rebase since counted in, and will again once it ends: its seeks move `offset` off it.
 */
export function begunOffset({ drive, last, offset }: Transport): number {
  return drive === null ? offset : last - drive.wall - drive.u;
}

/** Fix a host timestamp on the host clock that will reach it. */
export function hostTime(t: Transport, timestamp: number): number {
  return timestamp - (timestamp > t.last ? begunOffset(t) : t.offset);
}

/** What `drive` read at `wall`: by the clock it ran on then. */
export function readDriven({ ran, clock }: Drive, wall: number): number {
  let c = clock;
  for (let i = ran.length - 1; i >= 0 && c.anchorNow > wall; i--) c = ran[i] as Clock;
  return clampTime(elapsedWith(c, wall));
}

/** The `wall` at which `drive` first read mix time `time` or later; Infinity where it has yet to. */
export function firstDriven(drive: Drive, time: number, after?: number): number {
  const { ran, clock, wall } = drive;
  for (let i = 0; i <= ran.length; i++) {
    const c = ran[i] ?? clock;
    const until = i === ran.length ? wall : (ran[i + 1] ?? clock).anchorNow;
    const from = Math.max(c.anchorNow, after ?? c.anchorNow);
    if (from > until) continue;
    // Without an action boundary, a seek the host made can jump over the mark.
    if (after === undefined && time <= c.anchorElapsed) return from;
    const at = after === undefined ? runsThrough(c, time, 1) : nextRead(c, from, time);
    // Infinite where this clock never reads it, which rounding would let through.
    if (at <= until || (Number.isFinite(at) && at <= until + timeRounding(at, until)))
      return Math.min(at, until);
  }
  return Number.POSITIVE_INFINITY;
}

/** The held host time at which a call at the drive's current position can be replayed. */
export function heldCallAt(stamp: Stamp, now: number): number {
  return stamp.at === now ? jumpFrom(stamp) + (stamp.rebaseGap ?? 0) : Number.POSITIVE_INFINITY;
}

function replayHeld(transport: Transport, host: number): void {
  if (Number.isNaN(host)) return;
  const next = nextStamp(transport);
  const now = transport.now;
  if (next !== undefined && heldCallAt(next, now) <= host)
    replay(transport, (stamp) => heldCallAt(stamp, now) <= host);
}

/**
 * A sync under `drive`: seeks to where its clock reads, held at the earliest moment history
 * reaches. Once the clock runs forward at a steady rate with no recorded call left ahead, the
 * drive ends there and that rate becomes the mix's own, so syncs play on live.
 */
export function driven(
  transport: Transport,
  timestamp: number,
  members: readonly Mixer<unknown, unknown>[],
): void {
  const drive = transport.drive as Drive;
  const from = drive.wall;
  if (!transport.rebasing && !Number.isNaN(transport.last))
    drive.wall += timestamp - transport.last;
  transport.rebasing = false;
  transport.groupedRebase = false;
  transport.last = timestamp;
  transport.woken = false;
  const clock = drive.clock;
  let t = clampTime(elapsedWith(clock, drive.wall));
  const floor = historyFloor(transport);
  // A reverse crossing can stop the drive before an upswing returns above the floor.
  const stop = floorCrossing(clock, from, floor);
  if (t < floor || stop <= drive.wall) {
    t = floor;
    logRun(drive);
    // From where it got there, so the log has none of an upswing it never made.
    const anchorNow = Math.min(stop, drive.wall);
    drive.clock = { anchorNow, anchorElapsed: floor, rate: 0, ramp: null, lastWay: -1 };
  }
  const before = transport.now;
  const generation = transport.seeks + (t === before ? 0 : 1);
  if (t !== before) {
    let tell: () => void;
    transport.driving = true;
    try {
      tell = seekUntold(transport, t);
    } finally {
      transport.driving = false;
    }
    if (!Number.isNaN(before) && transport.now > before) transport.played(before, members);
    tell();
    if (transport.drive !== drive || transport.seeks !== generation) {
      placeDue(transport, transport.drive === null ? transport.u : heldHost(transport.drive));
      return;
    }
  }
  replayHeld(transport, heldHost(drive));
  const c = drive.clock;
  const steady = ended(c, drive.wall);
  const rate = rateWith(c, drive.wall);
  if (steady && rate >= 0 && !transport.callsAhead) {
    landDriveAnnouncements(transport.announced, drive);
    transport.drive = null;
    // Host time went on under the drive while its seeks set `u` back; it resumes where host time
    // stands, the clock held across the gap, so a start pinned to host time lands on time.
    const from = transport.u;
    const host = drive.u + drive.wall;
    if (host > from) {
      transport.u = host;
      transport.fix(transport.now, from);
    }
    transport.offset = transport.last - transport.u;
    // A ramp the mix's own clock has under way would carry on from here, so it is replaced too.
    if (rate !== transport.pacedRate || (transport.pace?.rampAt(transport.u) ?? null) !== null)
      transport.rampPaced(rate, 0);
  }
  // Held where it stood, only an edge host time reached since the last sync is due; one that moved can
  // have come to an earlier edge.
  if (transport.drive === null) placeDue(transport, transport.u);
  else placeDue(transport, heldHost(drive), t === before ? drive.u + from : undefined);
  if (t === before)
    for (const m of transport.members) {
      m.frame = nextFrame();
      m.lanes?.refill();
    }
}

/** Places a held or handed-off clock's due work at the clock's current landing. */
function placeDue(transport: Transport, host: number, from?: number): void {
  if (Number.isNaN(host) || !heldNeedsFrame(transport, host, from)) return;
  transport.tick(transport.now);
  moveEach(transport.members, transport.now, waits);
}

/** Whether a sync at a held time has something to land. */
export function heldNeedsFrame(transport: Transport, host: number, from = -Infinity): boolean {
  return transport.members.some((m) => m.stirred || misplaced(m) || edgeReached(m, host, from));
}

/**
 * Whether host time has reached an edge a voice of `mix` waits on: a pending start, or an out still to
 * come. An anchored edge at or before `from` was landed by an earlier sync, so it asks for no frame.
 */
function edgeReached<I, O>(mix: Mixer<I, O>, host: number, from: number): boolean {
  if (mix.pins === null) return false;
  for (const voice of mix.pins.keys()) {
    if (voice.state === 'pending') {
      const start = voice.hostStart ?? voice.pinned;
      if (start <= host && (voice.hostStart === undefined || start > from)) return true;
    }
    const out = voice.hostOut;
    if (
      out !== undefined &&
      out > from &&
      out <= host &&
      !voice.outSet &&
      voice.state !== 'fading' &&
      voice.state !== 'done'
    )
      return true;
  }
  return false;
}

/** Runs the mix by `drive` from now, at `rate`, reached over `over` host ms. */
export function steer(transport: Transport, rate: number, over: number): void {
  steerable(transport, rate);
  let drive = transport.drive;
  if (drive === null) {
    const clock = {
      anchorNow: 0,
      anchorElapsed: transport.now,
      rate: transport.pacedRate,
      ramp: null,
    };
    drive = driveOn(transport, clock);
    transport.drive = drive;
  }
  logRun(drive);
  retime(drive.clock, drive.wall, rate, over);
  for (const m of [...transport.members]) if (!m.dropped) m.stir();
  transport.woke();
}

/** Throws where `rate` below 0 cannot run the transport back. */
export function steerable(transport: Transport, rate: number): void {
  if (transport.history === undefined || transport.tape === undefined)
    throw new RangeError(
      `blits: a mix's rate goes below 0 only under history with a tape, since running back replays what it showed; ${rate} was given`,
    );
  if (Number.isNaN(transport.now))
    throw new Error('blits: a mix that has never synced has nothing to run back through');
}

/**
 * The earliest mix time a drive runs back to: where history reaches, held there. A dropped mix's
 * stopped clock, which keeps no history, has it as it was at the drop.
 */
export function driveFloor(transport: Transport): number {
  return transport.drive?.floor ?? historyFloor(transport);
}

function historyFloor(transport: Transport): number {
  const first =
    transport.pager === null ? (transport.frames.first?.at ?? transport.born) : transport.born;
  return Math.max(transport.born, Math.min(transport.floor, preparedFloor(transport)), first);
}

/** The host timestamp at which a drive's clock reads mix time `time`, the drive stopping at `floor`. */
export function drivenWhen(
  transport: Transport,
  drive: Drive,
  time: number,
  floor = driveFloor(transport),
): number {
  // The drive stops at its floor, so it never reads a time behind it.
  if (time < floor) return Number.POSITIVE_INFINITY;
  const at = nextRead(drive.clock, drive.wall, time);
  if (at > floorCrossing(drive.clock, drive.wall, floor)) return Number.POSITIVE_INFINITY;
  return at + transport.last - drive.wall;
}

/** The first downward arrival at the history floor at or after `from`. */
export function floorCrossing(clock: Clock, from: number, floor: number): number {
  return elapsedWith(clock, from) < floor ? from : crossingFrom(clock, from, floor, -1);
}
