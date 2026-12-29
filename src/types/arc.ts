import type { Each, Limited, OwnerHandle, OwnerSpec, VoiceSpec } from './voice.js';

type ArcPlaced =
  | 'owner'
  | 'start'
  | 'anchor'
  | 'freeze'
  | 'fade'
  | 'faster'
  | 'slower'
  | 'overlap'
  | 'ballast'
  | 'priority'
  | 'earliest'
  | 'rank';

/**
 * One voice of an arc's part. It is a voice's spec, less what the arc sets for it. The arc places
 * it, fades it across each boundary by `blend`, and holds its first and last frames for the blend.
 *
 * @category score
 */
export type ArcVoice<I, O, H = unknown> = ArcFields<I, O, H> & Limited<I, O, H>;

/**
 * An arc voice's fields besides its patch and its subjects.
 *
 * @category score
 */
export interface ArcFields<I, O, H = unknown>
  extends Omit<VoiceSpec<I, O, H>, ArcPlaced | 'patch' | 'subjects' | 'target'>,
    Partial<Record<ArcPlaced, never>> {
  /**
   * How long the part holds the arc, ms on the arc's clock. The default is the pass length after
   * {@link VoiceSpec.remap | `remap`} times its passes, divided by the absolute playback rate.
   * A paused voice with a nonzero span needs an explicit duration for a finite part.
   * This excludes stagger, so a part whose
   * last subject lands later can give its own duration.
   */
  duration?: number;
}

/**
 * One part of an arc. It is a voice, or several layered together that play as one and last as
 * long as the longest.
 *
 * @category score
 */
export type ArcPart<I, O, H = unknown> = ArcVoice<I, O, H> | Each<ArcVoice<I, O, H>>;

/**
 * What `arc` takes. It is an owner over three parts that hand over in order, `enter`, `active`
 * and `exit`, any of which may be left out.
 *
 * @category score
 */
export interface ArcSpec<I, O, H = unknown> extends Omit<OwnerSpec<I, H>, 'freeze' | 'remap'> {
  /**
   * Initial playback rate, zero or positive. Set the handle’s rate below 0 or seek it back to
   * revisit earlier parts. With history, parts that already blended out can play again. Without
   * history, only the parts the arc still holds can play on the way back.
   */
  rate?: number;
  /** Remap individual parts rather than the arc's own clock. */
  remap?: never;
  /** The arc holds its parts at their edges. */
  freeze?: never;
  /** What plays as it arrives. The arc's `in` mark is at the later of this part's end and the
   * arc's own fade-in completing, if the arc makes it fully in. */
  enter?: ArcPart<I, O, H>;
  /** What plays between the two, over the hold. Its end is the arc's `coast` mark. */
  active?: ArcPart<I, O, H>;
  /**
   * What plays as it leaves naturally, from the arc's `out` to its `end` mark. A fade of the arc
   * carries on what the arc was showing, so when it begins says whether the exit plays:
   *
   * - Before the exit shows at any weight, the fade skips it. `out` is at the fade's start, and the
   *   arc never coasts.
   * - In the first half of the {@link ArcSpec.blend | `blend`} into the exit, the exit plays through
   *   the fade. `out` is still at the fade's start, and the arc never coasts, as the hold did not run
   *   out before the fade began.
   * - From the hold's end on, the exit plays through the fade, and `out` and `coast` both stay at the
   *   hold's end.
   *
   * With no blend, or under reduced motion, the exit first shows at the hold's end, so there is no
   * second case.
   */
  exit?: ArcPart<I, O, H>;
  /**
   * How long `active` plays, ms on the arc's clock, or `'open'` until `release`. Either
   * explicit hold loops each active voice that leaves out {@link VoiceSpec.loop | `loop`}.
   * With `loop: false` or a count, the voice plays the specified passes and holds its last
   * frame until the hold ends. With no `hold`, nothing loops implicitly. The default is
   * `active`'s own length, held open where it loops for good, and 0 with no `active`.
   */
  hold?: number | 'open';
  /** A crossfade across each boundary, ms, half before it and half after. Default 0. */
  blend?: number;
}

/**
 * An arc's handle, which can release its hold. It is an owner's handle, and `release` ends the
 * hold. {@link ArcSpec.exit | `exit`} says when a `fade` plays the exit and when it skips it.
 *
 * @category score
 */
export interface ArcHandle<I = unknown> extends OwnerHandle<I> {
  /**
   * Shortens the hold so the exit starts after half the blend, or after the enter if that
   * is later. The transition remains where it is if it would begin no earlier than planned,
   * or the arc is already fading. With no exit or under reduced motion there is no blend lead.
   * An arc running back toward its start goes on back, and plays its exit only if its rate turns
   * forward again. With no exit, a forward arc leaves at release or at the enter’s end,
   * whichever is later. A reversing arc with no exit leaves at release if it is past the
   * enter. Within the enter it runs back to its start, or leaves at the enter’s end if its
   * rate turns forward again.
   */
  release(): void;
}
