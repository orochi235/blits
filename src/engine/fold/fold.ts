import type { Channel } from '../../types.js';
import { checkReplacement } from '../../values/color/color.js';
import { shortWay } from '../../values/geometry/turns.js';
import { recordBands } from '../history/history.js';
import { Per, stampRead } from '../lanes/lane.js';
import type { Lanes } from '../lanes/lanes.js';
import { sameArithmetic } from '../lanes/qualify.js';
import type { Mixer } from '../mix/mixer.js';
import { takeBalls } from '../mix/signals/bound.js';
import type { Subject } from '../subject/subject.js';
import type { Share } from '../voice/records/everyone.js';
import type { Voice } from '../voice/voice.js';
import { clearAbsent, overwrite, owned, writeField } from './blank.js';
import { currentScalar, foldNumber, isVec, numericGeometry, reusesHeld } from './channels.js';
import { foldMean, isMean, meansOwned, type StagedDelta } from './mean.js';
import { indexed, near } from './rest-equality.js';
import { closeLent, contributed, merged, openLent } from './take.js';
import { clampBigInt, clampIndexed } from './typed-bounds.js';
import { foldAxesApart } from './vec/axes.js';
import { hasRestEquals, restsIn } from './vec/members.js';

export type Key<O> = keyof O & string;

// V8 reads a local const as a constant, where it reads an import from its module on every call.
const own = owned;

/** A record's band state, made when a rest-less channel first asks. */
function bandsFor(held: Subject<unknown>, n: number): Uint8Array {
  const bands = new Uint8Array(n);
  held.bands = bands;
  return bands;
}

/**
 * Whether `value` is the channel's rest: near it, or for a channel with none, nothing at all. An
 * angle rests a whole number of turns from it too, as does each angle axis of a `vec`, and a
 * quaternion at either sign of it, alone or as a member of a `vec`.
 */
export function restsAt(channel: Channel<unknown>, value: unknown, raw = false): boolean {
  const rest = raw ? channel.rest : restingValue(channel);
  if (rest === undefined) return value === undefined;
  if (channel.equals !== undefined) return channel.equals(value, rest);
  if (hasRestEquals(channel))
    return (
      indexed(value) &&
      value.length === axesOfRest(rest) &&
      restsIn(channel, value as ArrayLike<number>, 0, rest as ArrayLike<number>)
    );
  if (near(value, rest)) return true;
  const n = numericGeometry(channel);
  if (n?.turn !== undefined)
    return typeof value === 'number' && typeof rest === 'number' && nearRest(value, rest, n.turn);
  const turns = n?.turns;
  if (turns !== undefined) {
    if (!indexed(value) || !indexed(rest) || value.length !== rest.length) return false;
    for (let a = 0; a < rest.length; a++)
      if (!nearRest(value[a] as number, rest[a] as number, turns[a] as number)) return false;
    return true;
  }
  if (isVec(channel))
    return (
      indexed(value) &&
      value.length === axesOfRest(rest) &&
      restsIn(channel, value as ArrayLike<number>, 0, rest as ArrayLike<number>)
    );
  return (
    n?.signless === true &&
    indexed(value) &&
    indexed(rest) &&
    value.length === rest.length &&
    axesRest(value as ArrayLike<number>, 0, rest as ArrayLike<number>, rest.length, -1)
  );
}

/** Compares with the neutral value that a bounded channel can actually emit. */
function restingValue(channel: Channel<unknown>): unknown {
  const rest = channel.rest;
  if (channel.bounds === undefined) return rest;
  if (typeof rest === 'number' || typeof rest === 'bigint') return bound(channel, rest);
  if (indexed(rest)) {
    const [lo, hi] = channel.bounds;
    for (let i = 0; i < rest.length; i++) {
      const v = rest[i];
      if ((typeof v === 'number' || typeof v === 'bigint') && (v < lo || v > hi))
        return bound(channel, own(channel, rest));
    }
  }
  return rest;
}

const axesOfRest = (rest: unknown): number => (indexed(rest) ? rest.length : 1);

/** Whether a number is its channel's rest number: within 1e-9, or for an angle, of whole turns from it. */
export function nearRest(v: number, rest: number, turn: number): boolean {
  if (v === rest) return true;
  const d = v - rest;
  return Math.abs(turn > 0 ? shortWay(d, turn) : d) < 1e-9;
}

/** Whether `axes` numbers of `values` from `base` are each within 1e-9 of `rest`'s times `sign`. */
export function axesRest(
  values: ArrayLike<number>,
  base: number,
  rest: ArrayLike<number>,
  axes: number,
  sign: 1 | -1,
): boolean {
  for (let a = 0; a < axes; a++)
    if (!nearRest(values[base + a] as number, sign * (rest[a] as number), 0)) return false;
  return true;
}

export type Values = Record<string, unknown>;

/**
 * A record's band state once its voice is skipped at weight 0: off, as `passes` would have said, so
 * a weight that comes back inside the band does not find it still on. True where that changed it,
 * for a caller under `history` to keep.
 */
export function unband(held: Subject<unknown> | null | undefined): boolean {
  const bands = held?.bands;
  if (!bands) return false;
  for (let i = 0; i < bands.length; i++)
    if (bands[i] !== 2) {
      bands.fill(2);
      return true;
    }
  return false;
}

/** Whether a rest-less channel's contribution is switched on, across a band rather than an edge. */
export function passes<I, O>(this: Mixer<I, O>, was: boolean | undefined, w: number): boolean {
  const { on, off } = this.band;
  return w >= on ? true : w <= off ? false : (was ?? w >= on);
}

/** Folds one voice's delta into the pose, its band state kept on the subject's record. */
export function apply<I, O>(
  this: Mixer<I, O>,
  pose: Record<string, unknown>,
  voice: Voice<I, O>,
  held: Subject<unknown>,
  delta: Record<string, unknown>,
  weight: number,
  subject: I,
): void {
  const slots = voice.slots;
  let banded = false;
  try {
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i] as number;
      const key = this.names[slot] as string;
      const value = delta[key];
      if (value === undefined) {
        if (held.bands?.[i] === 1 && !this.passes(true, weight)) {
          held.bands[i] = 2;
          banded = true;
        }
        continue;
      }
      const channel = this.channels[slot] as Channel<unknown>;
      const op = currentScalar(this.scalars[slot], channel);
      if (op !== undefined && typeof value === 'number') {
        // Called through the channel, `scale` boxes the double it hands `merge`.
        pose[key] = foldNumber(op, pose[key] as number, value, weight);
        continue;
      }
      checkReplacement(channel, value);
      if (channel.rest !== undefined && channel.scale) {
        const axes = voice.axes?.[slot];
        // pose[key] is the copy of rest this fold made, so it is ours to write into.
        pose[key] =
          axes !== undefined
            ? foldAxesApart(
                channel,
                pose[key] as number[],
                value as ArrayLike<number>,
                weight,
                axes,
              )
            : channel.fold
              ? channel.fold(pose[key], value, weight)
              : merged(channel, key, pose[key], channel.scale(value, weight));
        continue;
      }
      if (isMean(channel)) {
        foldMean(
          pose,
          key,
          slot,
          this.names.length,
          channel,
          value,
          weight,
          (delta as StagedDelta)[meansOwned] === true,
        );
        continue;
      }
      const bands = held.bands ?? bandsFor(held, slots.length);
      const band = bands[i];
      const on = this.passes(band === 0 ? undefined : band === 1, weight);
      const next = on ? 1 : 2;
      if (band !== next) {
        bands[i] = next;
        banded = true;
      }
      if (on) pose[key] = contributed(channel, key, pose[key], value);
    }
  } finally {
    // A later channel can throw after an earlier one changed its live band.
    if (banded) recordBands(this, subject, held);
  }
}

/** Clamps every bounded channel of a folded pose into its range, in place. */
export function clamp<I, O>(
  this: Mixer<I, O>,
  pose: Record<string, unknown>,
): Record<string, unknown> {
  for (const slot of this.bounded) {
    const key = this.names[slot] as string;
    if (pose[key] !== undefined)
      pose[key] = bound(this.channels[slot] as Channel<unknown>, pose[key]);
  }
  return pose;
}

/**
 * A folded value held to its channel's bounds: a number or a bigint clamped, and an array clamped in place, or
 * where the channel's `copy` freezes the arrays it makes, into a new one.
 */
export function bound(channel: Channel<unknown>, v: unknown): unknown {
  const bounds = channel.bounds as readonly [number, number];
  const [lo, hi] = bounds;
  if (typeof v === 'number') return v < lo ? lo : v > hi ? hi : v;
  if (typeof v === 'bigint') return clampBigInt(v, lo, hi);
  if (!indexed(v)) return v;
  return clampIndexed(channel, v, bounds);
}

/**
 * After a fold read a sharing voice for the subject numbered `slot`: keeps the weight it gave and
 * what the read left on its record, and gives the fold's place in `sharers`, which moves back where
 * the read made the voice share no more.
 */
export function shared<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  slot: number,
  rec: Subject<unknown>,
  q: number,
): number {
  if (voice.sharing) {
    // A projection numbers no subject, and keeps nothing by subject.
    if (slot < 0) return q;
    const lanes = this.lanes as Lanes<I, O>;
    (this.share as Share).weighAt(voice, slot, rec.weight, lanes.cap);
    (this.share as Share).shut(voice, rec, slot, lanes.cap);
    return q;
  }
  return shareAfter(this.sharers, voice.id);
}

/** The first sharing voice not yet read, after the last voice visited in cue order. */
export function shareAfter<I, O>(sharers: readonly Voice<I, O>[], id: number): number {
  let i = 0;
  while (i < sharers.length && (sharers[i] as Voice<I, O>).id <= id) i++;
  return i;
}

/** Which side of the merged cue order supplies the next record. */
export function chainFirst(
  linked: { id: number } | null | undefined,
  shared: { id: number } | undefined,
): boolean {
  return shared === undefined || (linked != null && linked.id <= shared.id);
}

/** The first linked record still to read after a callback changed the chain. */
export function chainAfter(head: Subject<unknown>, id: number): Subject<unknown> | null {
  let held: Subject<unknown> | null = head;
  while (held !== null && ((held.voice as Voice<unknown, unknown> | null)?.id ?? -Infinity) <= id)
    held = held.next;
  return held;
}

export function fold<I, O>(
  this: Mixer<I, O>,
  subject: I,
  out?: O,
  dry = false,
  except?: number,
): O {
  const pose = this.folded(subject, out, dry, except) as Record<string, unknown>;
  return (this.bounded.length === 0 ? pose : this.clamp(pose)) as O;
}

export function folded<I, O>(
  this: Mixer<I, O>,
  subject: I,
  out?: O,
  dry = false,
  except?: number,
): O {
  const head = this.linked(subject);
  const laned = this.linkedLaned;
  return this.foldWith(subject, out ?? this.pose(), head, laned, dry, except);
}

/**
 * A subject's chain, linked for this frame, and in `linkedLaned` whether its lanes answer for the
 * voices on them; a subject numbered since the frame's fill folds every voice, laned ones included.
 */
export function linked<I, O>(this: Mixer<I, O>, subject: I): Subject<unknown> | null {
  if (this.balls.length > 0 && this.ballsAt !== this.frame) takeBalls(this);
  const head = Number.isNaN(this.sampled) ? null : this.chain(subject);
  const lanes = this.lanes;
  // What `prepare` answers once this frame's qualify left nothing laned, without calling it.
  if (
    head !== null &&
    lanes !== null &&
    lanes.laned.length === 0 &&
    lanes.frameAt === this.sampled &&
    lanes.qualifiedVersion === this.version &&
    lanes.touched.length === 0 &&
    !lanes.filling &&
    lanes.arithmetic !== undefined &&
    sameArithmetic(lanes.arithmetic)
  ) {
    if (head.slot >= 0) lanes.per[head.slot * Per.SLOT + Per.GENERAL_PROBE] = ++lanes.probes;
    this.linkedLaned = false;
    return head;
  }
  this.linkedLaned =
    head !== null && lanes?.prepare(head.slot, subject, this.version, head) === true;
  return head;
}

/** The fold after a subject's chain is linked and its lanes asked whether it reads from them. */
export function foldWith<I, O>(
  this: Mixer<I, O>,
  subject: I,
  out: O,
  head: Subject<unknown> | null,
  laned: boolean,
  dry: boolean,
  except?: number,
): O {
  const pose = out as Record<string, unknown>;
  const lanes = this.lanes;
  const skip = laned ? (lanes as Lanes<I, O>).copies : null;
  for (let i = 0; i < this.names.length; i++) {
    if (skip?.[i]) continue;
    const channel = this.channels[i] as Channel<unknown>;
    const rest = channel.rest;
    const key = this.names[i] as string;
    if (rest === undefined) {
      if (key in pose) clearAbsent(pose, key);
      continue;
    }
    // A stock array channel never keeps the pose's array, so one a last fold left in `out` is ours.
    const held = this.reuses[i] && reusesHeld(channel) ? pose[key] : undefined;
    if (
      !(
        this.exclusive(pose, key, held) &&
        held !== rest &&
        held.length === (rest as unknown[]).length &&
        overwrite(held, rest as unknown[], held.length)
      )
    )
      writeField(pose, key, own(channel, rest));
  }
  if (head === null) return pose as O;
  // A subject owing lanes it just met folds those voices here, after the lanes' values.
  let owed = -1;
  if (laned) {
    const l = lanes as Lanes<I, O>;
    l.copy(head.slot, pose);
    if (l.owes(head.slot)) owed = head.slot;
    else if (l.alone(head.slot)) {
      stampRead(l.per, head.slot * Per.SLOT, l.now);
      if (l.pulling !== 0) l.readBy[head.slot] = 0;
      return pose as O;
    }
  }
  const outer = openLent();
  let held: Subject<unknown> | null = head;
  try {
    if (this.detours !== 0) {
      // It tells of its own throw.
      held = null;
      return this.foldDetour(subject, pose, head, laned, dry, except, owed);
    }
    const now = this.sampled;
    for (; held !== null; held = held.next) {
      const voice = held.voice as Voice<I, O> | null;
      if (voice === null || (laned && voice.laned && !this.owedBy(owed, voice))) continue;
      if (voice.id === except || voice.state === 'done') continue;
      const delta = this.read(voice, subject, now, dry, held);
      if (owed >= 0 && voice.laned) (lanes as Lanes<I, O>).paid(voice.id, owed, held.weight);
      if (!(this.w > 0) && !voice.bound?.finding && unband(held)) recordBands(this, subject, held);
      if (delta === null || this.w <= 0 || voice.muted) continue;
      this.apply(pose, voice, held, delta, this.w, subject);
    }
    if (laned) lanedRead(this, head.slot, null);
    return pose as O;
  } catch (err) {
    if (laned && held !== null) lanedRead(this, head.slot, held.voice as Voice<I, O> | null);
    throw err;
  } finally {
    closeLent(pose, outer);
  }
}

/**
 * A fold of the subject at `slot` that read its laned voices from the lanes is over: every voice read,
 * or up to `threw`. Only a pull under way asks, for what its fill changed ahead of the reads.
 */
export function lanedRead<I, O>(mix: Mixer<I, O>, slot: number, threw: Voice<I, O> | null): void {
  const lanes = mix.lanes as Lanes<I, O>;
  if (threw === null) {
    stampRead(lanes.per, slot * Per.SLOT, lanes.now);
    if (lanes.pulling !== 0) lanes.readBy[slot] = 0;
  } else if (lanes.pulling !== 0) lanes.early.broke(slot, threw.id);
}

/**
 * `foldWith`'s voices in a mix with a role or a voice sharing one record in it. The chain is taken
 * again where a voice stopped sharing since it was linked, as a patch call in this probe's fill can
 * make one do. With no role, the chain's records fold in voice order, and each voice sharing one
 * record, which is in no chain, before the first chain record that comes after it.
 */
export function foldDetour<I, O>(
  this: Mixer<I, O>,
  subject: I,
  pose: Record<string, unknown>,
  linkedHead: Subject<unknown>,
  laned: boolean,
  dry: boolean,
  except: number | undefined,
  owed: number,
): O {
  let head = linkedHead.version === this.version ? linkedHead : this.chain(subject);
  if (this.roleVoices !== 0) return this.foldRoles(subject, pose, head, laned, dry, except, owed);
  const now = this.sampled;
  const lanes = this.lanes;
  let held: Subject<unknown> | null = head;
  let q = 0;
  let reading: Voice<I, O> | null = null;
  try {
    while (held !== null || q < this.sharers.length) {
      const record = held;
      const linked = record?.voice as Voice<I, O> | null | undefined;
      const shared = this.sharers[q];
      const asShared = !chainFirst(linked, shared);
      const voice = asShared ? shared : linked;
      if (!asShared) held = held?.next ?? null;
      if (voice == null) continue;
      if (shared?.id === voice.id) q++;
      if (laned && voice.laned && !this.owedBy(owed, voice)) continue;
      if (voice.id === except || voice.state === 'done') continue;
      reading = voice;
      const nextShare = this.sharers[q];
      const version = this.version;
      if (asShared) {
        const rec = voice.state === 'pending' ? null : voice.everyone;
        if (rec === null) continue;
        const share = this.share as Share;
        const borrowed = share.borrow(voice, rec, head.slot);
        try {
          const delta = this.read(voice, subject, now, dry, borrowed);
          if (owed >= 0 && voice.laned)
            (lanes as Lanes<I, O>).paid(voice.id, owed, borrowed.weight);
          this.shared(voice, head.slot, borrowed, q);
          if (delta !== null && this.w > 0 && !voice.muted)
            this.apply(pose, voice, borrowed, delta, this.w, subject);
        } finally {
          share.giveBack(voice, rec, borrowed);
        }
      } else {
        if (record === null) continue;
        const delta = this.read(voice, subject, now, dry, record);
        if (owed >= 0 && voice.laned) (lanes as Lanes<I, O>).paid(voice.id, owed, record.weight);
        if (!(this.w > 0) && !voice.bound?.finding && unband(record))
          recordBands(this, subject, record);
        if (delta !== null && this.w > 0 && !voice.muted)
          this.apply(pose, voice, record, delta, this.w, subject);
      }
      if (version !== this.version) {
        head = this.chain(subject);
        held = chainAfter(head, voice.id);
      }
      if (this.sharers[q] !== nextShare) q = shareAfter(this.sharers, voice.id);
    }
  } catch (err) {
    if (laned && reading !== null) lanedRead(this, head.slot, reading);
    throw err;
  }
  if (laned) lanedRead(this, head.slot, null);
  return pose as O;
}

/** Whether the subject numbered `owed` reads laned `voice` from the general path this fill. */
export function owedBy<I, O>(this: Mixer<I, O>, owed: number, voice: Voice<I, O>): boolean {
  return owed >= 0 && (this.lanes as Lanes<I, O>).owesVoice(owed, voice.id);
}
