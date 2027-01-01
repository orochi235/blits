import type { Mixer } from '../engine/mix/mixer.js';
import type { Voice } from '../engine/voice/voice.js';
import { type Answers, oldestFrame, varies } from './answers.js';

/** The fold that last marked a voice, and the cue it marked: a park and a cue again make another. */
interface Meeting {
  readonly fold: number;
  readonly seq: number;
  readonly firstSeq?: number;
}

interface Mark {
  readonly cuedSeq: number;
  epoch: number;
  cuts: number;
  readonly takes: Meeting[];
}

function keep(takes: Meeting[], entry: Meeting, first: number): void {
  const last = takes.at(-1);
  if (last?.seq === entry.seq) {
    if (last.firstSeq !== undefined && last.firstSeq < entry.seq) {
      takes[takes.length - 1] = { ...last, seq: entry.seq - 1 };
      takes.push(entry);
    } else takes[takes.length - 1] = entry;
  } else takes.push(entry);
  let skip = 0;
  while ((takes[skip + 1]?.seq ?? Infinity) <= first) skip++;
  if (skip > 0) takes.splice(0, skip);
}

function rewind(takes: Meeting[], frame: number): void {
  while ((takes.at(-1)?.firstSeq ?? takes.at(-1)?.seq ?? -Infinity) > frame) takes.pop();
  const last = takes.at(-1);
  if (last !== undefined && last.seq > frame) takes[takes.length - 1] = { ...last, seq: frame };
}

/**
 * The voices the gpu side has folded, for the mix's `unheld`: where the GPU folds a voice the CPU
 * keeps no record of its subjects, so a change made to one is timed as a host probing every frame
 * would have it, by the delay the record would hold. Forgets what the CPU would: a voice parked by
 * a seek back before its cue, and a dropped subject, until a fold meets them again; and has the
 * answers ask a voice's `target` afresh for a subject it let go of by a drop or a bringing back.
 */
export class Met<I> {
  private marks = new WeakMap<Voice<I, unknown>, Mark>();
  /** Registered subjects dropped since a fold, by the count of folds then. */
  private readonly dropped = new Map<I, Meeting[]>();
  private readonly joined = new Map<I, number>();
  private folds = 0;
  private epoch = 0;
  private readonly hook: NonNullable<Mixer<I, unknown>['unheld']>;
  readonly delay: NonNullable<Mixer<I, unknown>['foldDelay']>;
  private readonly sample: NonNullable<Mixer<I, unknown>['gpuSample']>;
  private readonly drop: NonNullable<Mixer<I, unknown>['unmet']>;
  private readonly forgot: NonNullable<Mixer<I, unknown>['forgot']>;

  constructor(
    private readonly mix: Mixer<I, unknown>,
    answers: () => Answers<I>,
    dropped?: (row: number) => void,
    sample?: (
      voice: Voice<I, unknown>,
      row: number,
    ) => { stepped: number; probed: number } | undefined,
  ) {
    this.hook = (voice, subject) => {
      const mark = this.marks.get(voice);
      const meeting = mark?.takes.at(-1);
      if (meeting === undefined || mark?.cuedSeq !== voice.cuedSeq) return undefined;
      const gone = this.dropped.get(subject)?.at(-1);
      if (gone !== undefined && gone.fold >= meeting.fold) return undefined;
      const joined = this.joined.get(subject);
      if (joined !== undefined && joined >= meeting.fold) return undefined;
      if (voice.parted?.has(subject)) return undefined;
      const a = answers();
      const row = a.index(subject);
      return row === undefined ? undefined : a.keptDelay(voice, row);
    };
    this.delay = (voice, subject) => {
      if (voice.parted?.has(subject)) return undefined;
      const a = answers();
      const i = a.index(subject);
      if (i === undefined) return undefined;
      if (!varies(voice as Voice<unknown, unknown>)) return 0;
      return a.delayOf(voice, subject, i);
    };
    this.sample = (voice, subject) => {
      if (sample === undefined || this.hook(voice, subject) === undefined) return undefined;
      const row = answers().index(subject);
      return row === undefined ? undefined : sample(voice, row);
    };
    this.drop = (subject) => {
      const rows = answers().rowsOf(subject);
      if (rows.length === 0) return;
      let takes = this.dropped.get(subject);
      if (takes === undefined) {
        takes = [];
        this.dropped.set(subject, takes);
      }
      this.epoch++;
      keep(takes, { fold: this.folds, seq: mix.seq }, oldestFrame(mix));
      if (dropped !== undefined) for (const row of rows) dropped(row);
    };
    this.forgot = (voice, subject) => answers().forget(voice, subject);
    mix.unheld = this.hook;
    mix.gpuSample = this.sample;
    mix.unmet = this.drop;
    mix.forgot = this.forgot;
  }

  /** Restores meeting marks to the tape frame. */
  back(frame: number): void {
    this.epoch++;
    for (const [subject, takes] of this.dropped) {
      rewind(takes, frame);
      if (takes.length === 0) this.dropped.delete(subject);
    }
    for (const voice of [...this.mix.cued, ...this.mix.gone]) {
      const mark = this.marks.get(voice);
      if (mark === undefined) continue;
      rewind(mark.takes, frame);
      if (mark.takes.length === 0) this.marks.delete(voice);
    }
  }

  /** This frame's folded voices: the CPU would hold a record of each subject they reach from now. */
  mark(voices: readonly Voice<I, unknown>[]): void {
    const fold = ++this.folds;
    const first = oldestFrame(this.mix);
    const { frames, pager } = this.mix.transport;
    const paged = pager !== null;
    for (const v of voices) {
      let mark = this.marks.get(v);
      if (mark?.cuedSeq !== v.cuedSeq) {
        mark = { cuedSeq: v.cuedSeq, epoch: this.epoch, cuts: frames.cuts, takes: [] };
        this.marks.set(v, mark);
      }
      const last = mark.takes.at(-1);
      const seq = this.mix.seq;
      if (paged && last !== undefined && mark.epoch === this.epoch)
        mark.takes[mark.takes.length - 1] = { fold, seq, firstSeq: last.firstSeq ?? last.seq };
      else {
        keep(mark.takes, { fold, seq }, first);
        mark.epoch = this.epoch;
        if (!paged && mark.cuts !== frames.cuts) {
          const { takes } = mark;
          let kept = 0;
          for (let i = 0; i < takes.length - 1; i++) {
            const take = takes[i] as Meeting;
            if (frames.reaches(take.seq, (takes[i + 1] as Meeting).seq, false))
              takes[kept++] = take;
          }
          takes[kept++] = takes[takes.length - 1] as Meeting;
          takes.length = kept;
          mark.cuts = frames.cuts;
        }
      }
    }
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
    for (const s of now)
      if (!before.has(s)) {
        this.joined.set(s, this.folds);
        this.epoch++;
      }
  }

  close(): void {
    if (this.mix.unheld === this.hook) this.mix.unheld = null;
    if (this.mix.gpuSample === this.sample) this.mix.gpuSample = null;
    if (this.mix.unmet === this.drop) this.mix.unmet = null;
    if (this.mix.forgot === this.forgot) this.mix.forgot = null;
    this.marks = new WeakMap();
    this.dropped.clear();
    this.joined.clear();
  }
}
