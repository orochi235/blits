import { absent } from '../engine/subject/numbers.js';
import type { Run } from '../values/motion/laws/stretch.js';
import type { Motions } from '../values/motion/motions.js';
import { reaches } from './unread.js';

/** A run the patch has not made: a subject's first stretch, and its flags. */
export interface Unmet {
  readonly run: Run;
}

/**
 * Which of a patch's subject numbers each registered subject's row holds. A subject the patch has
 * not met gets the first stretch it would have, without the patch numbering it: registering is
 * not meeting.
 */
export class Numbering<I> {
  /** By row, the subject's number in `motions`; -1 for one the patch has not met. */
  readonly slots: Int32Array;
  /** By row, an unmet subject's first stretch; undefined for a met one, or one not worked out yet. */
  private readonly unmet: (Unmet | undefined)[] = [];
  /** By subject number, the registered rows that use it. */
  private readonly rowsOf: (number[] | undefined)[] = [];
  private readonly bySubject = new Map<I, number[]>();

  constructor(
    private readonly motions: Motions<I>,
    private readonly list: readonly I[],
    private readonly reach: Uint32Array | null = null,
    readable: (row: number) => boolean = () => true,
  ) {
    this.slots = new Int32Array(list.length).fill(-1);
    list.forEach((subject, row) => {
      if (!reaches(reach, row)) return;
      const rows = this.bySubject.get(subject);
      if (rows === undefined) this.bySubject.set(subject, [row]);
      else rows.push(row);
    });
    for (const [subject, rows] of this.bySubject) {
      if (motions.known(subject) !== undefined) continue;
      const row = rows.find(readable);
      if (row !== undefined) this.unmetAt(row);
    }
    // An initializer can retarget a subject visited earlier. Read the numbers after they all run.
    for (const subject of this.bySubject.keys()) {
      const slot = motions.known(subject);
      if (slot !== undefined) this.rowsFor(slot);
      else {
        for (const row of this.bySubject.get(subject) ?? [])
          if (this.unmet[row]?.run !== motions.firsts?.get(subject)) this.unmet[row] = undefined;
      }
    }
  }

  /** Rows previously or currently assigned to a number, without recording anything. */
  inspect(slot: number, rows: Set<number>): void {
    for (const row of this.rowsOf[slot] ?? []) rows.add(row);
    const subject = this.motions.numbers.subject(slot);
    if (subject !== absent) for (const row of this.bySubject.get(subject) ?? []) rows.add(row);
  }

  /** A number's rows, matching it to its registered subject the first time it is seen. */
  rowsFor(slot: number): readonly number[] | undefined {
    const known = this.rowsOf[slot];
    if (known !== undefined) return known;
    const subject = this.motions.numbers.subject(slot);
    if (subject === absent) return undefined;
    const rows = this.bySubject.get(subject);
    if (rows === undefined) return undefined;
    this.rowsOf[slot] = rows;
    for (const row of rows) {
      this.slots[row] = slot;
      this.unmet[row] = undefined;
    }
    return rows;
  }

  /** Lets go of a released or reassigned number, returning the rows it held. */
  recheck(slot: number): readonly number[] | undefined {
    const rows = this.rowsOf[slot];
    if (rows === undefined) return undefined;
    const now = this.motions.numbers.subject(slot);
    if (now !== absent && this.bySubject.get(now) === rows) return undefined;
    this.rowsOf[slot] = undefined;
    for (const row of rows) {
      if (this.slots[row] === slot) {
        this.slots[row] = -1;
        this.unmet[row] = undefined;
      }
    }
    return rows;
  }

  /** An unnumbered subject was forgotten, so its rows need a new first stretch. */
  forget(subject: I): readonly number[] {
    const rows = this.bySubject.get(subject) ?? [];
    for (const row of rows) this.unmet[row] = undefined;
    return rows;
  }

  /** Unmet row `row`'s first stretch, worked out the first time it is asked. */
  unmetAt(row: number): Unmet | undefined {
    if (!reaches(this.reach, row)) return undefined;
    let u = this.unmet[row];
    const subject = this.list[row] as I;
    if (u === undefined || u.run !== this.motions.firsts?.get(subject)) {
      const run = this.motions.freshRun(subject);
      u = { run };
      this.unmet[row] = u;
    }
    return u;
  }

  /** An unnumbered row's initialized stretch, if a read has met it. */
  initial(row: number): Unmet | undefined {
    return this.unmet[row];
  }

  /** Row `row`'s release time, voice ms; undefined for an unmet one not worked out yet. */
  releaseAt(row: number): number | undefined {
    const s = this.slots[row] as number;
    if (s >= 0) return this.motions.runs[this.motions.base(s)] as number;
    return this.unmet[row]?.run.stretches[0]?.at;
  }
}
