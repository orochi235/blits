import { rested } from '../../../values/geometry/turns.js';
import { AT, NOTHING, seg, segment, shifted } from '../../../values/motion/key-segment.js';
import { readKeys, type Scratch, type Track } from '../../../values/motion/patch.js';
import { foldNumber, lerpNumber } from '../../fold/channels.js';
import { snapBalls } from '../../mix/signals/around.js';
import { inBound, runBounded } from '../../mix/signals/bound.js';
import { reading } from '../../mix/signals/reading.js';
import { absent } from '../../subject/numbers.js';
import type { Subject } from '../../subject/subject.js';
import { fadeInAt, passAt, phaseAt, same, silent, weighed } from '../../time/clock.js';
import { borrow, giveBack, shut as shutRecord } from '../../voice/records/everyone.js';
import { checkWrites, type Voice } from '../../voice/voice.js';
import { dropBare } from '../crowd/bare.js';
import { crowdsUpTo, freshen, reline } from '../crowd/crowd.js';
import { move, runMotion } from '../crowd/sample.js';
import { Arg, keepProbed, type Lane, type Laned, type Paced, Per, Row } from '../lane.js';
import type { Lanes } from '../lanes.js';
import { reach } from '../meet.js';
import { flush } from '../pull/columns.js';
import { foldRole, gatherRole, runRole } from '../pull/gather.js';
import { runKeys } from './keyfill.js';

// V8 reads a local const as a constant, where it reads an import from its module on every call.
const shut = shutRecord;

/** The last `Arg.MARK` handed out, by every mix's lanes, so no two placings share one. */
let marks = 0;

/** The least prime at least `n`, and 1 below 2. */
function primeFrom(n: number): number {
  if (n < 2) return 1;
  for (let c = n; ; c++) {
    let prime = true;
    for (let d = 2; d * d <= c; d++)
      if (c % d === 0) {
        prime = false;
        break;
      }
    if (prime) return c;
  }
}

export function fillAll<I, O>(lanes: Lanes<I, O>, now: number, version: number): void {
  flush(lanes);
  const host = lanes.host;
  lanes.filling = true;
  lanes.fillError = null;
  const lookups = lanes.lookups;
  const inputs = reading.inputs;
  const horizon = reading.horizon;
  try {
    lanes.fills++;
    lanes.owed.begin(lanes.fills);
    lanes.now = now;
    lanes.filledAt = now;
    lanes.filledVersion = version;
    const size = lanes.numbers.size;
    lanes.keeps = host.keeps;
    const decide = lanes.fresh;
    lanes.fresh = false;
    const share = lanes.live > 0 ? lanes.lastDistinct / lanes.live : 1;
    lanes.lately = share < 1 ? lanes.lastFrom : -1;
    // Deciding which lanes and crowds go idle first, then running them, in voice order: a crowd's
    // rows are folded between the lanes on either side of their voices, as the general path
    // folds every voice in order.
    let busy = false;
    for (const lane of lanes.lanes) {
      if (decide) {
        // A lane with few subjects, such as one naming its own, goes by the share of all probed;
        // one with a single subject shares nothing a fill could save.
        const line = lane.line;
        const n = lane.list.length;
        if (n >= 64) pace(lanes, lane);
        else if (n === 1 && lane.motion === undefined) {
          if (!lane.idle) rest(lanes, lane);
        } else if (lane.idle ? share >= line.start : share < line.stop) flip(lanes, lane);
      }
      if (!lane.idle) busy = true;
    }
    for (const c of lanes.crowds) {
      if (decide) {
        reline(c);
        if (c.size >= 64) pace(lanes, c);
        else if (c.idle ? share >= c.line.start : share < c.line.stop) flip(lanes, c);
      }
      c.cursor = 0;
      c.activeBareFill = lanes.fills;
      c.activeBareNow = now;
      c.keys.reset();
      if (c.stale) freshen(c);
      if (!c.idle && c.size > 0) busy = true;
    }
    if (busy) {
      for (const ch of lanes.laned) rested(ch, size);
      for (const g of lanes.roles) gatherRole(lanes, g);
      for (const lane of lanes.lanes) {
        if (lane.idle) continue;
        if (lanes.crowds.length > 0) {
          lanes.arg[Arg.MARK] = Number.NaN;
          crowdsUpTo(lanes, lane.voice.id);
        }
        lanes.run(lane);
      }
      if (lanes.crowds.length > 0) {
        lanes.arg[Arg.MARK] = Number.NaN;
        crowdsUpTo(lanes, Number.POSITIVE_INFINITY);
      }
      for (const c of lanes.crowds)
        if (!c.idle) {
          c.bareFill = lanes.fills;
          c.bareNow = now;
        }
    }
    // With every lane idle there was nothing to fill, and no subject reads a lane this frame.
    lanes.busyFill = busy ? lanes.fills : 0;
    for (const slot of lanes.late) lanes.per[slot * Per.SLOT + Per.FILLED] = lanes.fills;
    lanes.moved = reading.moved;
    lanes.inputs = inputs;
    if (lanes.balls.length > 0) snapBalls(lanes);
    lanes.holds = lanes.lookups !== lookups;
  } catch {
    for (const c of lanes.crowds) {
      if (c.activeBareFill === lanes.fills) for (let p = 0; p < c.cursor; p++) dropBare(c, p);
      c.activeBareFill = c.bareFill;
    }
    lanes.busyFill = 0;
    lanes.failedFrame = host.clock.frame;
    lanes.filledAt = Number.NaN;
  } finally {
    if (lanes.holding) {
      lanes.subjects.fill(undefined, 0, lanes.numbers.size);
      lanes.holding = false;
    }
    reading.horizon = horizon;
    lanes.folding = null;
    lanes.rec = null;
    lanes.filling = false;
    lanes.late.length = 0;
  }
}

/**
 * Sets a lane idle or busy by the share of its subjects probed in the last frame that had a probe,
 * read from about 256 of them a prime stride apart, from an offset that moves each frame, so a host
 * probing every second or third subject is not read as probing all or none. Both paths give the
 * same values, so this only picks the cheaper.
 */
function pace<I, O>(lanes: Lanes<I, O>, lane: Paced): void {
  const list = lane.list;
  const line = lane.line;
  const from = lanes.lastFrom;
  const to = lanes.lastTo;
  const span = Math.floor(list.length / 256);
  const step = span < 2 ? 1 : primeFrom(Math.max(span, 5));
  let looked = 0;
  let probed = 0;
  for (let p = lanes.fills % step; p < list.length; p += step) {
    const slot = list[p] as number;
    if (slot < 0) continue;
    const a = lanes.per[slot * Per.SLOT + Per.LANE_PROBE] as number;
    const b = lanes.per[slot * Per.SLOT + Per.GENERAL_PROBE] as number;
    if ((a > from && a <= to) || (b > from && b <= to)) probed++;
    looked++;
  }
  const share = looked > 0 ? probed / looked : 1;
  if (lane.idle ? share >= line.start : share < line.stop) flip(lanes, lane);
}

function flip<I, O>(lanes: Lanes<I, O>, lane: Paced): void {
  if (lane.idle) wake(lanes, lane);
  else rest(lanes, lane);
}

/** Leaves a lane's subjects to the general path until it wakes, keeping what `weightOf` reports. */
export function rest<I, O>(lanes: Lanes<I, O>, lane: Paced): void {
  lane.idle = true;
  const list = lane.list;
  const data = lane.data;
  for (let p = 0; p < list.length; p++) {
    const slot = list[p] as number;
    if (slot < 0) continue;
    reach(lanes, slot, 1);
    // A probe read this subject from the last fill, which this lane's weight stays from.
    keepProbed(data, p * Row.STRIDE, lanes.per, slot * Per.SLOT, lanes.fills);
  }
}

export function wake<I, O>(lanes: Lanes<I, O>, lane: Paced): void {
  lane.idle = false;
  for (const slot of lane.list) if (slot >= 0) reach(lanes, slot, -1);
}

/**
 * A voice with a signal weight: its weight for the subject at `slot`, left in `Arg.WEIGHT`, at the
 * voice time, pass and fade in `Arg.ELAPSED`, `Arg.PASS` and `Arg.FADE`, through the general path's
 * own arithmetic. False where that path has not made the voice's first call for the subject, which
 * it then makes this frame, so a signal that keeps state is first called where the general path
 * would call it.
 */
export function signalled<I, O>(
  this: Lanes<I, O>,
  voice: Voice<I, O>,
  slot: number,
  rec: Subject<unknown>,
): boolean {
  const arg = this.arg;
  const fade = arg[Arg.FADE] as number;
  if (Number.isNaN(rec.probed)) {
    this.late.push(slot);
    return false;
  }
  const subject = this.subjectAt(slot);
  if (subject === absent) {
    arg[Arg.WEIGHT] = 0;
    return true;
  }
  const bound = voice.bound;
  if (bound !== null && !inBound(bound.mix, bound, subject)) {
    arg[Arg.WEIGHT] = 0;
    return false;
  }
  this.host.signal(voice, subject, rec, slot);
  arg[Arg.WEIGHT] =
    weighed(
      arg[Arg.WEIGHT] as number,
      fade,
      voice.parts === null ? 1 : this.host.parting(voice, subject),
    ) * this.gain;
  // A motion delta already read at this time still belongs to the subject.
  if (
    voice.motion !== undefined &&
    (rec.delta === null || rec.probed !== this.now || rec.seeks !== voice.seeks)
  )
    stampSignal(this, rec, voice);
  return true;
}

/** Stamps a record a fill read: for a probe to confirm, unless one has already read it at this time. */
function stampFill<I, O>(lanes: Lanes<I, O>, rec: Subject<unknown>): void {
  if (rec.probed !== lanes.now) {
    rec.probed = lanes.now;
    rec.provisional = !lanes.meeting;
  } else if (lanes.meeting) rec.provisional = false;
}

/** A signal read with no delta of its own, stamped after a keys read succeeds. */
export function stampSignal<I, O>(
  lanes: Lanes<I, O>,
  rec: Subject<unknown>,
  voice: Voice<I, O>,
): void {
  stampFill(lanes, rec);
  rec.seeks = voice.seeks;
  rec.delta = null;
}

/** What a subject's own ramp out of a voice leaves of its weight: 1 with none. */
export function parting<I, O>(this: Lanes<I, O>, voice: Voice<I, O>, slot: number): number {
  if (voice.parts === null) return 1;
  const subject = this.subjectAt(slot);
  return subject === absent ? 1 : this.host.parting(voice, subject);
}

export function subjectAt<I, O>(this: Lanes<I, O>, slot: number): I | typeof absent {
  this.lookups++;
  let subject = this.subjects[slot];
  if (subject === undefined) {
    subject = this.numbers.subject(slot);
    this.subjects[slot] = subject;
    this.holding = true;
  }
  return subject;
}

/** What a lane remembers within one fill, cleared before the fill runs it. */
export function reset<I, O>(this: Lanes<I, O>, lane: Lane<I, O>): void {
  const voice = lane.voice;
  lane.placed = false;
  this.arg[Arg.MARK] = Number.NaN;
  lane.read = false;
  lane.weighed = false;
  // With no fade in or out the envelope is 1 for every subject, which is what it would return.
  // The uneased progress says whether every subject finished its fade, even if the curve hits 1 early.
  lane.flat =
    this.gain === 1 &&
    voice.out === null &&
    voice.back === null &&
    voice.owner === null &&
    (!((voice.fade.in ?? 0) > 0) ||
      (!Number.isNaN(lane.latestSince) &&
        fadeInAt(
          voice.fade.in as number,
          null,
          undefined,
          this.now,
          lane.latestSince,
          voice.stalls,
        ) === 1));
  lane.fade = 1;
}

/** One voice's contribution to every subject it plays on. */
export function run<I, O>(this: Lanes<I, O>, lane: Lane<I, O>): void {
  const voice = lane.voice;
  if (voice.state === 'pending' || voice.state === 'done') return;
  const g = lane.group;
  if (g !== null) {
    if (!g.inline) foldRole(this, lane, g);
    else if (lane === g.members[0]) runRole(this, g);
    return;
  }
  this.reset(lane);
  lane.ran = this.fills;
  if (lane.motion !== undefined && !voice.keeping) {
    runMotion(this, lane, lane.motion);
    return;
  }
  if (voice.built !== null && typeof voice.spec.weight !== 'function') {
    runKeys(this, lane);
    return;
  }
  lane.elapsedNow = voice.elapsedAt(this.now);
  const list = lane.list;
  if (voice.sharing) {
    this.runEveryone(lane);
    return;
  }
  if (voice.bound !== null) {
    runBounded(this, lane, voice.bound);
    return;
  }
  let p = 0;
  try {
    for (; p < list.length; p++) {
      this.one(lane, p, list[p] as number);
      // Its patch just made kept state: no further call this fill, the general path makes them.
      if (voice.keeping) return;
    }
  } catch (error) {
    this.failRow(list[p], error);
  }
}

/**
 * `run`'s loop for a voice keeping one record for every subject: the record is pointed at each
 * subject before its call and taken back after, so `one` and `call` read it as a record of the
 * subject's own. A loop of its own, which leaves theirs as they were for every other voice.
 */
export function runEveryone<I, O>(this: Lanes<I, O>, lane: Lane<I, O>): void {
  const voice = lane.voice;
  const rec = voice.everyone as Subject<unknown>;
  const list = lane.list;
  const cap = this.cap;
  for (let p = 0; p < list.length; p++) {
    const slot = list[p] as number;
    const held = borrow(voice, rec, slot);
    if (held !== rec) lane.records[p] = held;
    try {
      this.one(lane, p, slot);
      // A patch can keep the record for its subject, ending the shared fill.
      if (!voice.sharing) return;
      shut(voice, held, slot, cap);
    } catch (error) {
      this.failRow(slot, error);
    } finally {
      if (held !== rec && lane.records[p] === held && voice.sharing) lane.records[p] = rec;
      giveBack(voice, rec, held);
    }
  }
}

/**
 * One subject's contribution from a lane's voice. True where the voice gave the subject a delta,
 * as the general path's `contribution` does where it returns one, which is what makes a voice in a
 * role one of its members for the subject.
 */
export function one<I, O>(this: Lanes<I, O>, lane: Lane<I, O>, p: number, slot: number): boolean {
  const host = this.host;
  const voice = lane.voice;
  const elapsedNow = lane.elapsedNow;
  const arg = this.arg;
  const data = lane.data;
  const o = p * Row.STRIDE;
  keepProbed(data, o, this.per, slot * Per.SLOT, this.fills);
  if (this.lately >= 0 && this.unread(slot)) return false;
  const delay = data[o + Row.DELAY] as number;
  const raw = elapsedNow - delay;
  // Its freezes applied, written out: V8 left a function for it out of line here, a call a subject.
  const elapsed = !(raw >= 0)
    ? voice.holdsFirstAt(this.now)
      ? 0
      : Number.NaN
    : raw > voice.span
      ? voice.hidesPastAt(this.now)
        ? Number.NaN
        : voice.span
      : raw;
  if (!(elapsed >= 0)) {
    data[o + Row.WEIGHT] = 0;
    unbandAt(this, lane.records[p], slot);
    return false;
  }
  if (!lane.placed || !same(elapsed, lane.placedAt)) {
    lane.placed = true;
    lane.placedAt = elapsed;
    lane.phase = phaseAt(elapsed, voice.duration, voice.passes);
    lane.pass = passAt(elapsed, voice.duration, voice.passes);
    arg[Arg.MARK] = ++marks;
    lane.mark = arg[Arg.MARK] as number;
  }
  const since = data[o + Row.SINCE] as number;
  if (!lane.flat && (!lane.weighed || !same(since, lane.weighedSince))) {
    lane.fade = host.envelope(voice, since);
    lane.weighed = true;
    lane.weighedSince = since;
  }
  const rec = lane.records[p] as Subject<unknown>;
  let w: number;
  const signal = typeof voice.spec.weight === 'function';
  if (signal) {
    arg[Arg.ELAPSED] = elapsed;
    arg[Arg.PASS] = lane.pass;
    arg[Arg.FADE] = lane.fade;
    if (!this.signalled(voice, slot, rec)) {
      data[o + Row.WEIGHT] = 0;
      unbandAt(this, lane.records[p], slot);
      return false;
    }
    w = arg[Arg.WEIGHT] as number;
  } else w = weighed(voice.weight, lane.fade, this.parting(voice, slot)) * this.gain;
  data[o + Row.WEIGHT] = w;
  if (!(w > 0)) unbandAt(this, lane.records[p], slot);
  this.folding = lane;
  this.rec = rec ?? null;
  if (voice.built !== null) {
    if (!(w > 0) && this.into === null) {
      if (signal) stampSignal(this, rec, voice);
      return false;
    }
    if (!lane.read || !same(elapsed, lane.readAt)) {
      this.readKeyed(voice, lane.phase, lane.delta, lane.scratch);
      lane.read = lane.memoKeys;
      lane.readAt = elapsed;
      this.gather(lane, lane.delta);
    }
    if (w > 0) {
      arg[Arg.WEIGHT] = w;
      this.fold(lane, slot);
    }
    if (signal) stampSignal(this, rec, voice);
    return true;
  }
  // The general path makes a voice's first call for a subject, where it first sees it play, or a
  // probe meeting the voice makes it here, or the fill of a lane that took every subject.
  if (Number.isNaN(rec.probed) && !this.meeting && !lane.every) {
    this.late.push(slot);
    return false;
  }
  // A motion patch needs the subject only to number it, so the lookup waits until then.
  arg[Arg.ELAPSED] = elapsed;
  arg[Arg.DELAY] = delay;
  arg[Arg.WEIGHT] = w;
  if (lane.motion !== undefined) {
    move(this, lane, lane.motion, p, slot, rec);
    return true;
  }
  arg[Arg.PHASE] = lane.phase;
  arg[Arg.PASS] = lane.pass;
  return this.call(voice, lane.chans, rec, slot);
}

/**
 * A keys voice's stops at `Arg.PHASE` folded straight into a subject's values at `Arg.WEIGHT`,
 * without a delta: what `readKeyed` then `foldDelta` give, through the same segment search and the
 * stock channels' own lerp, which is all a laned keys voice can use.
 */
export function foldKeys<I, O>(
  this: Lanes<I, O>,
  voice: Voice<I, O>,
  chans: readonly Laned[],
  slot: number,
): void {
  const phase = this.arg[Arg.PHASE] as number;
  const w = this.arg[Arg.WEIGHT] as number;
  const built = voice.built as NonNullable<Voice<I, O>['built']>;
  const tracks = built.tracks;
  for (let i = 0; i < tracks.length; i++) {
    const track = tracks[i] as Track;
    const ch = chans[i] as Laned;
    const found = segment(track, shifted(track, phase, built.duration), undefined);
    if (found === NOTHING) continue;
    if (found === AT) {
      this.foldInto(ch, slot, seg.a);
      continue;
    }
    const a = seg.a;
    const b = seg.b;
    const u = seg.eased;
    if (ch.scalar || !ch.plain || !ch.straight || !ch.linear) {
      this.foldInto(
        ch,
        slot,
        (voice.lerpCalls[i] as (a: unknown, b: unknown, u: number) => unknown)(a, b, u),
      );
      continue;
    }
    // `vec`'s lerp, reading each end past its length as the rest, then its fold.
    const as = a as ArrayLike<number>;
    const bs = b as ArrayLike<number>;
    const values = ch.values;
    const base = slot * ch.axes;
    const rest = ch.rest;
    for (let x = 0; x < ch.axes; x++) {
      const v = lerpNumber(as[x] ?? rest, bs[x] ?? rest, u);
      values[base + x] = foldNumber(ch.op, values[base + x] as number, v, w);
    }
  }
}

/** Reads a keys voice's stops at `phase` into `delta`, interpolating into the reader's `scratch`. */
export function readKeyed<I, O>(
  this: Lanes<I, O>,
  voice: Voice<I, O>,
  phase: number,
  delta: Record<string, unknown>,
  scratch: Scratch,
): void {
  readKeys(
    voice.built as NonNullable<Voice<I, O>['built']>,
    phase,
    delta,
    undefined,
    voice.lerpCalls as never,
    undefined,
    voice.intos,
    scratch,
  );
}

/**
 * Calls a stateless fn voice's patch for a subject its general path has met, and folds the delta,
 * at the voice time, phase, pass, delay and weight in `Arg`; false where it gave no delta, for a
 * subject the host has let go of or a weight the voice is silent at. As arguments those cost nothing where V8 inlines the call and 31 bytes a call where it
 * does not, which differs by V8 version: Node 26.1 does not (2026-10-09).
 */
export function call<I, O>(
  this: Lanes<I, O>,
  voice: Voice<I, O>,
  chans: readonly Laned[],
  rec: Subject<unknown>,
  slot: number,
): boolean {
  const arg = this.arg;
  const phase = arg[Arg.PHASE] as number;
  const delay = arg[Arg.DELAY] as number;
  const w = arg[Arg.WEIGHT] as number;
  const host = this.host;
  const subject = this.subjectAt(slot);
  if (subject === absent) return false;
  // Called already this frame, by the general path or a fill before a refill: reuse, as a probe does.
  if (
    rec.probed === this.now &&
    rec.delta !== null &&
    rec.seeks === voice.seeks &&
    rec.deltaWeight === w
  ) {
    if (w > 0) this.foldDelta(chans, slot, rec.delta);
    return true;
  }
  if (rec.provisional && this.per[slot * Per.SLOT + Per.LANE_TIME] === rec.probed)
    rec.provisional = false;
  if (silent(voice, w)) {
    // As `contribution` leaves a silent read, so the next one is handed the same `dt`.
    rec.delta = null;
    if (!rec.provisional && rec.probed < this.now) rec.stepped = rec.probed;
    stampFill(this, rec);
    rec.seeks = voice.seeks;
    // A role member is one at weight 0 too, unasked, and holds its role's place as on the general path.
    return voice.spec.role !== undefined;
  }
  const kept = reading.kept;
  host.ready(voice, subject, rec);
  if (voice.motion !== undefined) {
    if (this.keeps) host.horizon(voice, delay);
    else reading.horizon = Number.POSITIVE_INFINITY;
  }
  let delta: Record<string, unknown>;
  try {
    delta = voice.patch.at(phase, subject, voice.setting as never) as Record<string, unknown>;
    if (voice.unchecked) checkWrites(voice, delta);
  } finally {
    if (reading.kept !== kept && !voice.keeping) host.kept(voice, subject, rec);
  }
  // What `contribution` leaves on the record, so a probe on the general path this frame reuses it.
  rec.delta = delta;
  rec.deltaWeight = w;
  stampFill(this, rec);
  rec.seeks = voice.seeks;
  if (this.keeps) host.after(voice, subject, rec);
  if (w > 0) {
    arg[Arg.WEIGHT] = w;
    this.foldDelta(chans, slot, delta);
  }
  return true;
}

/** Turns off bands at a meeting, or returns true when only the subject's own read can do it. */
export function unbandAt<I, O>(
  lanes: Lanes<I, O>,
  held: Subject<unknown> | undefined,
  slot: number,
): boolean {
  const bands = held?.bands;
  if (bands === undefined || bands === null) return false;
  for (let i = 0; i < bands.length; i++) {
    if (bands[i] === 2) continue;
    if (!lanes.meeting) {
      lanes.late.push(slot);
      return true;
    }
    lanes.host.beforeBand(held as Subject<unknown>);
    bands.fill(2);
    lanes.host.banded(held as Subject<unknown>, slot);
    break;
  }
  return false;
}
