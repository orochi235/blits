import type { Ball, Finder } from '../../../types.js';
import { squaredRadius } from '../../../values/geometry/grid.js';
import { production } from '../../../warn.js';
import type { Places } from '../../history/seek/places.js';
import { unbandAt } from '../../lanes/keys/fill.js';
import { keepProbed, type Lane, Per, Row } from '../../lanes/lane.js';
import type { Lanes } from '../../lanes/lanes.js';
import { absent } from '../../subject/numbers.js';
import type { Cued } from '../../time/anchor.js';
import type { Voice } from '../../voice/voice.js';
import type { Mixer } from '../mixer.js';
import { carried } from './around.js';
import { check, checkEvery, checkSubjects, vet } from './bound-check.js';
import { shareOf } from './signals.js';

/**
 * A voice's signal declared 0 outside a bound (`within` on the cue): a ball around a point the host
 * moves, over positions the host gives the mix (`plot`, `put`), or a finder the host answers with the
 * indices `place` gave. Outside it the voice is not read at all, which is what lets a lane fill visit
 * only the subjects within it.
 */

export class Bound<I, O> {
  /** The host's finder, or null for a ball. */
  readonly finder: Finder | null;
  /** By index, the `marks` stamp of the last time the general path found it within: see `marked`. */
  hitAt = new Float64Array(0);
  holders: (object | undefined)[] = [];
  marks = 0;
  /** The frame `hitAt` was last marked in, set once the finder has answered. */
  markedIn = Number.NaN;
  /** Whether the finder is running, for this bound or a projection's copy of it. */
  asking = { active: false };
  /**
   * While the finder runs with no answer had yet for this frame: a read made then finds no subject
   * within, and may keep nothing of that. An answer already had stands, as asking again would not.
   */
  get finding(): boolean {
    return this.asking.active && this.markedIn !== this.mix.frame;
  }
  /** A current copy made before its source's finder returned. */
  pendingFind?: { source: Bound<I, O>; frame: number };
  /** The bound's own query results, kept across nested probes. */
  found = new Int32Array(0);
  count = 0;
  /** A separate warning slot for a finder that returned an invalid index. */
  readonly indexWarning = {};
  /** Outside production, until it has warned: whether it checks a finder's indices. */
  vets: boolean;
  /** The frame `x`, `y`, `z` and `r` were read from `area` in, a field it leaves out as 0. */
  frame = Number.NaN;
  /** Whether it is in `Mixer.balls`. */
  listed = false;
  /** The last frame a read asked what is within. */
  used = Number.NaN;
  x = 0;
  y = 0;
  z = 0;
  r = 0;
  r2 = 0;
  /**
   * Subject numbers whose lane weight or probed weight may not be 0: those the last fill found
   * within, those it zeroed and a probe has yet to read 0 from, and those the general path paid.
   */
  lit: number[] = [];
  spare: number[] = [];
  /**
   * By subject number, the fill that last found it within (negated where that fill let it go), and
   * the fill that last put it in `lit`.
   */
  inAt = new Float64Array(0);
  litAt = new Float64Array(0);
  /** Outside production until it has warned: whether it checks the bound clips no signal. */
  checks: boolean;
  frames = 0;
  /**
   * Off lanes, the numbers of subjects the general path gave a weight other than 0:
   * with the subjects within, all a read can change. Null where reads it cannot see may have, as on
   * a lane, or where nothing marks from it, as with no lanes.
   */
  reads: Set<number> | null = null;
  /** How many reads remained after the last growth-triggered sweep. */
  sweptReads = 0;

  constructor(
    readonly mix: Mixer<I, O>,
    readonly voice: Voice<I, O>,
    readonly area: Ball | Finder,
    ball = false,
  ) {
    this.finder = !ball && isFinder(area) ? area : null;
    this.checks = !mix.projecting && !production();
    this.vets = this.checks && this.finder !== null;
  }
}

const isFinder = (area: Ball | Finder): area is Finder =>
  typeof (area as Finder).find === 'function';

/** Refuses a cue's `within` where the mix has handed out no indices, or on a voice with no signal. */
export function checkWithin<I, O>(mix: Mixer<I, O>, spec: Cued<I, O>): void {
  const area = spec.within;
  if (area === undefined) return;
  if (typeof area !== 'object' || area === null)
    throw new TypeError('blits: within takes a ball, { x, y?, z?, r }, or a finder, { find(out) }');
  if (mix.places === null)
    throw new Error('blits: within needs indices: call mix.place or mix.plot first');
  if (typeof spec.weight !== 'function')
    throw new Error(
      "blits: within needs a signal weight; for a hard-edged disk use weight: mix.around(ball, { ease: { steps: 1, jump: 'start' } })",
    );
}

/** The area named by the cue, including an eligible around weight. */
export function cueArea<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): Voice<I, O>['spec']['within'] {
  const { spec, blend } = voice;
  return (
    spec.within ??
    (blend === null || shareOf(0, blend.i, blend.of.stops) === 0
      ? carried(spec.weight, mix)
      : undefined)
  );
}

/**
 * Bounds a voice just made to its cue's `within`, or to the ball its `around` weight carries once
 * the mix has indices. A carried ball is the signal's own edge, so it is not checked.
 */
export function confine<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  const spec = voice.spec;
  const area = cueArea(mix, voice);
  const implied = spec.within === undefined;
  if (area === undefined || (implied && mix.places === null)) return;
  voice.bound = new Bound(mix, voice, area, implied);
  if (implied) {
    voice.bound.checks = false;
    if (voice.blend !== null) voice.blend.of.ballBound ??= voice.bound;
  }
  listBall(mix, voice);
  // Outside, a read writes weight 0 and nothing else only without these.
  if (
    !voice.laned &&
    voice.named === null &&
    mix.lanes !== null &&
    mix.opts.history === undefined &&
    spec.role === undefined &&
    spec.from !== 'current' &&
    voice.patch.step === undefined
  )
    voice.bound.reads = new Set();
}

/** A projection owns its membership cache, optionally carrying the live frame's sampled membership. */
export function copyBound<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  bound: Bound<I, O>,
  current: boolean,
): Bound<I, O> {
  const copy = new Bound(mix, voice, bound.area, bound.finder === null);
  copy.asking = bound.asking;
  if (current && bound.finder === null && bound.frame === bound.mix.frame) {
    copy.frame = mix.frame;
    copy.x = bound.x;
    copy.y = bound.y;
    copy.z = bound.z;
    copy.r = bound.r;
    copy.r2 = bound.r2;
  }
  if (current && bound.finder !== null) {
    if (bound.markedIn === bound.mix.frame) copyFound(copy, bound);
    else if (bound.finding)
      copy.pendingFind = bound.pendingFind ?? { source: bound, frame: bound.mix.frame };
  }
  return copy;
}

function copyFound<I, O>(copy: Bound<I, O>, source: Bound<I, O>): void {
  copy.found = source.found.slice(0, source.count);
  copy.count = source.count;
  copy.hitAt = source.hitAt.slice();
  copy.holders = source.holders.slice();
  copy.marks = source.marks;
  copy.markedIn = copy.mix.frame;
}

/** Leaves in `b.found` the indices within this frame's bound, and returns how many. */
export function findIn<I, O>(b: Bound<I, O>): number {
  const places = b.mix.places as Places<I>;
  snap(b, b.mix);
  if (b.finder !== null) return findOnce(b, places, b.finder);
  const count = places.query(b.x, b.y, b.z, b.r, b.r2);
  room(b, count);
  b.found.set(places.found.subarray(0, count));
  return count;
}

function room<I, O>(b: Bound<I, O>, n: number): void {
  if (b.found.length < n) b.found = new Int32Array(Math.max(n, 64, b.found.length * 2));
}

/** Has `takeBalls` take a voice's ball: one just cued, or one a seek brought back. */
export function listBall<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  const b = voice.bound;
  if (b === null || b.finder !== null || b.listed) return;
  b.listed = true;
  mix.balls.push(b);
  mix.ballsAt = Number.NaN;
}

/**
 * Takes every bounded voice's ball at a frame's first read, whichever subject that read is of. Taken as each
 * voice was first read, a ball moved between two probes would show this frame or the next by whether a lane's
 * fill had read the voice already.
 */
export function takeBalls<I, O>(mix: Mixer<I, O>): void {
  mix.ballsAt = mix.frame;
  const { balls } = mix;
  let kept = 0;
  for (let i = 0; i < balls.length; i++) {
    const b = balls[i] as Bound<I, O>;
    // One parked is not read, and may never come back: `listBall` lists it again where it does.
    if (b.voice.state === 'done' || b.voice.parked || b.voice.bound !== b) {
      b.listed = false;
      continue;
    }
    balls[kept++] = b;
    take(b, mix.frame);
  }
  balls.length = kept;
}

function take<I, O>(b: Bound<I, O>, frame: number): void {
  if (b.frame === frame) return;
  b.frame = frame;
  const a = b.area as Ball;
  b.x = a.x;
  b.y = a.y ?? 0;
  b.z = a.z ?? 0;
  if (b.r !== a.r) b.r2 = squaredRadius(a.r);
  b.r = a.r;
}

function snap<I, O>(b: Bound<I, O>, mix: Mixer<I, O>): void {
  if (b.used === mix.frame) return;
  b.used = mix.frame;
  if (b.checks) b.frames++;
  if (b.finder !== null) return;
  take(b, mix.frame);
  if (b.checks && b.frames % checkEvery === 0) {
    const places = mix.places as Places<I>;
    const count = places.ring(b.x, b.y, b.z, b.r);
    check(b, places.found, count);
  }
}

/** Reads and validates the number of indices written to `out`. */
function find(finder: Finder, out: Int32Array): number {
  const count = finder.find(out);
  if (!(Number.isInteger(count) && count >= 0 && count <= out.length))
    throw new RangeError(
      `blits: within's find returned ${count}, not a count of the indices it wrote, 0 to ${out.length}`,
    );
  return count;
}

function findOnce<I, O>(b: Bound<I, O>, places: Places<I>, finder: Finder): number {
  if (b.finding) return 0;
  if (b.markedIn === b.mix.frame) return b.count;
  const pending = b.pendingFind;
  if (pending !== undefined) {
    b.pendingFind = undefined;
    if (pending.frame === pending.source.markedIn) {
      copyFound(b, pending.source);
      return b.count;
    }
  }
  const n = places.n;
  room(b, Math.max(64, n));
  if (b.hitAt.length < n) b.hitAt = new Float64Array(Math.max(n, b.hitAt.length * 2));
  const out = b.found;
  const hitAt = b.hitAt;
  const frame = b.mix.frame;
  b.markedIn = Number.NaN;
  b.count = 0;
  const stamp = ++b.marks;
  b.asking.active = true;
  try {
    const count = find(finder, out);
    if (b.vets) vet(b, out, count, n);
    for (let k = 0; k < count; k++) {
      const i = out[k] as number;
      if (i < 0 || i >= n || hitAt[i] === stamp) continue;
      const holder = places.holderAt(i);
      if (holder === undefined) continue;
      hitAt[i] = stamp;
      b.holders[i] = holder;
      out[b.count++] = i;
    }
    b.markedIn = frame;
  } finally {
    b.asking.active = false;
  }
  if (b.checks && b.frames % checkEvery === 0) checkMissed(b, places);
  return b.count;
}

function checkMissed<I, O>(b: Bound<I, O>, places: Places<I>): void {
  const n = places.n;
  const from = ((b.frames / checkEvery) * checkSubjects) % n;
  const missed = new Int32Array(checkSubjects);
  let count = 0;
  for (let k = 0; k < n && count < checkSubjects; k++) {
    const i = (from + k) % n;
    if (!foundHolder(b, places, i) && places.subjectAt(i) !== absent) missed[count++] = i;
  }
  check(b, missed, count);
}

function foundHolder<I, O>(b: Bound<I, O>, places: Places<I>, i: number): boolean {
  return b.hitAt[i] === b.marks && b.holders[i] === places.holderAt(i);
}

/** The still-current lane slot at a sampled bound index. */
export function foundSlot<I, O>(b: Bound<I, O>, places: Places<I>, i: number): number {
  return b.finder === null || foundHolder(b, places, i) ? (places.slots[i] ?? -1) : -1;
}

/** Whether `subject` is within the voice's bound, on the general path. */
export function inBound<I, O>(mix: Mixer<I, O>, b: Bound<I, O>, subject: I): boolean {
  const places = mix.places;
  if (places === null) return false;
  if (b.finder !== null) {
    const i = places.at.get(subject);
    if (i === undefined) return false;
    if (findIn(b) === 0) return false;
    return foundHolder(b, places, i);
  }
  snap(b, mix);
  return places.inside(subject, b.x, b.y, b.z, b.r, b.r2);
}

/** Notes that the subject at `slot` may hold a weight other than 0 on the voice's lane. */
export function lit<I, O>(b: Bound<I, O>, slot: number, fills: number): void {
  if (slot >= b.litAt.length) grow(b, slot + 1);
  if (b.litAt[slot] === fills) return;
  b.litAt[slot] = fills;
  b.lit.push(slot);
}

function grow<I, O>(b: Bound<I, O>, cap: number): void {
  if (cap <= b.inAt.length) return;
  const size = Math.max(cap, b.inAt.length * 2, 64);
  const inAt = new Float64Array(size);
  inAt.set(b.inAt);
  b.inAt = inAt;
  const litAt = new Float64Array(size);
  litAt.set(b.litAt);
  b.litAt = litAt;
}

/**
 * `run`'s loop for a bounded voice: `one` for the subjects within the bound, and for those that
 * were lit and are not, their lane weight set to 0 as a read at weight 0 leaves it.
 */
export function runBounded<I, O>(lanes: Lanes<I, O>, lane: Lane<I, O>, b: Bound<I, O>): void {
  const places = b.mix.places as Places<I>;
  const n = findIn(b);
  const fills = lanes.fills;
  grow(b, lanes.cap);
  const old = b.lit;
  b.lit = b.spare;
  b.lit.length = 0;
  b.spare = old;
  const voice = lane.voice;
  // Only a weight read per subject reads `around`, for the subject the fill looks up for it anyway.
  const signal = typeof voice.spec.weight === 'function';
  const inAt = b.inAt;
  const found = b.found;
  for (let k = 0; k < n; k++) {
    const slot = foundSlot(b, places, found[k] as number);
    if (slot < 0 || inAt[slot] === fills) continue;
    inAt[slot] = fills;
    const p = lane.positionOf(slot);
    if (p < 0) continue;
    lit(b, slot, fills);
    places.cur = found[k] as number;
    places.curSubject = signal ? lanes.subjectAt(slot) : undefined;
    try {
      lanes.one(lane, p, slot);
    } catch (error) {
      // The next fill still has to clear weights left over from either pass.
      for (const previouslyLit of old) lit(b, previouslyLit, fills);
      lanes.failRow(slot, error);
    } finally {
      places.cur = -1;
      places.curSubject = undefined;
    }
    if (voice.keeping) return;
  }
  const data = lane.data;
  const per = lanes.per;
  for (let k = 0; k < old.length; k++) {
    const slot = old[k] as number;
    // Within, or already let go of this fill: a second `keepProbed` would copy the 0 just written.
    if (inAt[slot] === fills || inAt[slot] === -fills) continue;
    inAt[slot] = -fills;
    const p = lane.positionOf(slot);
    if (p < 0) continue;
    const o = p * Row.STRIDE;
    keepProbed(data, o, per, slot * Per.SLOT, fills);
    if (unbandAt(lanes, lane.records[p], slot)) {
      lit(b, slot, fills);
      continue;
    }
    data[o + Row.WEIGHT] = 0;
    if (data[o + Row.PROBED] !== 0) lit(b, slot, fills);
  }
}

/**
 * For a role member's bound, before its role's loop: marks the subjects within it this fill, which
 * `inside` then reads.
 */
export function meetBound<I, O>(lanes: Lanes<I, O>, b: Bound<I, O>): void {
  const places = b.mix.places as Places<I>;
  const n = findIn(b);
  const fills = lanes.fills;
  grow(b, lanes.cap);
  const inAt = b.inAt;
  const found = b.found;
  for (let k = 0; k < n; k++) {
    const slot = foundSlot(b, places, found[k] as number);
    if (slot >= 0) inAt[slot] = fills;
  }
}

/** Whether `meetBound` found the subject at `slot` within the bound this fill. */
export const inside = <I, O>(b: Bound<I, O>, slot: number, fills: number): boolean =>
  b.inAt[slot] === fills;

/** A role member's subject outside its bound: its lane weight set to 0, as a read at weight 0 leaves it. */
export function leave<I, O>(lanes: Lanes<I, O>, lane: Lane<I, O>, p: number, slot: number): void {
  const data = lane.data;
  const o = p * Row.STRIDE;
  keepProbed(data, o, lanes.per, slot * Per.SLOT, lanes.fills);
  if (!unbandAt(lanes, lane.records[p], slot)) data[o + Row.WEIGHT] = 0;
}
