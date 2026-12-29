import type { Handle, Kit, Mix, MixOptions, Transport, VoiceSpec } from '@msb235/blits';

/** The sample interval for explainer previews and history. Live playback uses host timestamps. */
export const FRAME = 1000 / 60;

export interface VoiceDef<I, O> {
  name: string;
  /** A CSS color, or one of the voice slots, `v1`..`v5`. */
  color: string;
  spec: Omit<VoiceSpec<I, O>, 'name'>;
}

export interface SceneEvent<I, O> {
  /** Explainer ms at which this runs, once. */
  at: number;
  /** Runs on the accepted frame's mix time, after the sync and before probing. */
  afterSync?: true;
  /**
   * Runs against the main mix with `solo` undefined, then against each voice's solo mix with its
   * index; there `handles` holds that voice's handle at its own index and inert ones elsewhere.
   * For an after-sync event, `at` is its scheduled mix time even if the accepting frame is later.
   */
  run(mix: Mix<I, O>, handles: Handle[], solo: number | undefined, at: number): void;
  /**
   * True for a call the mix's tape does not keep, such as `rebase()`, so it runs again each time a
   * replay after a seek back passes `at`.
   */
  replays?: true;
}

/** Everything an explainer declares; the kit owns the mix, the clock and the replay. */
export interface Scene<I, O, C> {
  kit: Kit<O>;
  /** Creates an independent run with the same initial settings when they came from outside config. */
  fork?(): Scene<I, O, C>;
  subjects(config: C): I[];
  voices(config: C): VoiceDef<I, O>[];
  /** Options for every mix the kit makes; the kit owns the clock, history, name and listing. */
  options?(config: C): Omit<MixOptions, 'transport' | 'history' | 'name' | 'listed'>;
  /** Things that happen at a time: a fade, a retarget, a cue. */
  events?(config: C): SceneEvent<I, O>[];
  /** Whether the host syncs at this time. False models a hidden tab: no frames at all. */
  syncing?(t: number, config: C): boolean;
  /** Writes host input for a frame the player is about to sync. */
  beforeSync?(t: number, config: C): void;
  /** Whether the host probes this subject at this time. False leaves it unasked. */
  probing?(t: number, subject: I, config: C): boolean;
  /**
   * Values to keep in the trace for each sample. On synced frames this runs after probing.
   * Hidden samples also record, at their sample time, with the held poses and mix time.
   * The kit keeps the last `HISTORY` frames or a full play-through when the scene is longer.
   */
  record?(
    frame: { t: number; now: number; subjects: I[]; poses: O[]; alone: O[] },
    config: C,
  ): number[];
  /**
   * Called once with a live player's main mix for side effects such as booking sounds. Unlisted
   * timeline previews skip this hook. Use sampling hooks such as `beforeSync` and `events` for state
   * that drives both runs. `moving` hears, before each move, whether the mix's clock
   * runs forward in time: false for a jump (a seek, a scrub, a step back), and while the mix plays
   * back, stands at rate 0, or may be held by a debugger. `close` runs as the player closes.
   */
  attach?(mix: Mix<I, O>, config: C, handles: readonly Handle[], clock?: Transport): Attached;
  /** The subject the ledger itemizes, and the channels it shows. */
  ledger?: { subject(subjects: I[]): I; channels: readonly (keyof O & string)[] };
}

export interface Attached {
  moving?(playing: boolean): void;
  close(): void;
}

export interface Frame<I, O> {
  /** Explainer ms of the plotted sample, on the grid when no pose was read. */
  t: number;
  /** The main mix's clock at this frame: what its patches and signals read as `timestamp`. */
  now: number;
  subjects: I[];
  /** The folded pose per subject, as last probed; a settled frame's are on their way to rest. */
  poses: O[];
  /** The poses as the run played them, which a settle leaves alone: what a plot of the run marks. */
  played: O[];
  voices: VoiceDef<I, O>[];
  /**
   * The folded pose per subject `ms` of mix time before this frame, as the mix's clock is running: on
   * a boomerang's way back that is later in the run. Read back from the mix, so it is what the run
   * plays there; undefined outside the run, or past what history holds. Asked while the frame shows.
   */
  past(ms: number): O[] | undefined;
  /** Per voice, the ledger subject's pose with that voice alone in the mix. */
  alone: O[];
  handles: Handle[];
  /** Whether each voice is switched on, as its own weight on the mix says. */
  on: boolean[];
  /** Each voice’s sampled weight for the ledger subject. */
  weights: number[];
  /** What `record` returned, oldest first, one entry per frame. */
  history: { t: number; values: number[] }[];
  /** How much of a settled frame the explainer displays. Live frames have weight 1. */
  fade?: number;
  /** True while `syncing` says the host is getting no frames. */
  hidden: boolean;
}

/** How many frames of `record` a run keeps: ten seconds. */
export const HISTORY = 600;
export const HISTORY_MARGIN = 1000;
