import { seekNotice } from '../../history/seek/entry.js';
import { preparedFloor } from '../../history/unpage.js';
import { moveEach } from '../../mix/each.js';
import type { Mixer } from '../../mix/mixer.js';
import { nextFrame, waits } from '../../mix/move.js';
import {
  type Clock,
  clampTime,
  crossingWith,
  elapsedWith,
  ended,
  rateWith,
  rebaseWith,
  retime,
  reversed,
  timeWith,
} from '../clock.js';
import { heldHost } from './drive-host.js';
import type { Transport } from './transport.js';

/** The drive a transport runs under while the host runs it by a rate below 0: see `Transport.drive`. */
export interface Drive {
  clock: Clock;
  wall: number;
  /** Host time `u` when the drive began, where `wall` read 0. */
  u: number;
}

/**
 * A sync under `drive`: seeks to where its clock reads, held at the earliest moment history
 * reaches. Once the clock runs forward at a steady rate with no recorded call left ahead, the
 * drive ends there and that rate becomes the mix's own, so syncs play on live.
 */
export function driven(transport: Transport, timestamp: number): void {
  const drive = transport.drive as Drive;
  const from = drive.wall;
  if (!transport.rebasing && !Number.isNaN(transport.last))
    drive.wall += timestamp - transport.last;
  transport.rebasing = false;
  transport.last = timestamp;
  transport.woken = false;
  const clock = drive.clock;
  let t = clampTime(elapsedWith(clock, drive.wall));
  const floor = driveFloor(transport);
  // A reverse crossing can stop the drive before an upswing returns above the floor.
  if (t < floor || floorCrossing(clock, from, floor) <= drive.wall) {
    t = floor;
    drive.clock = { anchorNow: drive.wall, anchorElapsed: floor, rate: 0, ramp: null };
  }
  if (t !== transport.now) {
    let tell: () => void;
    transport.driving = true;
    try {
      tell = seekNotice(transport, t);
    } finally {
      transport.driving = false;
    }
    tell();
    if (transport.drive !== drive) return;
  } else {
    // Held where it stands, a call the host made since the last frame begins a new one, numbered
    // so a seek back finds the frame before it as it showed, and so does a start host time reached.
    // Ticking every sync would grow the frame records without end while it stays held.
    const host = heldHost(drive);
    if (transport.members.some((m) => m.stirred || pinReached(m, host))) {
      transport.tick(t);
      moveEach(transport.members, t, waits);
    }
    for (const m of transport.members) {
      m.frame = nextFrame();
      m.lanes?.refill();
    }
  }
  const c = drive.clock;
  const steady = ended(c, drive.wall);
  const rate = rateWith(c, drive.wall);
  if (steady && rate >= 0 && !transport.callsAhead) {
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
}

/** Whether a pending voice of `mix` waits on a host time `host` has reached. */
function pinReached<I, O>(mix: Mixer<I, O>, host: number): boolean {
  if (mix.pins === null) return false;
  for (const [voice, u] of mix.pins) if (voice.state === 'pending' && u <= host) return true;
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
    drive = { clock, wall: 0, u: transport.u };
    transport.drive = drive;
  }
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

/** The earliest mix time a drive runs back to: where history reaches, held there. */
export function driveFloor(transport: Transport): number {
  const first =
    transport.pager === null ? (transport.frames.first?.at ?? transport.born) : transport.born;
  return Math.max(transport.born, Math.min(transport.floor, preparedFloor(transport)), first);
}

/** The host timestamp at which a drive's clock reads mix time `time`. */
export function drivenWhen(transport: Transport, drive: Drive, time: number): number {
  // The drive stops at its floor, so it never reads a time behind it.
  const floor = driveFloor(transport);
  if (time < floor) return Number.POSITIVE_INFINITY;
  const c = { ...drive.clock };
  rebaseWith(c, drive.wall);
  // Behind, the clock is read as its mirror, which runs forward wherever it runs back.
  const at = time < c.anchorElapsed ? timeWith(reversed(c), -time) : timeWith(c, time);
  if (at > floorCrossing(c, drive.wall, floor)) return Number.POSITIVE_INFINITY;
  return at + transport.last - drive.wall;
}

/** The first downward arrival at the history floor at or after `from`. */
export function floorCrossing(clock: Clock, from: number, floor: number): number {
  const c = { ...clock };
  rebaseWith(c, from);
  return c.anchorElapsed < floor ? from : crossingWith(c, floor, -1);
}
