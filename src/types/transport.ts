import type { HistoryOptions, Tape } from './history.js';
import type { AnnounceOptions, Mix, MixOptions, Projection, Sought } from './mix.js';
import type { Marked } from './place.js';
import type { CatchUp } from './voice.js';

/**
 * How a transport is made. It says what history the transport keeps for every mix on it.
 *
 * @category mix
 */
export interface TransportOptions {
  history?: MixOptions['history'];
  /**
   * How a seek ahead moves the clock. `'play'` plays the mixes there under the rate, running out
   * its ramp as far as needed, as a sync to there would. When the clock cannot reach the target
   * under its current pace, as with a ramp that stops short, it jumps there with the rate and
   * remaining ramp intact. `'jump'` moves there at once, also preserving the rate and ramp. A
   * bare clock without mixes or history jumps for either setting. Recorded calls on the way are
   * made either way. With calls still ahead on the tape, after a seek back, one that lands where
   * the recorded run never went plays on by mix time until it has made them, as a rate write there
   * does. Default `'play'`.
   */
  seek?: 'play' | 'jump';
  /**
   * The grid every mix on it samples by, in ms of mix time; see
   * {@link MixOptions.grid | `MixOptions.grid`}. 0 or unset is none, and then each mix may have
   * its own.
   */
  grid?: number;
  /**
   * How a patch that steps catches a subject up over mix time it was not read in, for every mix on it
   * that does not say: see {@link CatchUp}. A host that reads a mix it did not make sets `'frames'`
   * here with `history` enabled on the transport. Default `'exact'`.
   */
  catchUp?: CatchUp;
}

/**
 * Every mix on a transport read at another mix time, without moving its playback clocks or poses. A read back takes
 * records loaded by `prepare` into memory, consuming the prepared page and possibly moving the
 * history horizon back. `of` gives one mix's reading. Valid until the transport is next synced or a mix on it cued.
 *
 * @category mix
 */
export interface TransportProjection {
  /** Mix time: the time every mix is read at, not a host timestamp. */
  readonly timestamp: number;
  /**
   * One mix's reading. It takes every mix on the transport now and, for a read back with history, a
   * mix dropped at or after the frame read: so a dropped mix reads at or before the frame of its
   * drop, not after it. Throws for any other. {@link Transport.has | `has`} does not tell which, as
   * it speaks of the frame the transport stands at, not of the time read.
   */
  of<I, O, H>(mix: Mix<I, O, H>): Projection<I, O>;
}

/**
 * One clock several mixes play on, each over its own kit. It gives them one sync, one rate, one
 * seek and one tape, and a score that spans them, so an anchor in one mix waits on a voice in
 * another by naming the score they share. A query naming no score stays in its own mix.
 *
 * @category mix
 */
export interface Transport {
  /** The host reports the clock once a frame, after the frame's cues, as `Mix.sync` does. */
  sync(timestamp: number): void;
  /** As `Mix.rebase`, for every mix on it. */
  rebase(): void;
  /**
   * As `Mix.rate`, multiplied into every voice of every mix on it. With no history and no mix on it,
   * a rate below 0 runs the transport's own clock backward, and needs no tape. A mix cannot join
   * while that rate, or the one a ramp is going to, is below 0: turn the clock forward first.
   */
  rate: number;
  /** As `Mix.ramp`. A `rate` below 0 is held to what {@link Transport.rate | `rate`} says of one. */
  ramp(rate: number, over: number): void;
  /** As `Mix.ramping`. */
  readonly ramping: { readonly to: number; readonly left: number } | null;
  /**
   * As `Mix.grid`, for every mix on it. Setting a grid that differs from one a mix on it set for
   * itself throws; 0 turns it off, and each mix's own grid applies again.
   */
  grid: number;
  /** As `Mix.historyMs`, for every mix on it. */
  historyMs: number;
  /**
   * As `Mix.next`: the soonest any mix on it needs, not counting one at rest while another is not. With
   * no mix on it, its own clock on its own grid.
   */
  next(timestamp: number): number;
  /**
   * As `Mix.seek`, for every mix on it at once. Back, each mix restores itself; forward, the one
   * tape plays every mix's calls again in the order they were made, so an anchor across mixes
   * answers as it did. A mix dropped after the moment sought is back on the transport.
   */
  seek(to: number | { readonly frame: number }): void;
  /**
   * Loads from the history {@link HistoryOptions.store | `store`} what a seek or projection to `time` will need. That is, what
   * `seek(time)` and `project(time)` need where it reaches past memory. Without a store it loads nothing.
   * With one, `{ frame }` loads nothing while that frame is in memory. A bare time loads nothing while
   * it is in memory, unless an earlier frame at that same time has been paged out, as a paused clock
   * can leave one: the time may mean that frame, so it goes to the store, and can wait or fail as any
   * load does. Pass `{ frame }` where only the frame in memory is wanted. What it loads is kept until a seek or read takes it, or until
   * more than `history.ms` of mix time or of host time has passed since the load, whichever comes
   * first. So it can expire while the clock is paused. A later preparation outside the loaded
   * page can also replace it. Prepare again if the page is gone. Use
   * `{ frame }` to prepare a numbered frame, so the store selects records by frame order.
   */
  prepare(time: number | { readonly frame: number }): Promise<void>;
  /**
   * As `Mix.time`: the mix time at host `timestamp`, using retained pace for past timestamps.
   * Every mix on it reads the same.
   */
  time(timestamp: number): number;
  /**
   * As `Mix.when`: the host timestamp for a mix time, using retained pace for times before `now`
   * and returning Infinity where the clock cannot reach the time.
   */
  when(time: number): number;
  /** The mix time at the last sync or seek; NaN before the first. */
  readonly now: number;
  /**
   * As `Mix.horizon`, for every mix on it. With no history and no mix on it, it seeks anywhere, so
   * -Infinity once synced.
   */
  readonly horizon: number;
  /**
   * The timestamp at the last sync, NaN before the first. Under a debugger hold this is the
   * hold's host time, which stands still at rate 0. Releasing the hold rebases it to the host.
   */
  readonly timestamp: number;
  /** As `Mix.seq`, the number of the frame being played. It is the same for every mix on it. */
  readonly seq: number;
  readonly tape: Tape | undefined;
  /**
   * The history every mix on it keeps, as it was made with; undefined for none. It is a frozen copy
   * of the options given, so changing either one later changes nothing. Its `ms` reads
   * {@link Transport.historyMs | `historyMs`}, the one part that can change.
   */
  readonly history: Readonly<HistoryOptions> | undefined;
  /** Puts a named mark on a score every mix on it sees. Throws without a {@link AnnounceOptions.score | `score`}. */
  announce(name: string, opts: AnnounceOptions & { score: string }): void;
  /**
   * Every mark of every mix on it now, and every mark announced on it, earliest first. A dropped
   * mix's marks are left out, even between times before its drop. Seek back to restore the mix and
   * query its marks. A range
   * overlapping compacted announcements throws `HistoryMiss` until that history is prepared.
   */
  marks(from: number, to: number): Marked[];
  /**
   * Every mix on it read together at another time. The time is mix time `at`, or the frame
   * `{ frame }` names, and reading them together lets anchors across them answer. A numbered
   * projection requires history even for the current frame. With history, a
   * read back before or at the frame of a drop reads the dropped mix too, as a seek there puts it
   * back, whether the frame was read before the drop or after it.
   */
  project(at: number | { readonly frame: number }): TransportProjection;
  /**
   * Whether `mix` is on it in the frame it stands at: joined at or before that frame, on the
   * branch the tape is on, and not dropped. A seek back before a mix joined answers false for it,
   * though it stays on the transport, and a seek ahead past its join answers true again; a mix
   * that joined on a branch a later call replaced is taken off the transport by that call, as a
   * drop no seek undoes.
   */
  has<I, O, H>(mix: Mix<I, O, H>): boolean;
  /** Any mix on it live. */
  readonly live: boolean;
  /**
   * Every mix on it inert. With no mix on it, its own clock is: rate 0, no ramp under way, and no
   * rate, ramp or seek since the last sync.
   */
  readonly inert: boolean;
  /**
   * Calls `fn` when its clock or a mix on it needs frames again after a sync. It fires once until
   * the next sync for ordinary wakes. A debugger hold can also wake listeners whenever a rate
   * change moves the next frame deadline.
   */
  onWake(fn: () => void): () => void;
  /**
   * As `Mix.onSeek`, for a seek on this transport. Seek on the transport when sharing a clock.
   * Calling a member mix's `seek` directly throws and sends no notification.
   */
  onSeek(fn: (sought: Sought) => void): () => void;
  /**
   * Takes a mix off the transport. It is no longer synced and takes no more calls, and reads as it
   * stood at the drop, including its mix time, host timestamp, frame number, rate, grid, and marks. With history, a
   * seek or projection before or at the frame of the drop reads the mix, whether the frame was
   * read before the drop or after it. Without history,
   * it is let go. `marks` lists only the mixes on it now. Dropping it again does nothing, and a mix
   * made on another clock throws.
   */
  drop<I, O, H>(mix: Mix<I, O, H>): void;
}
