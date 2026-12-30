/**
 * One of the five times a voice is known by on the mix clock. They are when its fade in begins
 * (`start`), when it is fully in (`in`), when its last pass ends (`coast`), when its fade out
 * begins (`out`), and when it is gone (`end`). An ordinary voice coasts when {@link Handle.played | `played`} resolves true, for its
 * latest-staggered subject: at its `out` where it does not freeze, and where it starts showing its
 * last frame where it does. A voice that loops for good, or fades before its last pass ends, never
 * coasts. An arc's `coast` marks the end of its hold, and its `played` resolves when its exit ends.
 *
 * @category score
 */
export type Mark = 'start' | 'in' | 'coast' | 'out' | 'end';

/**
 * A mark by name. It is one of a voice's own five, or one it places inside itself with {@link VoiceSpec.marks | `marks`}.
 *
 * @category score
 */
export type MarkName = Mark | (string & {});

/**
 * Selects voices and announced marks by their plan information. Without `score`,
 * it looks on the asker's score among siblings in the same mix and with the same owner, if any.
 * Naming a score looks across owners and mixes on the transport, even when the named score is
 * already the asker's own. Where several match, the resolver picks one:
 * `last` cued (the default), `first` cued, `next` (the earliest whose mark is still to come),
 * `earliest` or `latest` by the mark's time. An open `next` looks from its last placement
 * sample, or on its first search from the cue or an earlier placed start. The last usable pick
 * remains a candidate while the edge can move, even when the pick's time changes. Of departed voices it
 * meets those whose mark history still reaches, which a seek back can bring ahead again, and without
 * history those whose mark the mix has yet to pass. Whatever the
 * resolver, a voice that left further back than history reaches, or left at all without history,
 * answers only where no voice or announcement the mix still knows matches, so `first` and `earliest`
 * can pass over an older one. Of those voices the mix keeps only some marks for each name, tag, and
 * channel. An announcement
 * can match on name or tag for a top-level cue, or when the query names its score. Announcements
 * have no writes and answer every requested mark with their one timestamp.
 *
 * @category score
 */
export interface Query {
  /** The score to search across owners and mixes. Unset searches only the asker's siblings. */
  score?: string;
  name?: string;
  tag?: string;
  /** A channel the voice's patch writes. */
  writes?: string;
  resolver?: 'last' | 'first' | 'next' | 'earliest' | 'latest';
}

/**
 * A time given by a query. It is `mark` of the voice `of` selects, moved by `by` ms, where
 * `mark` is one of its five or one it places inside itself with {@link VoiceSpec.marks | `marks`}. `after` is
 * sugar for that voice's `end`, `with` for its `start`, and `before` for its start less `by`. A
 * string selects by name. A selected announcement supplies the same time for any mark. `all` is the latest of its anchors, known once every one is; `any` the
 * earliest, known once no member still unknown could answer earlier. Either throws at the cue where it lists no anchors,
 * since the latest or earliest of none is no time: leave the anchor out where there is nothing to
 * wait for. A sibling’s start can fall
 * before their owner opens and still anchor another sibling on the owner’s clock.
 *
 * @category score
 */
export type Anchor =
  | {
      of: string | Query;
      mark: MarkName;
      by?: number;
      after?: never;
      with?: never;
      before?: never;
      all?: never;
      any?: never;
    }
  | {
      after: string | Query;
      mark?: never;
      by?: number;
      of?: never;
      with?: never;
      before?: never;
      all?: never;
      any?: never;
    }
  | {
      with: string | Query;
      mark?: never;
      by?: number;
      of?: never;
      after?: never;
      before?: never;
      all?: never;
      any?: never;
    }
  | {
      before: string | Query;
      mark?: never;
      by?: number;
      of?: never;
      after?: never;
      with?: never;
      all?: never;
      any?: never;
    }
  | {
      all: readonly Anchor[];
      mark?: never;
      by?: never;
      of?: never;
      after?: never;
      with?: never;
      before?: never;
      any?: never;
    }
  | {
      any: readonly Anchor[];
      mark?: never;
      by?: never;
      of?: never;
      after?: never;
      with?: never;
      before?: never;
      all?: never;
    };

/**
 * Where a voice sits on the mix clock. It sets at most one of `start` and `in`, and at most one of
 * `out` and `end`. A number is a timestamp on the host's clock for a top-level voice, or ms on its
 * owner's clock for an owned voice. An anchor reads another voice's mark. An unresolved `start`
 * or `in` anchor keeps the voice pending. A voice whose start was placed in the past starts partway
 * through. An unresolved `out` or `end` anchor leaves playback going without fixing that edge.
 * A fade out begins no earlier than
 * the voice starts: an `end` that leaves less room than `fade.out` shortens the fade to fit, and
 * one before the start makes the voice an instant, which starts and ends at its start and shows
 * nothing.
 *
 * @category score
 */
export interface Placement {
  start?: number | Anchor;
  in?: number | Anchor;
  out?: number | Anchor;
  end?: number | Anchor;
}

/**
 * One mark as {@link Mix.marks | `marks`} lists it. It is one of a voice's, or one the host announced on a score,
 * which has a name and no voice.
 *
 * @category score
 */
export interface Marked {
  /** Host time: when it falls on the host's clock. */
  timestamp: number;
  /**
   * Which of a voice's marks this is. It is one of its five or one it placed inside itself;
   * undefined for an announced mark.
   */
  mark: MarkName | undefined;
  /** The voice it belongs to; undefined for an announced mark. */
  voice: number | undefined;
  score: string | undefined;
  name: string | undefined;
  tags: readonly string[];
  /** The voice's {@link VoiceSpec.track | `track`}; undefined for an announced mark or a voice with none. */
  track: string | undefined;
  /** The `name` of the mix the voice is in, or that announced the mark. Undefined for none. */
  mix: string | undefined;
}

/**
 * An event at a time on a voice's own clock. `book` hands it to a host ahead of time. It plays once
 * per pass the voice plays forward, and not where its clock runs back through it, by its own `rate`
 * or an owner's. One that a `seek` puts behind the voice, on the cue or later, is skipped.
 * It is for the voice and not per subject, so {@link VoiceSpec.stagger | `stagger`}
 * does not spread it.
 *
 * @category score
 */
export interface Hit<E = unknown> {
  /**
   * Voice ms into each pass, from 0 up to but excluding the pass length after
   * {@link VoiceSpec.remap | `remap`}. Without a finite pass, any finite time from 0 is allowed.
   */
  at: number;
  event: E;
}

/**
 * One pass of one hit, as `book` takes it.
 *
 * @category score
 */
export interface BookedHit<E = unknown, I = unknown> {
  /** Host time: when it falls on the host's clock. */
  timestamp: number;
  voice: number;
  /** Which of the voice's {@link VoiceSpec.hits | `hits`}, by index. */
  hit: number;
  /** Which pass, 0 first. */
  pass: number;
  event: E;
  score: string | undefined;
  name: string | undefined;
  tags: readonly string[];
  track: string | undefined;
  /** The subjects its voice names with `subjects`; undefined for a voice that names none. */
  subjects: readonly I[] | undefined;
}

/**
 * What `book` takes. It names an outside clock, how far ahead to book on it, and what to do with
 * each item. `E` is the caller’s assertion about hit events, unchecked.
 *
 * @category score
 */
export interface BookOptions<E = unknown, I = unknown> {
  /**
   * The outside clock, in ms. It is `audio.currentTime * 1000`, `performance.now()`, or whatever
   * the host schedules against. Read once a sync, on a seek of the mix and on cancellation. It alone says
   * whether a booking has played, however far host time has got. The mix maps its host time onto it by an offset
   * that folds in 5% of each frame's difference, and starts over from the clock's own reading on a
   * jump past 50 ms, such as a suspended context or a hidden tab, and where host time goes back.
   */
  clock: () => number;
  /** How far ahead to book, in finite, nonnegative host ms. It has to cover the longest gap between two syncs. */
  ahead: number;
  /** How late an item may be when first seen and still be taken, host ms. */
  late: number;
  /**
   * Called once per item, a mark as {@link Mix.marks | `marks`} lists it or a hit. `when` is on the outside clock;
   * `lateBy` is how many host ms past the item was when first seen, which is then taken at the
   * clock's now; it is 0 for one booked ahead. Return a {@link Taken.cancel | `cancel`} to hear about a booking whose time moved by
   * more than 1 ms or that went away (a seek, a rate or ramp on the voice or the mix, a fade, a
   * {@link Mix.rebase | `rebase`}, an anchor's target moving, the voice leaving). One host time has
   * passed but the outside clock has yet to play is due, so while the item itself stays put, only a shift of
   * more than 50 ms between the two clocks cancels it. A moved item is
   * taken again at the same sync if still within the booking window, or later when it comes into
   * range. One the outside clock played is not taken again unless a seek has the mix or the voice reach
   * it again. A take that throws stops neither the sync nor the takes after it,
   * and its item is not taken again; its error is thrown again on a microtask. A booking callback
   * cannot sync the transport whose booking pass called it.
   */
  // biome-ignore lint/suspicious/noConfusingVoidType: separately typed callbacks can return void.
  take(item: Marked | BookedHit<E, I>, when: number, lateBy: number): Taken | void;
  /** Book only the voices, and announced marks, carrying this tag. */
  tag?: string;
  /** Book only this score's voices and marks. */
  score?: string;
}

/**
 * What `BookOptions.take` may return for a booking it took.
 *
 * @category score
 */
export interface Taken {
  /** Called when the booking's time moved or it went away, as {@link BookOptions.take | `take`} says. */
  cancel(): void;
}

/**
 * A running booker, returned by `book`.
 *
 * @category score
 */
export interface Booker {
  /** Cancels every booking the outside clock has yet to play, and books nothing more. */
  cancel(): void;
  /**
   * Where host `timestamp` falls on the outside clock. It goes by the offset as the last sync left
   * it; NaN before the first sync.
   */
  at(timestamp: number): number;
}
