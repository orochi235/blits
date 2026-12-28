import { Store } from '../history/seek/store.js';
import type { Parted } from '../subject/subject.js';
import { StraySubjects } from './stagger/stray-subjects.js';

/** Completed subject fades, iterable for history without holding object subjects alive. */
export class PartedSubjects<I> extends Store<I, Parted> {
  private readonly subjects = new StraySubjects<I>();

  constructor(entries?: Iterable<readonly [I, Parted]>) {
    super();
    if (entries !== undefined) for (const [subject, part] of entries) this.set(subject, part);
  }

  get size(): number {
    return this.subjects.size;
  }

  override set(subject: I, part: Parted): void {
    this.subjects.add(subject);
    super.set(subject, part);
  }

  override delete(subject: I): void {
    this.subjects.delete(subject);
    super.delete(subject);
  }

  *[Symbol.iterator](): IterableIterator<[I, Parted]> {
    for (const subject of this.subjects) {
      const part = this.get(subject);
      if (part !== undefined) yield [subject, part];
    }
  }
}
