import type { Mixer } from '../engine/mix/mixer.js';
import type { Voice } from '../engine/voice/voice.js';
import { type Answers, varies } from './answers.js';
import { reaches } from './unread.js';

/** The fold that last marked a voice, and the cue it marked: a park and a cue again make another. */
interface Mark {
  readonly fold: number;
  readonly cuedSeq: number;
  readonly seq: number;
}

/**
 * The voices the gpu side has folded, for the mix's `unheld`: where the GPU folds a voice the CPU
 * keeps no record of its subjects, so a change made to one is timed as a host probing every frame
 * would have it, by the delay the record would hold. Forgets what the CPU would: a voice parked by
 * a seek back before its cue, and a dropped subject, until a fold meets them again; and has the
 * answers ask a voice's `target` afresh for a subject it let go of by a drop or a bringing back.
 */
export class Met<I> {
  private readonly marks = new WeakMap<Voice<I, unknown>, Mark>();
  /** Registered subjects dropped since a fold, by the count of folds then. */
  private readonly dropped = new Map<I, { fold: number; seq: number }>();
  private readonly joined = new Map<I, number>();
  private folds = 0;
  private readonly hook: NonNullable<Mixer<I, unknown>['unheld']>;
  private readonly drop: NonNullable<Mixer<I, unknown>['unmet']>;
  private readonly unfollow: () => void;
  private readonly forgot: NonNullable<Mixer<I, unknown>['forgot']>;

  constructor(
    private readonly mix: Mixer<I, unknown>,
    answers: () => Answers<I>,
    dropped?: (row: number) => void,
  ) {
    this.hook = (voice, subject) => {
      const mark = this.marks.get(voice);
      if (mark === undefined || mark.cuedSeq !== voice.cuedSeq || voice.parted?.has(subject))
        return undefined;
      const gone = this.dropped.get(subject);
      if (gone !== undefined && gone.fold >= mark.fold) return undefined;
      const joined = this.joined.get(subject);
      if (joined !== undefined && joined >= mark.fold) return undefined;
      const a = answers();
      const i = a.index(subject);
      if (i === undefined) return undefined;
      if (!varies(voice as Voice<unknown, unknown>)) return 0;
      const { delays, reach } = a.of(voice);
      return reaches(reach, i) ? (delays?.[i] ?? 0) : undefined;
    };
    this.drop = (subject) => {
      const row = answers().index(subject);
      if (row === undefined) return;
      this.dropped.set(subject, { fold: this.folds, seq: mix.seq });
      dropped?.(row);
    };
    this.forgot = (voice, subject) => answers().forget(voice, subject);
    mix.unheld = this.hook;
    mix.unmet = this.drop;
    mix.forgot = this.forgot;
    this.unfollow = mix.onSeek(({ back, frame }) => {
      if (!back) return;
      for (const [subject, drop] of this.dropped)
        if (drop.seq > frame) this.dropped.delete(subject);
      for (const voice of [...mix.cued, ...mix.gone]) {
        const mark = this.marks.get(voice);
        if (mark !== undefined && mark.seq > frame) this.marks.delete(voice);
      }
    });
  }

  /** This frame's folded voices: the CPU would hold a record of each subject they reach from now. */
  mark(voices: readonly Voice<I, unknown>[]): void {
    const fold = ++this.folds;
    for (const v of voices) this.marks.set(v, { fold, cuedSeq: v.cuedSeq, seq: this.mix.seq });
  }

  /** Remembers when a subject joined, retaining drops of subjects still on the list. */
  relist(was: readonly I[], list: readonly I[]): void {
    const before = new Set(was);
    const now = new Set(list);
    for (const s of before) {
      if (now.has(s)) continue;
      this.dropped.delete(s);
      this.joined.delete(s);
    }
    for (const s of now) if (!before.has(s)) this.joined.set(s, this.folds);
  }

  close(): void {
    this.unfollow();
    if (this.mix.unheld === this.hook) this.mix.unheld = null;
    if (this.mix.unmet === this.drop) this.mix.unmet = null;
    if (this.mix.forgot === this.forgot) this.mix.forgot = null;
    this.dropped.clear();
    this.joined.clear();
  }
}
