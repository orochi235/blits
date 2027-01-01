import type { Setting, Signal } from '../../../types.js';
import { confirmedAt } from '../../fold/weigh.js';
import { Filled, Store } from '../../history/seek/store.js';
import type { Subject } from '../../subject/subject.js';
import { slotOf } from '../../voice/records/chain.js';
import { keepAside, SelectorSetting } from '../../voice/sample-setting.js';
import type { Voice } from '../../voice/voice.js';
import { cloneApart } from '../debug/clone.js';
import { stateful } from '../hosts.js';
import type { Mixer } from '../mixer.js';
import { watchBalls } from './around.js';
import { type Bound, inBound } from './bound.js';
import { reading } from './reading.js';
import { reporterChangedSince, shareOf } from './signals.js';
import type { Reads } from './taps.js';

/** A `mix.blend`'s one signal, read once for all its members. */
export interface Blend<I, O> {
  /** The number an outline names it by, which no other blend on the transport has. */
  readonly id: number;
  readonly role: symbol;
  by: Signal<I>;
  stops: number;
  readonly moved: ((remember?: boolean) => boolean) | undefined;
  reported: number;
  revision: number;
  selectorKeys: WeakMap<object, object>;
  selectorKeeps: WeakSet<object>;
  hasKeeps: boolean;
  restoring: boolean;
  followersMoving: number;
  readMoving: number;
  members: Voice<I, O>[];
  ballBound: Bound<I, O> | undefined;
  /** The general path's last read: its frame, selector revision then, its subject, and the value. */
  frame: number;
  heard: number;
  subject: I | undefined;
  value: number;
  /** Each subject's last selector read and its sampling gap, across both fold paths. */
  reads: Store<I, Read>;
  /** Lanes' reads by subject number: the frame each is from, selector revision then, and the value. */
  frames: Float64Array;
  inputs: Float64Array;
  values: Float64Array;
}

interface Read {
  frame: number;
  heard: number;
  value: number;
  timestamp: number;
  confirmed: number;
  provisional: boolean;
  moving: number;
  /** The selector's `dt`, or with `capping` the time since the read before, capped if asked. */
  gap: number;
  capping: boolean;
  keeps?: SelectorKeeps;
  /** What history recorded of this read, for the other members to record too; undefined until it has. */
  taken: Reads | 'whole' | undefined;
}

type SelectorKeeps = Map<object, { state: unknown; span: number }>;

export type RoleKey = string | symbol;

export const roleKey = <I, O>(voice: Voice<I, O>): RoleKey | undefined =>
  voice.blend?.of.role ?? voice.spec.role;

export function blendOf<I, O>(
  id: number,
  by: Signal<I>,
  stops: number,
  role = Symbol(),
): Blend<I, O> {
  return {
    id,
    role,
    by,
    stops,
    moved: watchBalls(by),
    reported: reading.inputs,
    revision: 0,
    selectorKeys: new WeakMap(),
    selectorKeeps: new WeakSet(),
    hasKeeps: false,
    restoring: false,
    followersMoving: 0,
    readMoving: 0,
    members: [],
    ballBound: undefined,
    frame: 0,
    heard: 0,
    subject: undefined,
    value: 0,
    reads: new Store(),
    frames: new Float64Array(0),
    inputs: new Float64Array(0),
    values: new Float64Array(0),
  };
}

/** A voice cued as one of a blend's members. */
export type BlendMember<I, O> = Voice<I, O> & { blend: { of: Blend<I, O> } };

/** Gives a projection's copies blends of their own, so its reads never overwrite the mix's. */
export function ownBlends<I, O>(
  voices: Voice<I, O>[],
  current?: { live: Mixer<I, O>; copy: number; reuse: boolean },
): void {
  const own = new Map<Blend<I, O>, Blend<I, O>>();
  for (const v of voices) {
    if (v.blend === null) continue;
    ownBlend(own, v as BlendMember<I, O>, current).members.push(v);
  }
}

/** Gives one copy its projection's own blend, kept in `own` by the live one, without listing it there. */
export function ownBlend<I, O>(
  own: Map<Blend<I, O>, Blend<I, O>>,
  v: BlendMember<I, O>,
  current?: { live: Mixer<I, O>; copy: number; reuse: boolean },
): Blend<I, O> {
  const live = v.blend.of;
  let of = own.get(live);
  if (of === undefined) {
    of = blendOf(live.id, live.by, live.stops, live.role);
    of.hasKeeps = live.hasKeeps;
    of.selectorKeys = live.selectorKeys;
    of.selectorKeeps = live.selectorKeeps;
    if (current !== undefined) {
      of.reported = live.reported;
      of.revision = live.revision + (live.moved?.(false) === true ? 1 : 0);
      const { live: source, copy, reuse } = current;
      const frame = source.frame;
      of.reads = new Filled((subject) => {
        const cell = live.reads.get(subject);
        if (cell === undefined || cell.frame > frame) return undefined;
        const keeps = cell.keeps;
        const confirmed = confirmedRead(source, cell, subject, -1);
        const fresh = reuse && cell.frame === frame;
        return {
          ...cell,
          frame: fresh ? copy : Number.NaN,
          confirmed,
          provisional: true,
          keeps: keeps === undefined ? undefined : copySelectorKeeps(keeps),
        };
      });
    }
    own.set(live, of);
  }
  v.blend = { ...v.blend, of };
  if (v.bound !== null && v.spec.within === undefined) of.ballBound ??= v.bound;
  return of;
}

function clearReads<I, O>(of: Blend<I, O>): void {
  of.frame = Number.NaN;
  of.subject = undefined;
  of.reads = new Store();
  of.followersMoving = 0;
  of.frames = new Float64Array(0);
  of.inputs = new Float64Array(0);
  of.values = new Float64Array(0);
}

/** Takes a retired voice out of its blend, which holds only the members still on the mix. */
export function unjoin<I, O>(voice: Voice<I, O>): void {
  const { of } = voice.blend as { of: Blend<I, O> };
  const { members } = of;
  const i = members.indexOf(voice);
  if (i < 0) return;
  members.splice(i, 1);
  // All members after the first stop share this implicit bound and stay in cue order.
  if (of.ballBound?.voice === voice) of.ballBound = members.at(-1)?.bound ?? undefined;
  if (members.length === 0) clearReads(of);
}

/**
 * After a seek, clears every blend's reads and lists as its members the voices back on the mix,
 * `kept`, in cue order; `gone` are those that left.
 */
export function rejoin<I, O>(kept: Voice<I, O>[], gone: Voice<I, O>[]): void {
  const seen = new Set<Blend<I, O>>();
  for (const voice of [...kept, ...gone]) {
    const of = voice.blend?.of;
    if (of === undefined || seen.has(of)) continue;
    seen.add(of);
    clearReads(of);
    of.restoring = true;
    of.members = [];
    of.ballBound = undefined;
  }
  for (const voice of kept) {
    const of = voice.blend?.of;
    if (of === undefined) continue;
    of.members.push(voice);
    if (voice.bound !== null && voice.spec.within === undefined) of.ballBound ??= voice.bound;
  }
}

/** Forgets a dropped subject's reads, the last one's included, so the blend holds it no longer. */
export function unread<I, O>(of: Blend<I, O>, subject: I): void {
  of.followersMoving -= of.reads.get(subject)?.moving ?? 0;
  of.reads.delete(subject);
  if (of.subject !== subject) return;
  of.subject = undefined;
  of.frame = Number.NaN;
}

function revision<I, O>(of: Blend<I, O>): number {
  if (of.moved?.() === true) of.revision++;
  const before = of.reported;
  if (before !== reading.inputs) {
    of.reported = reading.inputs;
    if (reporterChangedSince(of.by, before)) of.revision++;
  }
  return of.revision;
}

const fresh = (frame: number | undefined, heard: number | undefined, now: number, rev: number) =>
  frame === now && heard === rev;

/** Makes room for lanes' read of subject `slot`. */
function reserve<I, O>(of: Blend<I, O>, slot: number): void {
  if (slot < of.frames.length) return;
  const size = Math.max(slot + 1, of.frames.length * 2, 64);
  const frames = new Float64Array(size);
  const inputs = new Float64Array(size);
  const values = new Float64Array(size);
  frames.set(of.frames);
  inputs.set(of.inputs);
  values.set(of.values);
  of.frames = frames;
  of.inputs = inputs;
  of.values = values;
}

/** Moves lanes' read of a subject in `frame`, if they made one, to the subject's new number. */
export function moveRead<I, O>(of: Blend<I, O>, frame: number, from: number, to: number): void {
  if (from >= of.frames.length || of.frames[from] !== frame) return;
  reserve(of, to);
  of.frames[to] = frame;
  // Of the inputs it was read under, so one that has moved since still asks again.
  of.inputs[to] = of.inputs[from] as number;
  of.values[to] = of.values[from] as number;
  of.frames[from] = Number.NaN;
}

/** A fill is a selector sample only once a probe has taken the subject at that time. */
function confirmedRead<I, O>(mix: Mixer<I, O>, cell: Read, subject: I, slot: number): number {
  return cell.provisional
    ? confirmedAt(
        mix,
        slot < 0 && mix.lanes !== null ? slotOf(mix, subject) : slot,
        cell.timestamp,
        cell.confirmed,
      )
    : cell.timestamp;
}

/** The live selector can move inside the frame’s ball, whose cutoff all members share. */
function insideSelector<I, O>(mix: Mixer<I, O>, of: Blend<I, O>, subject: I): boolean {
  return of.ballBound === undefined || inBound(mix, of.ballBound, subject);
}

/** A blend member's share of its signal's read for this subject this frame, made by the first to ask. */
export function blended<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  slot: number,
): number {
  const { of, i } = voice.blend as { of: Blend<I, O>; i: number };
  const frame = this.frame;
  const heard = revision(of);
  if (slot < 0 && fresh(of.frame, of.heard, frame, heard) && of.subject === subject)
    return shareOf(of.value, i, of.stops);
  const cell = of.reads.get(subject);
  if (slot >= 0) reserve(of, slot);
  if (cell !== undefined && fresh(cell.frame, cell.heard, frame, heard)) {
    if (slot < 0 || this.lanes?.meeting === true) cell.provisional = false;
    if (slot >= 0) {
      of.frames[slot] = frame;
      of.inputs[slot] = heard;
      of.values[slot] = cell.value;
    }
    return shareOf(cell.value, i, of.stops);
  }
  const kept = reading.kept;
  const from = voice.setting;
  const timestamp = from.timestamp;
  let gap = from.dt;
  let capping = false;
  const confirmed = cell === undefined ? Number.NaN : confirmedRead(this, cell, subject, slot);
  const provisional = slot >= 0 && this.lanes?.meeting === false;
  if (cell !== undefined && (cell.frame === frame || !Number.isNaN(confirmed))) {
    capping = cell.frame === frame ? cell.capping : true;
    gap = cell.frame === frame ? cell.gap : Math.max(0, timestamp - confirmed);
    // Its members' bounds can have kept it from the selector while the subject was read.
    if (voice.bound !== null && cell.frame !== frame) gap = Math.min(gap, from.dt);
  }
  // As `capped`, written out: called each read, that was not inlined here and boxed what it
  // returned, `blend` 10,000×3 157 kB a frame.
  let dt = gap;
  if (capping) {
    const cap = this.opts.maxDt;
    if (this.reducedNow) dt = Number.POSITIVE_INFINITY;
    else if (cap !== undefined && gap > cap) dt = cap;
  }
  let keeps = cell?.keeps;
  if (keeps !== undefined) putKeeps(held, keeps);
  let k: number;
  const outerMoving = of.readMoving;
  const previousMoving = cell?.moving ?? 0;
  of.readMoving = previousMoving;
  let moving = previousMoving;
  try {
    try {
      k = insideSelector(this, of, subject)
        ? of.by(subject, new SelectorSetting(timestamp, dt, from, from.selectorKeep))
        : 0;
    } finally {
      moving = of.readMoving;
      of.readMoving = outerMoving;
      of.followersMoving += moving - previousMoving;
      const added = reading.kept - kept;
      if (added !== 0 || of.hasKeeps)
        keeps = this.shareKept(of, voice, subject, held, added, keeps);
    }
  } catch (error) {
    // A failed selector leaves its kept state, but certifies no sample.
    if (cell === undefined) {
      of.reads.set(subject, {
        frame: Number.NaN,
        heard: Number.NaN,
        value: Number.NaN,
        timestamp: Number.NaN,
        confirmed: Number.NaN,
        provisional: false,
        moving,
        gap: Number.NaN,
        capping: false,
        keeps,
        taken: undefined,
      });
    } else {
      cell.moving = moving;
      cell.keeps = keeps;
    }
    throw error;
  }
  if (slot < 0) {
    of.frame = frame;
    of.heard = heard;
    of.subject = subject;
    of.value = k;
  } else {
    of.frames[slot] = frame;
    of.inputs[slot] = heard;
    of.values[slot] = k;
  }
  if (cell === undefined)
    of.reads.set(subject, {
      frame,
      heard,
      value: k,
      timestamp,
      confirmed,
      provisional,
      moving,
      gap,
      capping,
      keeps,
      taken: undefined,
    });
  else {
    cell.frame = frame;
    cell.heard = heard;
    cell.value = k;
    cell.timestamp = timestamp;
    cell.confirmed = confirmed;
    cell.provisional = provisional;
    cell.moving = moving;
    cell.gap = gap;
    cell.capping = capping;
    cell.keeps = keeps;
    cell.taken = undefined;
  }
  return shareOf(k, i, of.stops);
}

/** `blended` for a read that leaves nothing behind: this frame's read of the subject, or one made aside. */
export function blendedAhead<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  setting: Setting<unknown>,
): number {
  const { of, i } = voice.blend as { of: Blend<I, O>; i: number };
  const cell = of.reads.get(subject);
  if (cell !== undefined && fresh(cell.frame, cell.heard, mix.frame, revision(of)))
    return shareOf(cell.value, i, of.stops);
  const value = insideSelector(mix, of, subject)
    ? of.by(subject, selectorAside(mix, voice, subject, setting))
    : 0;
  return shareOf(value, i, of.stops);
}

/** The setting a blend's selector is called with aside, from a member's. */
export function selectorAside<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  setting: Setting<unknown>,
): SelectorSetting {
  const { of } = voice.blend as { of: Blend<I, O> };
  const cell = of.reads.get(subject);
  const { timestamp } = setting;
  const confirmed = cell === undefined ? Number.NaN : confirmedRead(mix, cell, subject, -1);
  const dt =
    cell === undefined || (cell.frame !== mix.frame && Number.isNaN(confirmed))
      ? setting.dt
      : cell.frame === mix.frame
        ? cell.capping
          ? mix.capped(cell.gap)
          : cell.gap
        : mix.capped(
            Math.max(
              0,
              voice.bound === null
                ? timestamp - confirmed
                : Math.min(timestamp - confirmed, setting.dt),
            ),
          );
  const keeps = cell?.keeps;
  let keep = setting.keep;
  if (keeps !== undefined) {
    const aside = keepAside(new Map([...keeps].map(([owner, { state }]) => [owner, state])));
    keep = (owner, init) => (keeps.has(owner) ? aside(owner, init) : setting.keep(owner, init));
  }
  return new SelectorSetting(timestamp, dt, setting, scopedKeep(of, keep));
}

/** What `laneRead` answers where lanes made no read yet: no share is negative, while NaN is a read. */
export const UNREAD = -1;

/** A blend member's share of the read lanes made of its signal for subject `slot` this frame; `UNREAD` for none. */
export function laneRead<I, O>(this: Mixer<I, O>, voice: Voice<I, O>, slot: number): number {
  const { of, i } = voice.blend as { of: Blend<I, O>; i: number };
  return slot < of.frames.length &&
    of.frames[slot] === this.frame &&
    fresh(of.frames[slot], of.inputs[slot], this.frame, revision(of))
    ? shareOf(of.values[slot] as number, i, of.stops)
    : UNREAD;
}

/** Give selector entries private keys while preserving their place in each member's record. */
export function scopedKeep<I, O>(of: Blend<I, O>, keep: Setting['keep']): Setting['keep'] {
  return (owner, init) => {
    let key = of.selectorKeys.get(owner);
    if (key === undefined) {
      key = {};
      of.selectorKeys.set(owner, key);
      of.selectorKeeps.add(key);
    }
    return keep(key, init);
  };
}

function copySelectorKeeps(keeps: SelectorKeeps): SelectorKeeps {
  const entries = [...keeps];
  const values = cloneApart(entries.map(([, value]) => value));
  return new Map(
    entries.map(([owner], i) => [owner, values[i] as { state: unknown; span: number }]),
  );
}

function putKeeps(held: Subject<unknown>, entries: SelectorKeeps): void {
  const kept = held.kept ?? new Map<object, unknown>();
  held.kept = kept;
  for (const [owner, { state, span }] of entries) {
    if (!kept.has(owner) || kept.get(owner) !== state) kept.set(owner, state);
    if (span > 0) {
      held.keepSpans ??= new Map();
      held.keepSpans.set(owner, span);
    } else held.keepSpans?.delete(owner);
  }
}

/**
 * Owns the selector's kept entries across member rebuilds. Each reaching member's record
 * carries them into history and into the next projection stop alongside its own patch state.
 */
export function shareKept<I, O>(
  this: Mixer<I, O>,
  of: Blend<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  added: number,
  keeps?: SelectorKeeps,
): SelectorKeeps | undefined {
  const restored = keeps === undefined;
  if ((restored || added > 0) && held.kept !== null) {
    for (const [owner, state] of held.kept) {
      if (!of.selectorKeeps.has(owner)) continue;
      keeps ??= new Map();
      keeps.set(owner, { state, span: held.keepSpans?.get(owner) ?? 0 });
    }
  }
  if (keeps === undefined) return undefined;
  of.hasKeeps = true;
  for (const m of of.members) {
    const h = m === voice ? undefined : m.subjects.get(subject);
    if (h?.reaches) putKeeps(h, keeps);
    if (!this.projecting && (added > 0 || (restored && of.restoring))) stateful(this, m, subject);
  }
  return keeps;
}
