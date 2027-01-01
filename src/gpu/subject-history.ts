import { isReference, Store } from '../engine/history/seek/store.js';

/** Subject records that can be visited on a seek without retaining object subjects. */
export class SubjectHistory<I, V> extends Store<I, V> {
  private refs: WeakMap<object, WeakRef<object>> | undefined;
  private objects: Set<WeakRef<object>> | undefined;
  private collected: FinalizationRegistry<WeakRef<object>> | undefined;

  override set(subject: I, value: V): void {
    if (isReference(subject) && !this.refs?.has(subject)) {
      this.refs ??= new WeakMap();
      this.objects ??= new Set();
      this.collected ??= new FinalizationRegistry((ref) => this.objects?.delete(ref));
      const ref = new WeakRef(subject);
      this.refs.set(subject, ref);
      this.objects.add(ref);
      this.collected.register(subject, ref, ref);
    }
    super.set(subject, value);
  }

  override delete(subject: I): void {
    if (isReference(subject)) {
      const ref = this.refs?.get(subject);
      if (ref !== undefined) {
        this.collected?.unregister(ref);
        this.objects?.delete(ref);
        this.refs?.delete(subject);
      }
    }
    super.delete(subject);
  }

  override clear(): void {
    for (const ref of this.objects ?? []) {
      this.collected?.unregister(ref);
      const subject = ref.deref();
      if (subject !== undefined) this.refs?.delete(subject);
    }
    this.objects?.clear();
    super.clear();
  }

  *[Symbol.iterator](): IterableIterator<[I, V]> {
    yield* this.valuesById();
    for (const ref of this.objects ?? []) {
      const subject = ref.deref() as I | undefined;
      if (subject === undefined) continue;
      const value = this.get(subject);
      if (value !== undefined) yield [subject, value];
    }
  }
}
