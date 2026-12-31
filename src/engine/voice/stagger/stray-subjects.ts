import { Store } from '../../history/seek/store.js';
import { absent, Numbers } from '../../subject/numbers.js';

export class StraySubjects<I> {
  private slots = new Store<I, number>();
  private numbers = new Numbers<I>(this);
  private iterating = 0;
  size = 0;

  /** The numbers its subjects are held by, until it is next iterated, which can number them afresh. */
  get numbering(): Numbers<I> {
    return this.numbers;
  }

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
    if (this.iterating === 0 && this.numbers.size > Math.max(32, this.size * 2)) this.compact();
    this.iterating++;
    try {
      for (let slot = 0; slot < this.numbers.size; slot++) {
        const subject = this.numbers.subject(slot);
        if (subject !== absent) yield subject;
      }
    } finally {
      this.iterating--;
    }
  }

  private compact(): void {
    const previous = this.numbers;
    previous.adopt({ forget() {} });
    this.numbers = new Numbers(this);
    this.slots = new Store();
    this.size = 0;
    for (let slot = 0; slot < previous.size; slot++) {
      const subject = previous.subject(slot);
      if (subject !== absent) this.add(subject);
    }
  }
}
