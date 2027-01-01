import type { VoiceSpec } from './voice.js';

/**
 * What a mix or transport remembers, for `seek` and `project` to read back. See
 * `MixOptions.history`.
 *
 * @category mix
 */
export interface HistoryOptions {
  /**
   * How much stays in memory, ms of mix time. With a `store`, the rest is paged out, not dropped.
   * Frames held at one mix time, as rate 0 holds them, are let go once older than `ms` of host
   * time instead, store or not, since mix time stands still there. Age-based eviction waits until
   * at least 32 frames are old enough to remove, so individual frames can stay longer. Without
   * a store, calls made
   * while the clock holds at one mix time stay on the tape until mix time moves `ms` past them.
   * A host that normally makes calls on each sync can pause by stopping those syncs.
   */
  ms: number;
  every?: number;
  inputs?: boolean;
  tape?: TapeMaker;
  /**
   * Where history older than `ms` goes instead of being dropped. A `seek` or `project` reaching
   * past memory needs `prepare` first, or throws `HistoryMiss`. With a store, blits never prunes
   * the tape: the host bounds it. Once paged, a symbol, bigint, boolean or null subject is held
   * for the life of the mix, even after the host discards its records. Only object subjects
   * are held weakly.
   */
  store?: HistoryStore;
  /** Rebuilds a cued voice's spec from its descriptor. That lets the voice be paged out. */
  // biome-ignore lint/suspicious/noExplicitAny: a transport can revive mixes with different subjects, poses, and hosts
  revive?(d: Described): VoiceSpec<any, any, any>;
}

/**
 * A voice as plain data. `kind` names what built it, and `data` survives `structuredClone`.
 *
 * @category mix
 */
export interface Described {
  kind: string;
  data: unknown;
}

/**
 * Where a history {@link HistoryOptions.store | `store`} keeps what memory let go of. blits decides what is kept and when it is
 * read back; the store decides where it lives.
 *
 * @category mix
 */
export interface HistoryStore {
  /**
   * Records leaving memory. One brought back by a seek may be paged again: keep one per key and
   * {@link Paged.seq | `seq`}. The write takes effect before this returns. A store that writes
   * asynchronously must serve subsequent loads from its own buffer until the write lands and
   * handle its own write failures.
   */
  page(out: readonly Paged[]): void;
  /**
   * Loads history separately for each mix, stream, voice, and subject. With `frame`, return the
   * record with the greatest `seq` at or before that frame and every record with a greater `seq`.
   * Without `frame`, return every record at the latest timestamp at or before `t`, plus any
   * record with a later time or a `seq` greater than the last at that timestamp. A late fade may
   * be filed at an earlier time than the frame that decided it.
   *
   * A numbered preparation with no retained time passes `-Infinity` for `t`.
   * Returning everything is fine.
   */
  load(t: number, frame?: number): Promise<readonly Paged[]>;
  /**
   * Forgets every record after frame `seq`, which a seek went back to. Every record whose `seq` is
   * greater is from a future the tape makes again. The cut takes effect before this returns. A
   * store that cuts asynchronously must reflect it in subsequent loads until the cut lands and
   * handle its own failures.
   */
  cut(seq: number): void;
}

/**
 * Which kind of thing a history record holds. It is a voice's `controls`, a stateful record's
 * `snap`, how many `stepMs` steps a stateful record had taken by a frame they `sent` events in, an
 * `input` signal's reading, a record's `band` state for its rest-less channels, a subject's record
 * when it `left` a voice, a motion subject's `released` run or older `stretch`, a motion voice's
 * subject leaving `met` (read at last after it was met inside its stagger), the `host` fields patches read or the touches of one subject, a whole `voice` that has left, or the transport's own: a `mark` announced on it, a
 * change of its `pace`, and a `frame` it played.
 *
 * @category mix
 */
export type PagedStream =
  | 'voice'
  | 'snap'
  | 'sent'
  | 'input'
  | 'band'
  | 'left'
  | 'released'
  | 'stretch'
  | 'stretch-version'
  | 'met'
  | 'stagger'
  | 'span-bounds'
  | 'host'
  | 'controls'
  | 'mark'
  | 'pace'
  | 'frame';

/**
 * One history record leaving memory, as plain data.
 *
 * @category mix
 */
export interface Paged {
  /**
   * The mix's {@link MixOptions.name | `name`}. It is '' for an unnamed standalone mix and for
   * records owned by the transport, including marks announced through a member mix.
   */
  mix: string;
  stream: PagedStream;
  /**
   * The voice's id. A subject touch on the `host` stream uses the reserved value 0, which is
   * not a voice id. Mix-wide `host` records and the transport's own records omit this field.
   * The store keeps and returns the value as given.
   */
  voice?: number;
  /**
   * The subject's key for a record of one subject, including a subject touch. For a `mark`, the number it was announced as.
   */
  subject?: string | number;
  /** Mix time. */
  at: number;
  /**
   * The transport's frame it was made in. Rate 0 holds mix time still across frames, and a fade
   * given a time already passed is filed behind the frame that decided it, so a cut goes by this.
   */
  seq: number;
  data: unknown;
}

/**
 * One host call a mix recorded on its tape. `apply` makes it again, and `invert` does nothing,
 * since a mix goes back by restoring what it kept rather than by undoing calls.
 *
 * @category mix
 */
export interface TapeOp {
  apply(adapter: unknown): void;
  invert(): TapeOp;
  label?: string;
}

/**
 * One future a tape keeps at its current entry. It holds the calls the host made after the mix
 * last went back here, before it made new ones.
 *
 * @category mix
 */
export interface TapeBranch {
  /** Its first entry's id, which `switchBranch` takes. */
  id: number;
  label: string;
  /**
   * The tape's ordering stamp for the first call. Based on host time after any
   * {@link Mix.rebase | `rebase`}, it can be nudged forward to distinguish calls or branches.
   */
  timestamp: number;
  /** How many entries run along it from here. */
  length: number;
  /** Whether the mix plays it on from here. */
  current: boolean;
}

/**
 * Where a mix keeps the host's calls, by host time, for {@link Mix.seek | `seek`}. weasel-history's `History`
 * (`@weasel-js/history`) has this shape. A host reads `branches` and calls `switchBranch` to pick
 * which recorded future plays on; moving it any other way is the mix's job.
 *
 * @category mix
 */
export interface Tape {
  recordEntry(ops: TapeOp[], label: string): void;
  undoDepth(): number;
  timestampAt(i: number): number | undefined;
  /** The stable id of an entry on the current path, when the tape provides one. */
  idAt?(i: number): number | undefined;
  depthAt(t: number): number;
  goto(n: number): void;
  redo(): void;
  prune(t: number): void;
  branches(): readonly TapeBranch[];
  switchBranch(id: number): void;
}

/**
 * Makes a mix's tape. weasel-history's `createHistory` is one. The mix passes the clock it stamps
 * calls with, branching on, so a call made after going back keeps the old future as a branch, and
 * coalescing off.
 *
 * @category mix
 */
export type TapeMaker = (adapter: unknown, opts: TapeOptions) => Tape;

/**
 * What a mix passes its `TapeMaker` besides the adapter.
 *
 * @category mix
 */
export interface TapeOptions {
  /** The clock the tape stamps calls with. */
  now: () => number;
  /** Always `true`, so a call made after going back keeps the old future as a branch. */
  branching: boolean;
  /** Always `0`, which turns coalescing off. */
  coalesceWindowMs: number;
  /** Reports an entry the tape permanently discarded, where the tape supports eviction notices. */
  onEvict?: (entry: { id: number; forwardOps: readonly unknown[] }) => void;
}
