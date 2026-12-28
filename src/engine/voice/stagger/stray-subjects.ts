import { Store } from '../../history/seek/store.js';
import { absent, Numbers } from '../../subject/numbers.js';

export class StraySubjects<I> {
  private readonly slots = new Store<I, number>();
  private readonly numbers = new Numbers<I>(this);
  size = 0;

  forget(): void {
    this.size--;
  }

  has(subject: I): boolean {
    return this.slots.has(subject);
  }

  add(subject: I): void {
    if (this.slots.has(subject)) return;
    this.slots.set(subject, this.numbers.take(subject));
    this.size++;
  }

  delete(subject: I): void {
    const slot = this.slots.get(subject);
    if (slot === undefined) return;
    this.slots.delete(subject);
    this.numbers.release(slot);
  }

  *[Symbol.iterator](): IterableIterator<I> {
    for (let slot = 0; slot < this.numbers.size; slot++) {
      const subject = this.numbers.subject(slot);
      if (subject !== absent) yield subject;
    }
  }
}
