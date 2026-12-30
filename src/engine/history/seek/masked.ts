import { lastIndex } from '../sorted.js';
import { Store } from './store.js';

/** What one view in a line set a key to, `undefined` where it deleted it. */
interface Version<V> {
  at: number;
  value: V | undefined;
}

/** The writes of a chain of views over one store, each made over the one before. */
class Line<K, V> {
  readonly versions = new Store<K, Version<V>[]>();
  views = 0;

  constructor(readonly under: Store<K, V>) {}
}

/**
 * A store over another, for a copy that must not write the one it reads: what is set or deleted
 * here stays here, and a key deleted here is no longer read from the one under it. A view made
 * over the newest view of a line joins that line instead of wrapping it, so a lookup costs the
 * same however many copies deep it is.
 */
export class Masked<K, V> extends Store<K, V> {
  private readonly line: Line<K, V>;
  private readonly at: number;

  constructor(under: Store<K, V>) {
    super();
    this.line =
      under instanceof Masked && under.at === under.line.views ? under.line : new Line(under);
    this.at = ++this.line.views;
  }

  override get(key: K): V | undefined {
    const line = this.line;
    const list = line.versions.get(key);
    const v = list?.[lastIndex(list, this.at, true)];
    return v === undefined ? line.under.get(key) : v.value;
  }

  override set(key: K, value: V): void {
    this.write(key, value);
  }

  override delete(key: K): void {
    this.write(key, undefined);
  }

  override clear(): never {
    throw new Error('blits: cannot clear one view of a shared store');
  }

  /** Versions stay ordered by view, one a view, so a reader's nearest is the last at or before it. */
  private write(key: K, value: V | undefined): void {
    const line = this.line;
    const version = { at: this.at, value };
    const list = line.versions.get(key);
    if (list === undefined) {
      line.versions.set(key, [version]);
      return;
    }
    const i =
      this.at >= (list[list.length - 1] as Version<V>).at
        ? list.length
        : lastIndex(list, this.at, true) + 1;
    if (i > 0 && (list[i - 1] as Version<V>).at === this.at) list[i - 1] = version;
    else list.splice(i, 0, version);
  }
}
