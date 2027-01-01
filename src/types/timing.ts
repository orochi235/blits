import type { VoiceSpec } from './voice.js';

/**
 * What {@link Mix.timing | `timing`} takes besides its voice.
 *
 * @category score
 */
export interface TimingOptions<I> {
  /**
   * Answer for these subjects alone: each one's times, and the voice's `state`, `plays`, `shows` and
   * `elapsed` over them. Default: those the voice names. Where it names none, no subject is listed, and
   * the rest covers those the voice has met. An unstaggered voice can report a nominal interval
   * before meeting any subject. An owner, span or arc has none, and ignores it.
   */
  subjects?: readonly I[];
  /**
   * Answer as if the voice played this many passes, as {@link VoiceSpec.loop | `loop`} counts them.
   * This applies only to leaf voices. A voice cued backward with no seek starts from that many passes' end. A span holding the voice
   * is not fitted again.
   */
  loop?: boolean | number;
}

/**
 * A stretch of host time, as {@link Mix.timing | `timing`} gives it. `to` is Infinity where it never
 * ends, and `from` is -Infinity where it has no beginning, as for an endless voice under an owner
 * running back. It runs from the first time to the last, and can hold gaps: a seek, or a clock
 * turned around, can take a voice out of its passes and back.
 *
 * @category score
 */
export interface Stretch {
  readonly from: number;
  readonly to: number;
}

/**
 * When one subject plays the passes its clock reaches, as if nothing cut them. See
 * {@link Timing.plays} for the empty stretch convention. This does not cover all the
 * time the subject is on screen: past its passes it holds its last frame until the voice's last
 * subject ends, and a freeze holds it longer.
 *
 * @category score
 */
export interface SubjectTiming<I> extends Stretch {
  readonly subject: I;
  /** Its {@link VoiceSpec.stagger | `stagger`}, voice ms. */
  readonly delay: number;
}

/**
 * When a voice plays its passes and when they show, as {@link Mix.timing | `timing`} answers. Its
 * `state`, `plays`, `shows` and `elapsed` are for the subjects asked about, so another the voice
 * staggers later can play on past them.
 *
 * @category score
 */
export interface Timing<I> {
  /**
   * `waiting`: its start has no time yet, as where an anchor has yet to resolve, or its owner or
   * the mix stands still before it. `never`: it has a start, but none of its passes show; a freeze, or
   * a clock held outside them, may still hold a frame. `shows`: some of its passes do.
   */
  readonly state: 'waiting' | 'never' | 'shows';
  /** Whether its span's fit jumped it to its end. Its `plays`, `pass` and `rate` are then those it would have had. */
  readonly skipped: boolean;
  /**
   * Its clock's ms per host ms through every owner and the mix: below 0 running back, 0 held.
   * Read now while live, at its opening before it starts, and at the moment it left once done.
   */
  readonly rate: number;
  /**
   * Host ms a pass lasts at that `rate`, Infinity while its clock is held. Undefined for a voice with no passes,
   * or where a ramp or an owner's eased remap bends it.
   */
  readonly pass: number | undefined;
  /**
   * All its passes from its start on, the entry of the first subject asked about to the end of the
   * last, as if no owner, anchor or fade cut them. For an owner, span or arc, when its clock runs what it holds.
   * Passes the clocks as they stand never reach are omitted. If none is reached, or the voice
   * reaches none of the requested subjects, both endpoints are the voice’s start, marking no entry.
   * Undefined while waiting.
   */
  readonly plays: Stretch | undefined;
  /**
   * The part of `plays` its owners, anchors and fade leave, and for each of `subjects`, its own fade
   * out of the voice. A whole-voice fade out that begins during the passes, as an anchored `out` or the host's
   * `fade` does, counts until it is over, past the last pass if it runs on that far. One that follows
   * the last pass does not, though the voice holds its last frame, or a frozen one, through it: its
   * `end` mark says when that is over. A subject fade can only shorten its showing. Undefined unless `state` is `shows`.
   */
  readonly shows: Stretch | undefined;
  /**
   * What its own clock reads at `shows.from`, before any stagger, or at `plays.from` where none of
   * it shows. NaN while waiting.
   */
  readonly elapsed: number;
  /** The freeze that applies: its own, or the one its owners give it. */
  readonly freeze: VoiceSpec<unknown, unknown>['freeze'];
  /** The freeze its owners would give it without its own. Motion voices do not inherit freezes. */
  readonly ownersFreeze: VoiceSpec<unknown, unknown>['freeze'];
  /** Each subject asked for that the voice reaches, or did until it faded out of it. Empty while waiting. */
  readonly subjects: readonly SubjectTiming<I>[];
}
