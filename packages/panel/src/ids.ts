export const sameSubject = (a: unknown, b: unknown): boolean => a === b || Object.is(a, b);

export const isObjectSubject = (subject: unknown): subject is object =>
  (typeof subject === 'object' && subject !== null) || typeof subject === 'function';

/** Numbers subjects as they cross the seam, holding the objects weakly. */
export class Ids {
  private weak = new WeakMap<object, number>();
  private strong = new Map<unknown, number>();
  private back = new Map<number, WeakRef<object> | { value: unknown }>();
  private next = 1;

  of(subject: unknown): number {
    const object = isObjectSubject(subject);
    let id = object ? this.weak.get(subject) : this.strong.get(subject);
    if (id !== undefined) return id;
    id = this.next++;
    if (object) {
      this.weak.set(subject, id);
      this.back.set(id, new WeakRef(subject));
    } else {
      this.strong.set(subject, id);
      this.back.set(id, { value: subject });
    }
    return id;
  }

  /**
   * Forgets the ids of subjects that have been collected, and of the numbers, strings and other
   * plain subjects `kept` turns down, which nothing collects.
   */
  prune(kept: (subject: unknown) => boolean): void {
    for (const [id, b] of this.back)
      if (b instanceof WeakRef) {
        if (b.deref() === undefined) this.back.delete(id);
      } else if (!kept(b.value)) {
        this.back.delete(id);
        this.strong.delete(b.value);
      }
  }

  has(id: number): boolean {
    const b = this.back.get(id);
    return b instanceof WeakRef ? b.deref() !== undefined : b !== undefined;
  }

  get(id: number): unknown {
    const b = this.back.get(id);
    if (b === undefined) return undefined;
    return b instanceof WeakRef ? b.deref() : b.value;
  }
}
