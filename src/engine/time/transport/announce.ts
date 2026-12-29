import { record } from '../../history/tape/tape.js';
import { customMarksOf, markOf, voiceMarks } from '../../marks/marks.js';
import { startOf } from '../place.js';
import { begunOffset, type Drive, readDriven } from './drive.js';
import { markAt } from './pace.js';
import type { Transport } from './transport.js';

/**
 * A mark the host announced on a score: `at` in host time, so the rate never moves one, and NaN
 * until the next sync for one announced as now before any sync.
 */
export interface Announced {
  name: string;
  score: string | undefined;
  tags: readonly string[];
  at: number;
  /** A drive's starting host coordinate, for calls made on its own host-time run. */
  driveStart?: number;
  /** The pace coordinate anchor placement used when the mark was announced on a drive. */
  placeAt?: number;
  /** The mix reading where this announcement passed on a drive. */
  playedAt?: number;
  order: number;
  /** The frame it was announced in, for a read back to know what was known. */
  seq: number;
  /** The slot of the mix that announced it, -1 for the transport; only it sees an unnamed score. */
  slot: number;
  /** That mix's name, for `Marked.mix`. */
  mix: string | undefined;
  /**
   * Its mix time, fixed when a store takes the clocks before it out of memory, which reading `at`
   * through the clocks left would misplace: see `markAt`. Unset for one announced behind the clocks
   * memory still had, which reads by the oldest held until they are loaded back.
   */
  t?: number;
}

/** Puts a mark on a score: one the transport announced, or a mix on it, `slot`. */
export function announce(
  transport: Transport,
  name: string,
  opts: { at?: number; score?: string; tags?: readonly string[] },
  slot: number,
  mix: string | undefined,
): void {
  const { at: given, score, tags = [] } = opts;
  const { drive } = transport;
  const offset = begunOffset(transport);
  const at =
    given === undefined ? (drive === null ? transport.u : drive.u + drive.wall) : given - offset;
  const placeAt =
    given === undefined
      ? transport.u
      : given - (given > transport.last ? offset : transport.offset);
  const playedAt =
    drive === null || at < drive.u || at > drive.u + drive.wall
      ? undefined
      : given === undefined
        ? transport.now
        : readDriven(drive, at - drive.u);
  const mark: Announced = {
    name,
    score,
    tags,
    at,
    ...(drive === null ? {} : { driveStart: drive.u, placeAt }),
    ...(playedAt === undefined ? {} : { playedAt }),
    order: transport.takeId(),
    seq: transport.seq,
    slot,
    mix,
  };
  transport.pager?.withdrawn.delete(mark.order);
  transport.announced.push(mark);
  transport.settle();
  transport.hushed++;
  try {
    // Only a booker, or a voice yet to be placed, does anything at a mark.
    for (const m of transport.members) if (m.bookers !== null || m.anchored > 0) m.stir();
    const recorded = { ...mark };
    record(transport, 'announce', (stage) => {
      const to = stage.transport(transport);
      if (to.pager?.withdrawn.get(mark.order) === to.seq) to.pager.withdrawn.delete(mark.order);
      if (mark.driveStart === undefined || !to.announced.some((a) => a.order === mark.order))
        to.announced.push({ ...recorded, seq: to.seq });
    });
  } finally {
    transport.unhush();
  }
}

/**
 * Unfixes the marks still ahead of host time `u`, where a seek or a read back lands: they are read
 * through the clocks in force there, not those a store fixed them by later. By host time, since a
 * clock run backward can read an earlier mix time at a mark still ahead.
 */
export function unfixAhead(marks: readonly Announced[], u: number, driving = false): void {
  for (const a of marks) {
    if (a.t !== undefined && (a.placeAt ?? a.at) > u) a.t = undefined;
    if (!driving && a.playedAt !== undefined && a.at > u) a.playedAt = undefined;
  }
}

/** A call made on the current drive's host clock survives its internal mix-time seeks. */
export function announcedOnDrive(a: Announced, drive: Drive | null): boolean {
  return drive !== null && a.driveStart === drive.u;
}

/** Preserve the readings from the drive once, before its host interval becomes a pace hold. */
export function landDriveAnnouncements(marks: readonly Announced[], drive: Drive): void {
  const through = drive.u + drive.wall;
  for (const a of marks)
    if (a.playedAt === undefined && a.at >= drive.u && a.at <= through)
      a.playedAt = readDriven(drive, a.at - drive.u);
}

/** Lands marks announced as now before the first sync. */
export function stampAnnounced(transport: Transport): void {
  for (const a of transport.announced) if (Number.isNaN(a.at)) a.at = transport.u;
}

/** The finite booking window and the host time and order seen by every unlimited booker. */
export function bookingWindow(transport: Transport): {
  from: number;
  through: number;
  before: number;
} {
  let late = 0;
  let through = Infinity;
  let before = Infinity;
  for (const mix of transport.members) {
    if (mix.bookers === null) continue;
    for (const booker of mix.bookers) {
      if (booker.late === Infinity) {
        through = Math.min(through, booker.scannedThroughTime);
        before = Math.min(before, booker.scannedBeforeOrder);
      } else if (booker.late > late) late = booker.late;
    }
  }
  return { from: transport.u - late, through, before };
}

/**
 * Once no anchors are left to place, releases announcements outside history and booking windows. Without
 * history they go by host time, which only rises, where a clock alone can run back.
 */
export function landAnnounced(transport: Transport, now: number, asking: number): void {
  if (transport.announced.length === 0) return;
  stampAnnounced(transport);
  const { from, through, before } = bookingWindow(transport);
  const { pace, u, history } = transport;
  if (history === undefined) {
    transport.announced = transport.announced.filter((a) => {
      if (a.at >= from || a.at > through || a.order >= before) return true;
      if (!(asking < now)) return false;
      const at = markAt(pace, a, u);
      // Marks on the held clock itself age by host time, even when a grid samples behind it.
      return at >= asking && at < now;
    });
    return;
  }
  const reach = transport.pager === null ? asking - history.ms : Number.NEGATIVE_INFINITY;
  const limit = from === u ? reach : Math.min(reach, pace === null ? from : pace.reading(from));
  transport.announced = transport.announced.filter(
    (a) => markAt(pace, a, u) >= limit || a.at > through || a.order >= before,
  );
}

/** What a clock change without history keeps of a mix's earlier clocks. */
export interface Marked {
  /** Every clock from the one in force at this host time on: now, or as far back as a booker reads. */
  from: number;
  /** Mix times of voices' marks still listed that an earlier clock may have read, each keeping it. */
  times: number[];
  /** Host times of announced marks before `from`, each keeping the clock in force there. */
  hosts: number[];
}

/**
 * The marks a clock change keeps the clocks for without history, so they keep their host times:
 * those of a voice still in a mix on `transport`, and those announced on it.
 */
export function keptMarks(transport: Transport): Marked {
  const { from } = bookingWindow(transport);
  const pace = transport.pace;
  // A clock that ran back can have read a time later than this before it.
  const until =
    pace === null ? from : pace.forward() ? pace.reading(from) : Number.POSITIVE_INFINITY;
  const times: number[] = [];
  for (const m of transport.members)
    for (const v of m.cued) {
      if (v.state === 'done' || !(startOf(v) <= until)) continue;
      for (const mark of voiceMarks) behind(markOf(m, v, mark), until, times);
      for (const mark of customMarksOf(v)) behind(markOf(m, v, mark), until, times);
    }
  const hosts: number[] = [];
  for (const a of transport.announced) if (a.t === undefined && a.at < from) hosts.push(a.at);
  return { from, times, hosts };
}

function behind(t: number | undefined, until: number, out: number[]): void {
  if (t !== undefined && t <= until) out.push(t);
}
