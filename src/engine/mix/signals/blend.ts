import type { Setting, Signal } from '../../../types.js';
import { Store } from '../../history/seek/store.js';
import type { Subject } from '../../subject/subject.js';
import type { Voice } from '../../voice/voice.js';
import { stateful } from '../hosts.js';
import type { Mixer } from '../mixer.js';
import { watchBalls } from './around.js';
import { reading } from './reading.js';
import { reporters, shareOf } from './signals.js';
import { changedSince } from './sleepers.js';

/** A `mix.blend`'s one signal, read once for all its members. */
export interface Blend<I, O> {
  readonly role: symbol;
  by: Signal<I>;
  stops: number;
  readonly moved: (() => boolean) | undefined;
  reported: number;
  revision: number;
  localReported: number;
  localRevision: number;
  selectorKeeps: WeakSet<object>;
  restoring: boolean;
  members: Voice<I, O>[];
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
  /** The selector's `dt`, or with `capping` the time since the read before, capped if asked. */
  gap: number;
  capping: boolean;
}

export type RoleKey = string | symbol;

export const roleKey = <I, O>(voice: Voice<I, O>): RoleKey | undefined =>
  voice.blend?.of.role ?? voice.spec.role;

export function blendOf<I, O>(by: Signal<I>, stops: number, role = Symbol()): Blend<I, O> {
  return {
    role,
    by,
    stops,
    moved: watchBalls(by),
    reported: reading.inputs,
    revision: 0,
    localReported: reading.inputs,
    localRevision: 0,
    selectorKeeps: new WeakSet(),
    restoring: false,
    members: [],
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

/** Gives a projection's copies blends of their own, so its reads never overwrite the mix's. */
export function ownBlends<I, O>(voices: Voice<I, O>[]): void {
  const own = new Map<Blend<I, O>, Blend<I, O>>();
  for (const v of voices) {
    if (v.blend === null) continue;
    let of = own.get(v.blend.of);
    if (of === undefined) {
      of = blendOf(v.blend.of.by, v.blend.of.stops, v.blend.of.role);
      own.set(v.blend.of, of);
    }
    v.blend = { of, i: v.blend.i };
    of.members.push(v);
  }
}

/** Takes a retired voice out of its blend, which holds only the members still on the mix. */
export function unjoin<I, O>(voice: Voice<I, O>): void {
  const members = (voice.blend as { of: Blend<I, O> }).of.members;
  const i = members.indexOf(voice);
  if (i >= 0) members.splice(i, 1);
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
    of.frame = 0;
    of.restoring = true;
    of.subject = undefined;
    of.reads = new Store();
    of.frames = new Float64Array(0);
    of.inputs = new Float64Array(0);
    of.values = new Float64Array(0);
    of.members = [];
  }
  for (const voice of kept) voice.blend?.of.members.push(voice);
}

/** Forgets a dropped subject's reads, the last one's included, so the blend holds it no longer. */
export function unread<I, O>(of: Blend<I, O>, subject: I): void {
  of.reads.delete(subject);
  if (of.subject !== subject) return;
  of.subject = undefined;
  of.frame = Number.NaN;
}

/**
 * The setting a blend's selector is called with: the member's clock and host, its `keep` read only
 * if the selector asks. A class, not a literal with a getter: that made the `blend` bench row 1.7x
 * slower.
 */
class SelectorSetting implements Setting {
  readonly elapsed: number;
  readonly pass = 0;
  readonly weight = 0;
  readonly state = undefined;
  readonly host: unknown;
  readonly send: Setting['send'];

  constructor(
    readonly timestamp: number,
    private readonly gap: number,
    private readonly from: Setting<unknown>,
    /** The mix to cap `gap` by, null where `gap` is the `dt` already. */
    private readonly mix: { capped(gap: number): number } | null,
  ) {
    this.elapsed = timestamp;
    this.host = from.host;
    this.send = from.send;
  }

  /**
   * Capped only if the selector asks: `capped` called each read was not inlined into `blended`
   * and boxed what it returned, `blend` 10,000×3 157 kB a frame.
   */
  get dt(): number {
    return this.mix === null ? this.gap : this.mix.capped(this.gap);
  }

  get keep(): Setting['keep'] {
    return this.from.keep;
  }
}

function revision<I, O>(of: Blend<I, O>, lane: boolean): number {
  if (of.moved?.() === true) {
    of.revision++;
    of.localRevision++;
  }
  if (lane) {
    if (of.reported !== reading.inputs) {
      of.reported = reading.inputs;
      of.revision++;
    }
    return of.revision;
  }
  const before = of.localReported;
  if (before !== reading.inputs) {
    of.localReported = reading.inputs;
    for (const signal of reporters(of.by))
      if (changedSince(signal, before)) {
        of.localRevision++;
        break;
      }
  }
  return of.localRevision;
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
  const heard = revision(of, slot >= 0);
  if (slot < 0 && of.frame === frame && of.heard === heard && of.subject === subject)
    return shareOf(of.value, i, of.stops);
  const cell = of.reads.get(subject);
  if (slot < 0) {
    if (cell?.frame === frame && cell.heard === heard) return shareOf(cell.value, i, of.stops);
  } else if (slot >= of.frames.length) {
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
  const kept = reading.kept;
  const from = voice.setting;
  const timestamp = from.timestamp;
  let gap = from.dt;
  let capping = false;
  if (cell !== undefined) {
    capping = cell.frame === frame ? cell.capping : true;
    gap = cell.frame === frame ? cell.gap : Math.max(0, timestamp - cell.timestamp);
  }
  let k: number;
  try {
    k = of.by(subject, new SelectorSetting(timestamp, gap, from, capping ? this : null));
  } finally {
    if (!this.projecting && (reading.kept !== kept || (of.restoring && cell === undefined)))
      this.shareKept(
        of,
        voice,
        subject,
        held,
        reading.kept - kept,
        of.restoring && cell === undefined,
      );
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
    of.reads.set(subject, { frame, heard, value: k, timestamp, gap, capping });
  else {
    cell.frame = frame;
    cell.heard = heard;
    cell.value = k;
    cell.timestamp = timestamp;
    cell.gap = gap;
    cell.capping = capping;
  }
  return shareOf(k, i, of.stops);
}

/** What `laneRead` answers where lanes made no read yet: no share is negative, while NaN is a read. */
export const UNREAD = -1;

/** A blend member's share of the read lanes made of its signal for subject `slot` this frame; `UNREAD` for none. */
export function laneRead<I, O>(this: Mixer<I, O>, voice: Voice<I, O>, slot: number): number {
  const { of, i } = voice.blend as { of: Blend<I, O>; i: number };
  return slot < of.frames.length &&
    of.frames[slot] === this.frame &&
    of.inputs[slot] === revision(of, true)
    ? shareOf(of.values[slot] as number, i, of.stops)
    : UNREAD;
}

/**
 * A blend's signal kept state on one member's record, its last `added` entries: the others'
 * records for the subject take those same entries, and only those, so whichever member reads next
 * steps it, every member leaves its lane, and each member's patch keeps its own state.
 */
export function shareKept<I, O>(
  this: Mixer<I, O>,
  of: Blend<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  added: number,
  restored = false,
): void {
  const kept = held.kept === null ? [] : [...held.kept];
  const fresh = added === 0 ? [] : kept.slice(-added);
  for (const [owner] of fresh) of.selectorKeeps.add(owner);
  const entries = restored ? kept.filter(([owner]) => of.selectorKeeps.has(owner)) : fresh;
  if (entries.length === 0) return;
  for (const m of of.members) {
    const h = m === voice ? undefined : (m.subjects.get(subject) as Subject<unknown> | undefined);
    if (h?.reaches) {
      h.kept ??= new Map();
      for (let i = 0; i < entries.length; i++) {
        const [owner, state] = entries[i] as [object, unknown];
        if (h.kept.has(owner)) {
          if (restored) h.kept.set(owner, state);
          continue;
        }
        h.kept.set(owner, state);
        const span = held.keepSpans?.get(owner) ?? 0;
        let copied = 0;
        for (let j = i + 1; j <= i + span && j < entries.length; j++) {
          const next = entries[j] as [object, unknown];
          if (!h.kept.has(next[0])) copied++;
        }
        if (copied > 0) {
          h.keepSpans ??= new Map();
          h.keepSpans.set(owner, copied);
        }
      }
    }
    stateful(this, m, subject);
  }
}
