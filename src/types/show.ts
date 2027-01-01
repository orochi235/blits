import type { ArcFields, ArcHandle } from './arc.js';
import type { Ease, PatchFor } from './patch.js';
import type { Anchor } from './place.js';
import type { Each, FadeSpec, Handle, Limited, OwnerHandle } from './voice.js';

/**
 * Data a show can serialize as JSON. Numeric parameters must be finite to round-trip:
 * `play` rejects `NaN` and infinities in parameters. It allows negative zero, whose sign JSON loses.
 *
 * @category show
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | readonly Json[]
  | { readonly [key: string]: Json };

/**
 * A cue's ramps in and out, ms, as a voice's {@link FadeSpec} with its curve as data.
 *
 * @category show
 */
export interface Fade extends Omit<FadeSpec, 'ease'> {
  ease?: Ease;
}

/**
 * What every cue takes.
 *
 * @category show
 */
export interface CueBase {
  /**
   * What other cues' anchors call it by. A layered cue's `in`, `coast`, `out`, and `end` are its last
   * layer's: when every layer is in, has coasted, has begun to fade out, and has left. Each is
   * unknown while any layer's is. It wins over a name a kind gave a voice it made: one that is any
   * cue's name in the show is taken off that voice. Any other name a kind gave still answers too, whether
   * the kind made one voice or several.
   */
  name?: string;
  /** Ms on the show's clock, or an anchor to another cue. Default 0. */
  start?: number | Anchor;
  fade?: Fade;
  /** Cues it at weight 0: anchors to it still answer, and its handle's `weight` unmutes it. */
  muted?: boolean;
}

/**
 * A cue that plays one kind: its factory's voices, placed and faded as one.
 *
 * @category show
 */
export interface KindCue extends CueBase {
  enter?: never;
  active?: never;
  exit?: never;
  hold?: never;
  blend?: never;
  /** Which of `play`'s kinds makes its voices. */
  kind: string;
  /** What the kind is handed. */
  params?: { readonly [key: string]: Json };
  /**
   * A limit on playback, ms from the cue's start. The scheduled fade out ends there when the
   * voice plays that long, and a patch that ends naturally may finish sooner. At most one of
   * this and `end`, which `play` checks. When a voice freezes after, it only sets the factory's
   * {@link KindInput.length | `length`}, and schedules no end unless the factory returns a motion. With neither, a numeric start takes the show's `duration` as its limit
   * where the show gives one. Otherwise the patch provides its own duration.
   */
  length?: number;
  /** The scheduled end on the show's clock or as an anchor. A patch may finish earlier on its own. Takes neither `length` nor a cue freeze of after or both. A patch layer that inherits either freeze also refuses an end. */
  end?: number | Anchor;
  /**
   * The curve its phase runs through, as the voices' {@link VoiceSpec.remap | `remap`} curve.
   * A patch without a positive finite duration or an explicit window plays with its phase
   * unchanged. Motion patches refuse remapping.
   */
  ease?: Ease;
  /**
   * As a voice's {@link VoiceSpec.freeze | `freeze`}. A voice freezing after stays until the show
   * stops. Motions run to their limit regardless of freeze. Set `'before'` to override an inherited after freeze on a patch layer. `play` rejects `end` with either `'after'` or `'both'`.
   */
  freeze?: 'before' | 'after' | 'both';
}

/**
 * One kind in one part of an arc cue.
 *
 * @category show
 */
export interface Piece {
  kind: string;
  params?: { readonly [key: string]: Json };
  /** How long it holds its part, as an arc voice's {@link ArcFields.duration | `duration`}. */
  length?: number;
  /** The curve its phase runs through, with the same remap requirements as a kind cue's `ease`. */
  ease?: Ease;
}

/**
 * A cue that plays as `mix.arc` does: an enter, an active held for `hold`, and an exit, each a
 * piece or several layered. Give at least one nonempty part among `enter`, `active`, and `exit`.
 *
 * @category show
 */
export interface ArcCue extends CueBase {
  kind?: never;
  params?: never;
  length?: never;
  end?: never;
  ease?: never;
  freeze?: never;
  enter?: Piece | readonly Piece[];
  active?: Piece | readonly Piece[];
  exit?: Piece | readonly Piece[];
  /** As an arc's {@link ArcSpec.hold | `hold`}. */
  hold?: number | 'open';
  /** As an arc's {@link ArcSpec.blend | `blend`}. */
  blend?: number;
}

/**
 * One timed unit of a show.
 *
 * @category show
 */
export type Cue = KindCue | ArcCue;

/**
 * A list of cues as plain data, which round-trips through JSON. `play` schedules it on a mix.
 *
 * @category show
 */
export interface Show {
  name?: string;
  /**
   * The host's length for it, ms. For a kind cue with a numeric start and neither a `length` nor an
   * `end`, `play` reads it as the default end and as the {@link KindInput.length | `length`} its
   * factory is given. A voice that freezes after gets no end from it, unless it is a motion. It does not
   * stop the show.
   */
  duration?: number;
  cues: readonly Cue[];
}

/**
 * One voice a kind makes: a voice's spec, less what the cue sets for it.
 *
 * @category show
 */
export type KindVoice<I, O, H = unknown> = Omit<
  ArcFields<I, O, H>,
  'duration' | 'score' | 'replaces'
> &
  Limited<I, O, H> & {
    score?: never;
    replaces?: never;
    /** Duration of this voice in an arc piece. The piece’s explicit length takes precedence. */
    duration?: number;
  };

/**
 * What a kind is handed besides its params.
 *
 * @category show
 */
export interface KindInput {
  /**
   * The length to build the patch to, ms: the cue's `length`; else, from a numeric start, the time
   * to its numeric `end`, or with no `end`, to the show's `duration`, and 0 where that comes before
   * the start. Undefined otherwise, as with an anchored `end`, or an anchored start and no `length`. For an arc's piece, the piece's
   * `length`. It does not say how long the cue plays: a voice that freezes after stays until the
   * show stops, unless it is a motion, and a patch may finish sooner.
   */
  length: number | undefined;
  /** The cue, or for an arc cue the piece, it is making voices for. */
  cue: KindCue | Piece;
}

/**
 * Turns a cue's params into what data cannot carry: a patch, or voices with their subjects and
 * weights, several of which play layered. Show cues share their owner’s score for local anchors.
 * Use `tags` on the voices to route them.
 *
 * @category show
 */
export type Kind<I, O, H = unknown> = (
  params: { readonly [key: string]: Json },
  input: KindInput,
) => PatchFor<I, O, H> | KindVoice<I, O, H> | Each<KindVoice<I, O, H>>;

type CueHandles<I, C extends Cue> = C extends KindCue
  ? readonly Handle<I>[]
  : readonly [ArcHandle<I>];

/**
 * A playing show: the owner every cue plays under, and each cue's own handles.
 *
 * @category show
 */
export interface ShowHandle<I = unknown, C extends readonly Cue[] = readonly Cue[]>
  extends OwnerHandle<I> {
  /**
   * Per cue, in show order, the handles of the voices it cued: one, several where its kind layered
   * them, or an arc cue's `ArcHandle`. For a show read as data, check whether the input cue’s
   * `kind` is undefined to identify an arc.
   */
  readonly cues: { readonly [K in keyof C]: CueHandles<I, C[K]> };
}
