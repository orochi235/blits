/**
 * What one anchor waits on, as {@link Mix.waits | `waits`} answers: whose mark it follows, and when that
 * puts it.
 *
 * @category score
 */
export interface Wait {
  /** The form the anchor was written in. */
  readonly form: 'of' | 'after' | 'with' | 'before' | 'all' | 'any';
  /**
   * `known`: it answers `at`. `waiting`: it has no answer yet, or the clocks as they run never come to
   * it. `never`: it had none by the time what it places was settled, so it had no part in that.
   */
  readonly state: 'known' | 'waiting' | 'never';
  /** Host time it answers, its `by` counted; undefined unless `known`. */
  readonly at: number | undefined;
  /**
   * The `id` of the voice whose mark it follows, which can be one that has no time for that mark yet.
   * Undefined for a join, an announcement, or while its query finds none to follow.
   */
  readonly voice: number | undefined;
  /** The announcement it follows, as {@link Mix.marks | `marks`} names it. */
  readonly announced:
    | {
        readonly name: string;
        readonly score: string | undefined;
        readonly tags: readonly string[];
      }
    | undefined;
  /** What each anchor of an `all` or `any` waits on, in the order written; empty for any other. */
  readonly members: readonly Wait[];
}

/**
 * What a span's child waits its turn for, as {@link Mix.waits | `waits`} answers.
 *
 * @category score
 */
export interface Turn {
  /** The `id` of the child the span's last fit laid it after. */
  readonly voice: number;
  /** Host time that child lets it go; undefined while the span cannot place it, or its clock never comes to it. */
  readonly at: number | undefined;
  /** Whether the fit jumped it past that order, so it waited for no one. */
  readonly jumped: boolean;
}

/**
 * What a voice's placement waits on, as {@link Mix.waits | `waits`} answers: an entry for each of its
 * sides that has an anchor.
 *
 * @category score
 */
export interface Waits {
  readonly start?: Wait;
  readonly in?: Wait;
  /** Absent once the host's own `fade` has set when it leaves, as is `end`. */
  readonly out?: Wait;
  readonly end?: Wait;
  readonly earliest?: Wait;
  /** For a span's child laid out after another; absent for the first, or under `together`. */
  readonly turn?: Turn;
}
