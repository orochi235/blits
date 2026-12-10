import { clone } from '../mix/debug/clone.js';
import type { Subject } from '../subject/subject.js';
import { isRested, wholeRecord } from '../voice/records/record.js';
import type { Voice } from '../voice/voice.js';

/** A sampled number the record holds: neither unset nor NaN, the record's none. */
function known(n: number | undefined): n is number {
  return n !== undefined && !Number.isNaN(n);
}

/** A subject's record as plain data, for a history store. */
export interface PackedRecord {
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
  sampleWeight?: number;
  sampleFrom?: number;
  stepped: number;
  ticks: number;
  rebuilt: number;
  copied?: true;
  metSeq?: number;
  lifeOrder?: number;
  /**
   * What `setting.keep` held, in the order its owners first kept it. An owner is code, which no
   * store keeps, and a voice revived from a descriptor has new ones; the same code keeps in the same
   * order, so each owner takes the next value on its first keep.
   */
  kept: unknown[] | null;
  keepSpans?: number[];
  base?: Record<string, unknown>;
  slope?: Record<string, unknown>;
  snaps?: [at: number, seq: number, held: PackedRecord][];
  inputs?: { at: number; seq: number; value: number }[];
  /** Its band state as each frame since memory's reach left it; absent from an older store. */
  bandLog?: [at: number, seq: number, bands: number[] | null, role: number[] | null][];
}

/** A voice's record of one subject as plain data, its patch's `pack` taking its state. */
export function packHeld<I, O>(
  voice: Voice<I, O>,
  h: Subject<unknown>,
  sample = false,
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
    kept: kept.length === 0 ? null : kept.map(clone),
  };
  if (h.keepSpans !== undefined || h.unkeptSpans !== undefined) {
    const spans = [...(h.kept?.keys() ?? [])].map((owner) => h.keepSpans?.get(owner) ?? 0);
    p.keepSpans = spans.concat(h.unkeptSpans ?? []);
  }
  if (isRested(h) && Number.isFinite(h.restedSeq)) p.restedSeq = h.restedSeq;
  if (h.rests !== undefined) p.rests = h.rests;
  if (h.state !== undefined) p.state = patch.pack ? patch.pack(h.state) : clone(h.state);
  if (sample && h.delta !== null) {
    p.sample = clone(h.delta);
    if (known(h.deltaWeight)) p.sampleWeight = h.deltaWeight;
    if (known(h.steppedFrom)) p.sampleFrom = h.steppedFrom;
  }
  if (h.copied) p.copied = true;
  if (h.metSeq >= 0 && Number.isFinite(h.metSeq)) p.metSeq = h.metSeq;
  if (h.lifeOrder !== undefined) p.lifeOrder = h.lifeOrder;
  if (h.base !== undefined) p.base = clone(h.base);
  if (h.slope !== undefined) p.slope = clone(h.slope);
  if (h.snaps !== undefined)
    p.snaps = h.snaps.map((s) => [s.at, s.seq, packHeld(voice, s.held, true)]);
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

/** A record made again from `packHeld`'s data, for `voice`. */
export function unpackHeld<I, O>(voice: Voice<I, O>, p: PackedRecord): Subject<unknown> {
  const patch = voice.patch;
  const bands = p.bands === null ? null : Uint8Array.from(p.bands);
  const h = wholeRecord(
    voice,
    p.reaches,
    'state' in p ? (patch.unpack ? patch.unpack(clone(p.state)) : clone(p.state)) : undefined,
  );
  if (p.sample !== undefined) {
    h.delta = clone(p.sample);
    h.deltaWeight = p.sampleWeight ?? p.weight;
    h.steppedFrom = p.sampleFrom ?? Number.NaN;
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
  if (p.metSeq !== undefined) h.metSeq = p.metSeq;
  h.lifeOrder = p.lifeOrder;
  if (p.kept !== null) h.unkept = p.kept.map(clone);
  h.unkeptSpans = p.keepSpans?.slice();
  if (p.base !== undefined) h.base = clone(p.base);
  if (p.slope !== undefined) h.slope = clone(p.slope);
  if (p.snaps !== undefined)
    h.snaps = p.snaps.map(([at, seq, held]) => ({ at, seq, held: unpackHeld(voice, held) }));
  if (p.inputs !== undefined) h.inputs = p.inputs.map((e) => ({ ...e }));
  if (p.bandLog !== undefined)
    h.bandLog = p.bandLog.map(([at, seq, bands, role]) => ({
      at,
      seq,
      bands: bands === null ? null : Uint8Array.from(bands),
      role: role === null ? null : Uint8Array.from(role),
    }));
  return h;
}
