import type { Motions } from '../../values/motion/motions.js';
import { lit } from '../mix/signals/bound.js';
import { absent } from '../subject/numbers.js';
import type { Subject } from '../subject/subject.js';
import type { Voice } from '../voice/voice.js';
import { Flag, Hot } from './crowd/crowd.js';
import { reportedRow, unplace } from './crowd/rows.js';
import { settle } from './crowd/sample.js';
import { seatOf } from './crowd/seat.js';
import { type Lane, Per, type Positions, probedWeight, Row } from './lane.js';
import type { Lanes } from './lanes.js';
import { reach } from './meet.js';

// What the lanes are told of a voice, and report of one, installed on `Lanes` as methods: see the
// foot of `lanes.ts`.

/** A voice faded a subject out of itself alone: its lane lets the subject's position go. */
export function part<I, O>(this: Lanes<I, O>, id: number, slot: number): void {
  const lane = this.byId.get(id);
  if (lane !== undefined) {
    if (lane.positionOf(slot) < 0) return;
    if (lane.idle) reach(this, slot, -1);
    lane.remove(slot);
    return;
  }
  const s = this.seats.get(id);
  if (s !== undefined && s.crowd.list[s.row] === slot) unplace(this, s.crowd, s.row);
}

/**
 * A laned voice's weight for a subject at the last frame a probe read it from the lane; undefined
 * where the subject's record holds it instead, because its last probe took the general path or
 * the voice is not on a lane.
 */
export function weightOf<I, O>(this: Lanes<I, O>, id: number, slot: number): number | undefined {
  if (slot < 0) return undefined;
  const lane = this.byId.get(id);
  if (lane !== undefined) return this.reported(lane, slot);
  const s = this.seats.get(id);
  return s === undefined ? undefined : reportedRow(this, s.crowd, s.row, slot);
}

/** Whether the subject at `slot` was last probed from the lanes, without which `weightOf` has nothing for it. */
export function servedLast<I, O>(this: Lanes<I, O>, slot: number): boolean {
  const o = slot * Per.SLOT;
  return (this.per[o + Per.LANE_PROBE] as number) > (this.per[o + Per.GENERAL_PROBE] as number);
}

export function reported<I, O>(
  this: Lanes<I, O>,
  lane: Lane<I, O>,
  slot: number,
): number | undefined {
  const o = slot * Per.SLOT;
  const probe = this.per[o + Per.LANE_PROBE] as number;
  if (!(probe > (this.per[o + Per.GENERAL_PROBE] as number)) || !(probe > lane.made))
    return undefined;
  const p = lane.positionOf(slot);
  if (p < 0) return undefined;
  return probedWeight(lane.data, p * Row.STRIDE, this.per[o + Per.LANE_FILL] as number);
}

/** Whether the subject at `slot` reads some laned voice from the general path this fill. */
export function owes<I, O>(this: Lanes<I, O>, slot: number): boolean {
  return this.owed.owes(slot);
}

/** Whether the subject at `slot` reads laned voice `id` from the general path this fill. */
export function owesVoice<I, O>(this: Lanes<I, O>, slot: number, id: number): boolean {
  return this.owed.owesVoice(slot, id);
}

/** The weight the general path gave a voice the subject at `slot` owes, as `weightOf` reports. */
export function paid<I, O>(this: Lanes<I, O>, id: number, slot: number, w: number): void {
  const lane = this.byId.get(id);
  const p = lane === undefined ? -1 : lane.positionOf(slot);
  if (p < 0) return;
  (lane as Lane<I, O>).data[p * Row.STRIDE + Row.WEIGHT] = w;
  const b = (lane as Lane<I, O>).voice.bound;
  if (b !== null && w !== 0) lit(b, slot, this.fills);
}

/**
 * A laned voice's patch is about to change subject `s`'s stretch: a crowd copies it again at the
 * next fill, and a lane keeps the sample the old one gave.
 */
export function stretchChanged<I, O>(this: Lanes<I, O>, run: Motions<I>, s: number): void {
  for (const { crowd, row } of this.motionSeats.get(run) ?? []) {
    crowd.fix(row);
    crowd.restale(row, crowd.hot[row * crowd.stride + Hot.FLAGS] as number);
  }
  for (const lane of this.motionLanes.get(run) ?? []) {
    const q = lane.positionOfMotion(s);
    if (q >= 0) lane.fix(q);
  }
}

/**
 * A laned voice's patch gave up number `s`: whoever still plays its subject keeps on its record what
 * a probe read this frame, and asks the patch for a number again at the next fill, which starts the
 * subject afresh as the general path does. A fill already made this frame gave it the old run's value,
 * so it no longer stands.
 */
export function numberFreed<I, O>(this: Lanes<I, O>, run: Motions<I>, s: number): void {
  for (const { crowd, row } of this.motionSeats.get(run) ?? []) {
    if (crowd.data[row * Row.STRIDE + Row.MSLOT] !== s) continue;
    unsample(this, crowd, row);
    crowd.restale(row, crowd.hot[row * crowd.stride + Hot.FLAGS] as number);
  }
  for (const lane of this.motionLanes.get(run) ?? []) {
    const p = lane.positionOfMotion(s);
    if (p < 0) continue;
    lane.unnumber(p);
    unsample(this, lane, p);
  }
}

/**
 * A read from the lanes that threw never reached motion `s` of `run`, for `voice` or a later one: it
 * has no sample this frame, so the next read makes one.
 */
export function unsampled<I, O>(
  this: Lanes<I, O>,
  run: Motions<I>,
  s: number,
  voice: number,
): void {
  for (const { crowd, row } of this.motionSeats.get(run) ?? []) {
    const o = row * Row.STRIDE;
    if (crowd.data[o + Row.MSLOT] !== s || crowd.voiceAt(row).id < voice) continue;
    crowd.fix(row);
    crowd.data[o + Row.SAMPLED] = -1;
  }
  for (const lane of this.motionLanes.get(run) ?? []) {
    const p = lane.positionOfMotion(s);
    if (p < 0 || lane.voice.id < voice) continue;
    lane.fix(p);
    lane.data[p * Row.STRIDE + Row.SAMPLED] = -1;
  }
}

/** Settles position `p`'s last sample onto its record, then leaves it with no number and no sample. */
function unsample<I, O>(lanes: Lanes<I, O>, at: Positions<I, O>, p: number): void {
  settle(lanes, at, p, at.list[p] as number, at.records[p] as Subject<unknown>);
  const o = p * Row.STRIDE;
  at.data[o + Row.MSLOT] = -1;
  at.data[o + Row.SAMPLED] = -1;
  lanes.refill();
}

/**
 * A voice that kept one record for every subject keeps one each from now on: each of its lane's
 * positions takes the record `of` gives its subject.
 */
export function rerecord<I, O>(
  this: Lanes<I, O>,
  id: number,
  of: (subject: I, slot: number) => Subject<unknown>,
): void {
  const lane = this.byId.get(id);
  if (lane === undefined) return;
  for (let p = 0; p < lane.list.length; p++) {
    const slot = lane.list[p] as number;
    const subject = this.subjectAt(slot);
    if (subject !== absent) lane.records[p] = of(subject as I, slot);
  }
}

/** A voice's clock moved the `shown` of records it had already placed: copies them again. */
export function reshown<I, O>(this: Lanes<I, O>, id: number): void {
  const s = this.seats.get(id);
  if (s !== undefined) {
    const held = s.crowd.records[s.row];
    if (held !== undefined) s.crowd.data[s.row * Row.STRIDE + Row.SINCE] = held.shown;
  }
  const lane = this.byId.get(id);
  if (lane === undefined) return;
  lane.latestSince = Number.NEGATIVE_INFINITY;
  for (let q = 0; q < lane.list.length; q++) {
    const held = lane.records[q];
    if (held !== undefined) lane.data[q * Row.STRIDE + Row.SINCE] = held.shown;
    lane.noteSince(lane.data[q * Row.STRIDE + Row.SINCE] as number);
  }
}

/** Something on a voice changed: a crowd copies it again at the next fill. */
export function voiceChanged<I, O>(this: Lanes<I, O>, voice: Voice<I, O>): void {
  const s = seatOf(this, voice);
  if (s === null) return;
  const c = s.crowd;
  const f = s.row * c.stride + Hot.FLAGS;
  c.hot[f] = (c.hot[f] as number) | Flag.VOICE;
}
