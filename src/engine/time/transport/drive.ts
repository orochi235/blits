import { seek } from '../../history/seek/entry.js';
import { moveEach } from '../../mix/each.js';
import { nextFrame, waits } from '../../mix/move.js';
import {
  type Clock,
  clampTime,
  elapsedWith,
  ended,
  rateWith,
  rebaseWith,
  retime,
  timeWith,
} from '../clock.js';
import type { Transport } from './transport.js';

/** The drive a transport runs under while the host runs it by a rate below 0: see `Transport.drive`. */
export interface Drive {
  clock: Clock;
  wall: number;
}

/**
 * A sync under `drive`: seeks to where its clock reads, held at the earliest moment history
 * reaches. Once the clock runs forward at a steady rate with no recorded call left ahead, the
 * drive ends there and that rate becomes the mix's own, so syncs play on live.
 */
export function driven(transport: Transport, timestamp: number): void {
  const drive = transport.drive as Drive;
  if (!transport.rebasing && !Number.isNaN(transport.last))
    drive.wall += timestamp - transport.last;
  transport.rebasing = false;
  transport.last = timestamp;
  transport.woken = false;
  const clock = drive.clock;
  let t = clampTime(elapsedWith(clock, drive.wall));
  const floor = driveFloor(transport);
  // Run back onto it, the drive stops there, as one crossing it does.
  if (t < floor || (t === floor && rateWith(clock, drive.wall) < 0)) {
    t = floor;
    drive.clock = { anchorNow: drive.wall, anchorElapsed: floor, rate: 0, ramp: null };
  }
  if (t !== transport.now) {
    transport.driving = true;
    try {
      seek(transport, t);
    } finally {
      transport.driving = false;
    }
  } else {
    // Held where it stands, a call the host made since the last frame begins a new one, numbered
    // so a seek back finds the frame before it as it showed. Ticking every sync would grow the
    // frame records without end while it stays held.
    if (transport.members.some((m) => m.stirred)) {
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
    // Its syncs moved the clock by seeks, if at all, so the host reads on from where it stands now.
    transport.offset = transport.last - transport.u;
    // A ramp the mix's own clock has under way would carry on from here, so it is replaced too.
    if (rate !== transport.pacedRate || (transport.pace?.rampAt(transport.u) ?? null) !== null)
      transport.rampPaced(rate, 0);
  }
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
    drive = { clock, wall: 0 };
    transport.drive = drive;
  }
  retime(drive.clock, drive.wall, rate, over);
  for (const m of transport.members) m.stir();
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
  return Math.max(transport.born, transport.floor, first);
}

/** The host timestamp at which a drive's clock reads mix time `time`. */
export function drivenWhen(transport: Transport, drive: Drive, time: number): number {
  // The drive stops at its floor, so it never reads a time behind it.
  if (time < driveFloor(transport)) return Number.POSITIVE_INFINITY;
  const c = { ...drive.clock };
  rebaseWith(c, drive.wall);
  // Behind, the clock is read as its mirror, which runs forward wherever it runs back.
  const at = time < c.anchorElapsed ? timeWith(mirror(c), -time) : timeWith(c, time);
  return at + transport.last - drive.wall;
}

/** A clock reading the negative of `c` at every moment. */
function mirror(c: Clock): Clock {
  const r = c.ramp;
  return {
    anchorNow: c.anchorNow,
    anchorElapsed: -c.anchorElapsed,
    rate: -c.rate,
    ramp: r === null ? null : { from: -r.from, to: -r.to, over: r.over },
  };
}
