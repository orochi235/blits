import type { Frames } from '../engine/history/frames.js';
import type { Mixer } from '../engine/mix/mixer.js';
import type { Voice } from '../engine/voice/voice.js';
import { type Answers, oldestFrame, varies } from './answers.js';
import { SubjectHistory } from './subject-history.js';

/** The fold that last marked a voice, and the cue it marked: a park and a cue again make another. */
interface Meeting {
  fold: number;
  readonly seq: number;
  readonly firstSeq?: number;
}

type Timeline = Meeting[] & { cuts?: number };

interface Registration<I> {
  readonly firstFold: number;
  readonly left: Timeline;
  readonly dropped: Timeline;
  revived?: SubjectHistory<Voice<I, unknown>, Timeline>;
  off: number | undefined;
}

interface Mark {
  readonly cuedSeq: number;
  epoch: number;
  readonly takes: Timeline;
}

function keep(takes: Timeline, entry: Meeting, first: number, frames?: Frames): void {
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
  if (frames === undefined || frames.cuts === (takes.cuts ?? 0)) return;
  let kept = 0;
  for (let i = 0; i < takes.length - 1; i++) {
    const take = takes[i] as Meeting;
    if (frames.reaches(take.seq, (takes[i + 1] as Meeting).seq, false)) takes[kept++] = take;
  }
  takes[kept++] = takes[takes.length - 1] as Meeting;
  takes.length = kept;
  takes.cuts = frames.cuts;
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
  private readonly registrations = new SubjectHistory<I, Registration<I>>();
  private relistsUntilSweep = 32;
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
      if (voice.parted?.has(subject)) return undefined;
      const a = answers();
      const row = a.index(subject);
      if (row === undefined) return undefined;
      const registered = this.registrations.get(subject);
      if (
        registered !== undefined &&
        (registered.firstFold >= meeting.fold ||
          (registered.dropped.at(-1)?.fold ?? -Infinity) >= meeting.fold ||
          (registered.left.at(-1)?.fold ?? -Infinity) >= meeting.fold ||
          (registered.revived?.get(voice)?.at(-1)?.fold ?? -Infinity) >= meeting.fold)
      )
        return undefined;
      return a.keptDelay(voice, row);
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
      const registered = this.registrations.get(subject);
      if (registered !== undefined) this.cut(registered.dropped);
      if (dropped !== undefined) for (const row of rows) dropped(row);
    };
    this.forgot = (voice, subject) => {
      answers().forget(voice, subject);
      const registered = this.registrations.get(subject);
      if (registered === undefined || registered.off !== undefined) return;
      registered.revived ??= new SubjectHistory();
      let takes = registered.revived.get(voice);
      if (takes === undefined) {
        takes = [];
        registered.revived.set(voice, takes);
      }
      this.cut(takes);
    };
    mix.unheld = this.hook;
    mix.gpuSample = this.sample;
    mix.unmet = this.drop;
    mix.forgot = this.forgot;
  }

  /** Restores meeting marks to the tape frame. */
  back(frame: number): void {
    this.epoch++;
    for (const [, registered] of this.registrations) {
      rewind(registered.dropped, frame);
      rewind(registered.left, frame);
      for (const [voice, takes] of registered.revived ?? []) {
        rewind(takes, frame);
        if (takes.length === 0) registered.revived?.delete(voice);
      }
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
        mark = { cuedSeq: v.cuedSeq, epoch: this.epoch, takes: [] };
        this.marks.set(v, mark);
      }
      const last = mark.takes.at(-1);
      const seq = this.mix.seq;
      if (paged && last !== undefined && mark.epoch === this.epoch)
        mark.takes[mark.takes.length - 1] = { fold, seq, firstSeq: last.firstSeq ?? last.seq };
      else {
        keep(mark.takes, { fold, seq }, first, paged ? undefined : frames);
        mark.epoch = this.epoch;
      }
    }
  }

  private cut(takes: Timeline): void {
    this.epoch++;
    const { frames, pager } = this.mix.transport;
    keep(
      takes,
      { fold: this.folds, seq: this.mix.seq },
      oldestFrame(this.mix),
      pager === null ? frames : undefined,
    );
  }

  /** A gap is dated where the subject left, and ends meetings through its rejoin. */
  relist(was: readonly I[], list: readonly I[]): void {
    const before = new Set(was);
    const now = new Set(list);
    for (const subject of before) {
      if (now.has(subject)) continue;
      const registered = this.registrations.get(subject);
      if (registered === undefined) continue;
      registered.off = this.mix.seq;
      this.cut(registered.left);
    }
    for (const subject of now) {
      if (before.has(subject)) continue;
      const registered = this.registrations.get(subject);
      this.epoch++;
      if (registered === undefined)
        this.registrations.set(subject, {
          firstFold: this.folds,
          left: [],
          dropped: [],
          off: undefined,
        });
      else {
        const gap = registered.left.at(-1);
        if (gap !== undefined && gap.seq === registered.off) gap.fold = this.folds;
        registered.off = undefined;
      }
    }
    if (this.mix.transport.pager !== null || --this.relistsUntilSweep > 0) return;
    const first = oldestFrame(this.mix);
    for (const [subject, registered] of this.registrations.valuesById())
      if (registered.off !== undefined && registered.off < first)
        this.registrations.delete(subject);
    this.relistsUntilSweep = Math.max(32, this.registrations.countById);
  }

  close(): void {
    if (this.mix.unheld === this.hook) this.mix.unheld = null;
    if (this.mix.gpuSample === this.sample) this.mix.gpuSample = null;
    if (this.mix.unmet === this.drop) this.mix.unmet = null;
    if (this.mix.forgot === this.forgot) this.mix.forgot = null;
    this.marks = new WeakMap();
    this.registrations.clear();
  }
}
