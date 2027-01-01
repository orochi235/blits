import { type PackedBatches, packBatches, unpackBatches } from '../fold/step-batches.js';
import { cloneApart } from '../mix/debug/clone.js';
import type { Mixer } from '../mix/mixer.js';
import type { Reads } from '../mix/signals/taps.js';
import type { Subject } from '../subject/subject.js';
import { isRested, wholeRecord } from '../voice/records/record.js';
import type { Voice } from '../voice/voice.js';
import type { ArchivedPose, ArchivePoses } from './pose-archive.js';

/** A sampled number the record holds: neither unset nor NaN, the record's none. */
function known(n: number | undefined): n is number {
  return n !== undefined && !Number.isNaN(n);
}

/** Owner IDs remain meaningful while the original patch and its owners are alive. */
class KeepOwners {
  readonly scope = `${keepSession}:${++scopeCount}`;
  readonly owners = new Map<number, WeakRef<object>>();
  private readonly ids = new WeakMap<object, number>();
  private readonly released = new FinalizationRegistry<number>((id) => this.owners.delete(id));
  private next = 0;

  idOf(owner: object): number {
    const had = this.ids.get(owner);
    if (had !== undefined) return had;
    const id = ++this.next;
    this.ids.set(owner, id);
    this.owners.set(id, new WeakRef(owner));
    this.released.register(owner, id);
    return id;
  }
}

const keepSession = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
let scopeCount = 0;
const keepOwners = new WeakMap<object, KeepOwners>();

/** A subject's record as plain data, for a history store. */
export interface PackedRecord {
  /** For a paged checkpoint, its frame’s mutation boundary. */
  snapDrop?: number;
  reaches: boolean;
  delay: number;
  since: number;
  shown: number;
  weight: number;
  rested: boolean;
  restedAt: number;
  /** The start frame, absent on packs made before rests tracked it. */
  restedSeq?: number;
  rests?: Subject<unknown>['rests'];
  bands: number[] | null;
  state?: unknown;
  /** The delta already emitted when this sample kept its state. */
  sample?: Record<string, unknown>;
  /** Session references shared by the archived sample, base and slope. */
  pose?: ArchivedPose;
  sampleWeight?: number;
  stepWeight?: number;
  stepWeightAt?: number;
  sampleFrom?: number;
  sampleFromAt?: number;
  sampleFromSeq?: number;
  stepped: number;
  ticks: number;
  rebuilt: number;
  copied?: true;
  /** A copy's seeks seen, where it had seen any; absent from an older store. */
  seeks?: number;
  metSeq?: number;
  lifeOrder?: number;
  /**
   * What `setting.keep` held, in call-entry order for old packs and patches rebuilt from a descriptor.
   * A pack from a live patch also records its owners’ identities for restoration in any call order,
   * 0 for a value no owner has asked for since an earlier restore, which stays in call order.
   */
  kept: unknown[] | null;
  keepSpans?: number[];
  keepScope?: string;
  keepIds?: number[];
  base?: Record<string, unknown>;
  slope?: Record<string, unknown>;
  snaps?: [at: number, seq: number, held: PackedRecord, dropOrder?: number][];
  inputs?: { at: number; seq: number; value: number | Reads }[];
  /** Its band state as each frame since memory's reach left it; absent from an older store. */
  bandLog?: [at: number, seq: number, bands: number[] | null, role: number[] | null][];
  /**
   * The reads its capped steps were taken in, for a copy those up to the next one; absent where
   * no cap applied, and from an older store.
   */
  batches?: PackedBatches;
}

/** A record as a voice or a leaving pages it whole, with the reads its capped steps were taken in. */
export function packWhole<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  h: Subject<unknown>,
): PackedRecord {
  const p = packHeld(voice, h, false, mix.transport.pager?.poses);
  const batches = packBatches(mix, h);
  if (batches !== undefined) p.batches = batches;
  return p;
}

/** A voice's record of one subject as plain data, its patch's `pack` taking its state. */
export function packHeld<I, O>(
  voice: Voice<I, O>,
  h: Subject<unknown>,
  sample = false,
  poses?: ArchivePoses,
): PackedRecord {
  const patch = voice.patch;
  const kept = [...(h.kept?.values() ?? []), ...(h.unkept ?? [])];
  const p: PackedRecord = {
    reaches: h.reaches,
    delay: h.delay,
    since: h.since,
    shown: h.shown,
    weight: h.weight,
    rested: isRested(h),
    restedAt: h.restedAt,
    bands: h.bands === null ? null : Array.from(h.bands),
    stepped: h.stepped,
    ticks: h.ticks,
    rebuilt: h.rebuilt,
    kept: kept.length === 0 ? null : cloneApart(kept),
  };
  if (h.kept !== null && h.kept.size > 0) {
    let owners = keepOwners.get(patch);
    if (owners === undefined) {
      owners = new KeepOwners();
      keepOwners.set(patch, owners);
    }
    p.keepScope = owners.scope;
    p.keepIds = Array.from(h.kept.keys(), (owner) => owners.idOf(owner));
    for (let i = p.keepIds.length; i < kept.length; i++) p.keepIds.push(0);
  }
  if (h.keepSpans !== undefined || h.unkeptSpans !== undefined) {
    const spans = [...(h.kept?.keys() ?? [])].map((owner) => h.keepSpans?.get(owner) ?? 0);
    p.keepSpans = spans.concat(h.unkeptSpans ?? []);
  }
  if (isRested(h) && Number.isFinite(h.restedSeq)) p.restedSeq = h.restedSeq;
  if (h.rests !== undefined) p.rests = h.rests;
  if (h.state !== undefined) p.state = cloneApart(patch.pack ? patch.pack(h.state) : h.state);
  const delta = sample ? (h.delta ?? undefined) : undefined;
  if (poses === undefined) {
    if (delta !== undefined) p.sample = cloneApart(delta);
    if (h.base !== undefined) p.base = cloneApart(h.base);
    if (h.slope !== undefined) p.slope = cloneApart(h.slope);
  } else if (delta !== undefined || h.base !== undefined || h.slope !== undefined) {
    const pose = poses.pack({ sample: delta, base: h.base, slope: h.slope });
    if (pose.refs.length === 0) Object.assign(p, pose.channels);
    else p.pose = pose;
  }
  if (delta !== undefined) {
    if (known(h.deltaWeight)) p.sampleWeight = h.deltaWeight;
    if (known(h.stepWeight) && known(h.stepWeightAt)) {
      p.stepWeight = h.stepWeight;
      p.stepWeightAt = h.stepWeightAt;
    }
    if (known(h.steppedFrom)) p.sampleFrom = h.steppedFrom;
    if (known(h.steppedFromAt)) p.sampleFromAt = h.steppedFromAt;
    if (h.steppedFromSeq !== undefined && h.steppedFromSeq >= 0) p.sampleFromSeq = h.steppedFromSeq;
  }
  if (h.copied) p.copied = true;
  if (sample && h.seeks !== 0) p.seeks = h.seeks;
  if (h.metSeq >= 0) p.metSeq = h.metSeq;
  if (h.lifeOrder !== undefined) p.lifeOrder = h.lifeOrder;
  if (h.snaps !== undefined)
    p.snaps = h.snaps.map((s) => [s.at, s.seq, packHeld(voice, s.held, true, poses), s.dropOrder]);
  if (h.inputs !== undefined) p.inputs = h.inputs.map((e) => ({ ...e }));
  if (h.bandLog !== undefined)
    p.bandLog = h.bandLog.map((e) => [
      e.at,
      e.seq,
      e.bands && Array.from(e.bands),
      e.role && Array.from(e.role),
    ]);
  return p;
}

/** A record made again from `packHeld`'s data, for `voice`; `mix` takes the reads paged with it. */
export function unpackHeld<I, O>(
  voice: Voice<I, O>,
  p: PackedRecord,
  mix?: Mixer<I, O>,
): Subject<unknown> {
  const patch = voice.patch;
  const bands = p.bands === null ? null : Uint8Array.from(p.bands);
  const h = wholeRecord(
    voice,
    p.reaches,
    'state' in p
      ? patch.unpack
        ? patch.unpack(cloneApart(p.state))
        : cloneApart(p.state)
      : undefined,
  );
  const pose = p.pose;
  const channels =
    pose === undefined
      ? { sample: cloneApart(p.sample), base: cloneApart(p.base), slope: cloneApart(p.slope) }
      : mix?.transport.pager?.poses.unpack(pose);
  if (channels?.sample !== undefined) {
    h.delta = channels.sample;
    h.deltaWeight = p.sampleWeight ?? p.weight;
    h.stepWeight = p.stepWeight ?? Number.NaN;
    h.stepWeightAt = p.stepWeightAt ?? Number.NaN;
    h.steppedFrom = p.sampleFrom ?? Number.NaN;
    h.steppedFromAt = p.sampleFromAt ?? Number.NaN;
    h.steppedFromSeq = p.sampleFromSeq ?? -1;
  }
  h.delay = p.delay;
  h.since = p.since;
  h.shown = p.shown;
  h.weight = p.weight;
  h.restedAt = p.restedAt;
  if (isRested(h)) h.restedSeq = p.restedSeq ?? Number.NEGATIVE_INFINITY;
  h.rests = p.rests;
  h.bands = bands;
  h.stepped = p.stepped;
  h.ticks = p.ticks;
  h.rebuilt = p.rebuilt;
  h.copied = p.copied === true;
  if (p.seeks !== undefined) h.seeks = p.seeks;
  if (p.metSeq !== undefined) h.metSeq = p.metSeq;
  h.lifeOrder = p.lifeOrder;
  if (p.kept !== null) restoreKeeps(patch, h, p, cloneApart(p.kept));
  if (channels?.base !== undefined) h.base = channels.base;
  if (channels?.slope !== undefined) h.slope = channels.slope;
  if (p.snaps !== undefined)
    h.snaps = p.snaps.map(([at, seq, held, dropOrder]) => ({
      at,
      seq,
      dropOrder,
      held: unpackHeld(voice, held, mix),
    }));
  if (p.inputs !== undefined) h.inputs = p.inputs.map((e) => ({ ...e }));
  if (p.bandLog !== undefined)
    h.bandLog = p.bandLog.map(([at, seq, bands, role]) => ({
      at,
      seq,
      bands: bands === null ? null : Uint8Array.from(bands),
      role: role === null ? null : Uint8Array.from(role),
    }));
  if (p.batches !== undefined && mix !== undefined) unpackBatches(mix, h, p.batches);
  return h;
}

function restoreKeeps(patch: object, h: Subject<unknown>, p: PackedRecord, kept: unknown[]): void {
  const owners = keepOwners.get(patch);
  if (owners === undefined || p.keepScope !== owners.scope || p.keepIds?.length !== kept.length) {
    h.unkept = kept;
    h.unkeptSpans = p.keepSpans?.slice();
    return;
  }
  const live = p.keepIds.map((id) => owners.owners.get(id)?.deref());
  // Prefix counts let every retained owner measure its subtree in the compacted keep order.
  const count = [0];
  for (const [i, owner] of live.entries())
    count.push((count[i] ?? 0) + (owner === undefined ? 0 : 1));
  for (const [i, id] of p.keepIds.entries()) {
    if (id === 0) {
      // The values no owner had claimed come last, in call order.
      h.unkept = kept.slice(i);
      h.unkeptSpans = p.keepSpans?.slice(i);
      return;
    }
    const owner = live[i];
    if (owner === undefined) continue;
    h.kept ??= new Map();
    h.kept.set(owner, kept[i]);
    const through = Math.min(i + 1 + (p.keepSpans?.[i] ?? 0), kept.length);
    const span = (count[through] ?? 0) - (count[i + 1] ?? 0);
    if (span > 0) {
      h.keepSpans ??= new Map();
      h.keepSpans.set(owner, span);
    }
  }
}
