import type { KeyLeaving } from '../../values/motion/key-bend.js';
import type { StepClock } from '../fold/step-clock.js';
import { type Cut, within } from '../history/seek/cut.js';
import type { Stamp } from '../history/seek/restored.js';
import type { RoleKey } from '../mix/signals/blend.js';
import type { Reads } from '../mix/signals/taps.js';
import type { Woke } from '../time/transport/doze.js';

/**
 * A subject's record as it left a voice, faded out of it or dropped: the mix time and frame it
 * left at, and `sync` where it shows in its own frame: left in the frame's sync, or before anything
 * read the mix that frame.
 */
export interface Left<I> {
  dropOrder?: number;
  subject: I;
  at: number;
  seq: number;
  order?: number;
  sync: boolean;
  held: Subject<unknown> | null;
  /**
   * The voice's fade of the subject as it stood on leaving, which a seek or read back to before
   * puts back: its ramp out, while running, or its having faded out.
   */
  ramp: Parting | null;
  parted: Parted | null;
}

/** A subject's ramp out of one voice: when it began, how long it runs, and the frame it was asked in. */
export interface Parting {
  at: number;
  over: number;
  seq: number;
  early?: boolean;
  /** As `Ramp.waking`. */
  waking?: boolean;
  /** As `Waking.woke`. */
  woke?: Woke;
  /** As `Waking.cut`. */
  cut?: boolean;
  /** For one that took the place of a ramp begun in a sleep: that ramp, and the frame it woke in. */
  asked?: { ramp: Parting; seq: number };
}

/** A subject's ramp as it stood at `cut`: still waiting for a wake that came after it. */
export function rampThen(r: Parting, cut: Cut): Parting {
  const { asked } = r;
  return asked !== undefined && !within(cut, asked.seq, true) ? asked.ramp : r;
}

/** A completed spell at rest and the frame that brought the subject back. */
export type Rest = [
  restedAt: number,
  riseAt: number,
  seq: number,
  early: boolean,
  restedSeq?: number,
];

export interface Parted {
  delay?: number;
  at: number;
  seq: number;
  early?: boolean;
  ramp: Parting | undefined;
}

/**
 * What a copy of a record keeps for the seeks that put a record back from it: the copy's state
 * stepped on to `ticks`, as it stood near `at`, a moment one of them sought.
 */
export interface Ahead<S> {
  /** The record the last seek put back, and the moment it sought, until that record steps. */
  put: Subject<S> | null;
  sought: number;
  /** The `since` of the record put back, which the steps in `state` were counted from. */
  since: number;
  at: number;
  ticks: number;
  /** Undefined until a record has stepped on from the copy. */
  state: S | undefined;
  /**
   * The state the record a seek replaced had stepped on to from the copy, at `leftTicks`; undefined
   * until one had.
   */
  leftTicks: number;
  left: S | undefined;
  /**
   * The last step that sent on the way to `state` and to `left`: a seek whose count of steps sent
   * stops short of it must step again, or play's later sends are lost.
   */
  sentTicks: number;
  leftSent: number;
  leftWeight?: number | null;
  stateClock?: StepClock;
  leftClock?: StepClock;
}

/**
 * A record's band state as one frame left it, kept under `history` each time it changes: its own,
 * and, on a role's first member, the role's, by channel slot.
 */
export interface BandMark {
  at: number;
  seq: number;
  bands: Uint8Array | null;
  role: Uint8Array | null;
}

/** A copy of a record kept under `history`, by the mix time and frame it was taken at. */
export interface Snap<S> {
  dropOrder?: number;
  at: number;
  seq: number;
  held: Subject<S>;
  ahead?: Ahead<S>;
  /** Set where another record's list holds it too, so a seek cutting it from one lets go of it. */
  shared?: true;
}

/** What an input weight read at a frame. It may lie on many records, so it is replaced, never written. */
export interface InputEntry {
  readonly at: number;
  readonly seq: number;
  readonly value: number | Reads;
}

/** Everything one voice holds for one subject, chained through the next voice that reaches it. */
export interface Subject<S> {
  /** The voice's `target` answer, fixed on first sight. */
  reaches: boolean;
  /** The voice's `stagger` answer in voice ms, fixed on first sight. */
  delay: number;
  /** The mix timestamp this subject's delay ran out at, which its step grid counts from. */
  since: number;
  /** The mix timestamp its fade in counts from: `since`, or earlier for a voice freezing before. */
  shown: number;
  /** The weight this voice gave this subject the last frame it was probed, 0 where it gave none. */
  weight: number;
  /**
   * The mix time it was left at rest during a handover, so it stops contributing, and which a seek
   * reads to know whether it had by then; NaN while it has not (`isRested`).
   */
  restedAt: number;
  /** The frame on which the subject came to rest. */
  restedSeq: number;
  rests?: Rest[];
  /**
   * Per written channel, whether a rest-less contribution is on: 0 unknown, 1 on, 2 off; null until
   * a rest-less channel asks.
   */
  bands: Uint8Array | null;
  state: S;
  /**
   * The frame a voice reaching the subject first met it in, -1 on a record standing for several;
   * Infinity on one a seek back put back from after it, until the subject is read again.
   */
  metSeq: number;
  lifeOrder?: number;
  /** The `now` this subject last caught up to, for this voice. */
  stepped: number;
  /** A callback is advancing this record. Nested reads sample its state without advancing it. */
  stepping?: boolean;
  /**
   * Where a stepped patch began catching up on its latest probe, NaN where none. Numbers, not
   * undefined, for this and `deltaWeight`: a field begun as undefined boxes every double written to it.
   */
  steppedFrom?: number;
  steppedFromAt?: number;
  steppedFromSeq?: number;
  /** Under `stepMs`, how many intervals have run since `since`; `stepped` is where that lands. */
  ticks: number;
  /** The `now` this subject was last probed at, so twelve probes in a frame step once. */
  probed: number;
  /** Whether `probed` came from a lane fill and needs a subject’s probe to count toward `dt`. */
  provisional: boolean;
  /** The last delta computed this frame, handed back to a repeat probe unchanged. */
  delta: Record<string, unknown> | null;
  /** Weight supplied to a function patch when it made its cached delta, NaN where none. */
  deltaWeight?: number;
  /** The clock-driven signal base read before a patch stepped at this time. */
  stepWeight: number;
  stepWeightAt: number;
  /** The phase `delta` was read at, to read it again once its voice's scratch has moved on. */
  phase: number;
  /** The voice's `seeks` when `delta` was read, so a seek later in the frame reads it again. */
  seeks: number;
  /** The voice's `rebuilds` when its state was last made, so a seek's rebuild reaches it once. */
  rebuilt: number;
  /** Its kept signal state was stepped on in one go from a copy history kept, by a seek. */
  copied: boolean;
  /** Stop 0 for a `from: 'current'` voice, taken the first frame this subject is seen. */
  base?: Record<string, unknown>;
  /** The pose's velocity per channel at that moment, units per ms, so the first segment leaves at it. */
  slope?: Record<string, unknown>;
  /** What the keyed tracks leaving `base` worked out of it, kept while it holds. */
  keyLeaving?: KeyLeaving & { base: Record<string, unknown> };
  /** What `setting.keep` holds for this voice and subject, by owner; null until it holds any. */
  kept: Map<object, unknown> | null;
  /** How many kept easing weights last left this record short of their targets. */
  followersMoving?: number;
  /** Kept state a history store gave back, which each owner takes in turn on its first keep. */
  unkept?: unknown[];
  /** Counts of new entries made inside each initializer, live and then still waiting for a keep. */
  keepSpans?: Map<object, number>;
  unkeptSpans?: number[];
  /** Under `history`, copies of this record by the mix time they were taken, oldest first. */
  snaps?: Snap<S>[];
  /** In a projection: where this record started from, and whether nothing known could be. */
  from?: number;
  unknown?: boolean;
  /** Under `history`, its band state each time it changed, which a seek or read back puts back. */
  bandLog?: BandMark[];
  /**
   * Under `history` with `inputs`, what an input weight signal read for this subject, when it changed:
   * its own read, or where `inputsUnder` splits it, each input's under it.
   */
  inputs?: InputEntry[];
  /** In a projection reading back: that record, to read in place of the signal. */
  replay?: InputEntry[];
  /** The voice this is the record of; null on a subject's stub. */
  voice: object | null;
  /** The next voice's record for this subject, in voice order, among those that reach it. */
  next: Subject<unknown> | null;
  /**
   * On the first record, which the mix keeps per subject so a probe makes one lookup: the `version`
   * the chain was linked at, and per role, by channel slot, whether a rest-less contribution is on:
   * 0 never decided, 1 on, 2 off.
   */
  version: number;
  roles: Map<RoleKey, Uint8Array> | null;
  /** On the first record: its row in the mix's `Probes`, -1 without one, and the epoch it was given at. */
  probeRow: number;
  probeEpoch: number;
  /**
   * On the first record of a gridded mix's chain: its last probed pose by channel, kept while the
   * epoch `heldEpoch` names stands, so a frame the grid holds hands it back; null until one is kept.
   */
  held: unknown[] | null;
  heldEpoch: number;
  /**
   * On the first record: its `Probes` row's values that are not numbers, both halves, null until
   * one is kept. Held here, where the subject's weak entry owns them, so one that refers back to an
   * object subject does not keep it alive.
   */
  probeOther: unknown[] | null;
  /** On the first record: the number lanes index this subject by, -1 without one. */
  slot: number;
  /** A motion voice's number for this subject in its patch, good while `freed` is the patch's own. */
  run: number;
  freed: number;
  /** In a voice's store once a seek has gone back, the stamp of the seek it was last put back or written at. */
  restored: Stamp | null;
}
