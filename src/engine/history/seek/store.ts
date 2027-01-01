export function isReference(value: unknown): value is object {
  return (typeof value === 'object' && value !== null) || typeof value === 'function';
}

/** What every store reads before its first write: never written, so always empty. */
const noWeak = new WeakMap<object, never>();
const noStrong = new Map<never, never>();

/**
 * Per-subject storage keyed by identity. Objects go in a WeakMap and are forgotten when the host
 * drops them; anything else — a string id, the unit subject of a mix with no subject dimension —
 * goes in a Map that only `delete` and `clear` empty, which is why a host keying by value should
 * call `Mix.drop`. Each map is made when first written, since a mix holds a store per voice and
 * patch; until then it is a shared empty one, so the field always holds a map.
 */
export class Store<K, V> {
  private weak: WeakMap<object, V> = noWeak;
  private strong: Map<K, V> = noStrong;
  /**
   * The first key that is not an object, and its value, held here until a second comes: a voice of
   * one subject keyed by id would otherwise spend a Map's smallest table on it.
   */
  private oneKey: K | typeof none = none;
  private oneValue: V | undefined = undefined;

  /** How many keys are held by value. */
  get countById(): number {
    return this.strong.size + (this.oneKey === none ? 0 : 1);
  }

  /** Enumerates records whose keys are held by value. */
  *valuesById(): IterableIterator<[K, V]> {
    if (this.oneKey !== none) yield [this.oneKey as K, this.oneValue as V];
    yield* this.strong;
  }

  get(key: K): V | undefined {
    if (isReference(key)) return this.weak.get(key);
    return same(this.oneKey, key) ? this.oneValue : this.strong.get(key);
  }

  /** The resident entry without asking a lazy store to materialize it. */
  peek(key: K): V | undefined {
    return isReference(key)
      ? this.weak.get(key)
      : same(this.oneKey, key)
        ? this.oneValue
        : this.strong.get(key);
  }

  set(key: K, value: V): void {
    if (isReference(key)) {
      if (this.weak === noWeak) this.weak = new WeakMap();
      this.weak.set(key, value);
      return;
    }
    if (this.strong === noStrong && (this.oneKey === none || same(this.oneKey, key))) {
      this.oneKey = key;
      this.oneValue = value;
      return;
    }
    if (this.strong === noStrong) this.strong = new Map();
    if (this.oneKey !== none) {
      this.strong.set(this.oneKey as K, this.oneValue as V);
      this.oneKey = none;
      this.oneValue = undefined;
    }
    this.strong.set(key, value);
  }

  /** As `get`, where `guess` may be the value for `key`, which a store that can tell spares a lookup. */
  find(key: K, _guess: V): V | undefined {
    return this.get(key);
  }

  has(key: K): boolean {
    return this.get(key) !== undefined;
  }

  delete(key: K): void {
    if (isReference(key)) this.weak.delete(key);
    else if (same(this.oneKey, key)) {
      this.oneKey = none;
      this.oneValue = undefined;
    } else this.strong.delete(key);
  }

  clear(): void {
    this.weak = noWeak;
    this.oneKey = none;
    this.oneValue = undefined;
    this.strong.clear();
  }
}

/** No key held inline. */
const none: unique symbol = Symbol('none');

/** A Map's key equality, SameValueZero: NaN finds NaN. */
const same = (a: unknown, b: unknown): boolean => a === b || Object.is(a, b);

/** A store that fills a missing entry from `make` on first ask. */
export class Filled<K, V> extends Store<K, V> {
  /** Keys deleted here, which are made afresh by whoever asks and never again by `make`. */
  private gone: Store<K, true> | null = null;

  constructor(private readonly make: (key: K) => V | undefined) {
    super();
  }

  override get(key: K): V | undefined {
    let v = super.get(key);
    if (v === undefined && this.gone?.get(key) !== true) {
      v = this.make(key);
      if (v !== undefined) super.set(key, v);
    }
    return v;
  }

  override delete(key: K): void {
    super.delete(key);
    this.gone ??= new Store();
    this.gone.set(key, true);
  }

  /** Empties it, deletions included, so `make` fills every key again. */
  override clear(): void {
    super.clear();
    this.gone = null;
  }
}

/** Where a line of copies stands on one key. */
export interface Stand<V> {
  /** What the copy at `at` holds, or held before deleting it. */
  value: V | undefined;
  /** The latest copy in the line to take the key, by its place there. */
  at: number;
  /** The first and last copies in the run holding this same value. */
  since: number;
  until: number;
  /** Whether the copy at `at` deleted the key. */
  gone: boolean;
  /** The copies before `at` that had the key deleted, as first and last copy pairs. */
  gaps?: number[];
  /** Explicit deletions inside a merged gap, kept so a write can split it. */
  deletions?: number[];
}

/**
 * One copy's view of a store kept once for a line of copies, each made from the one before. The
 * copy at `at` takes a key on from the copy before through `make`, given what that copy holds
 * where it is known, so a line read forward keeps one entry a key rather than one a copy. A copy
 * asked about a key a later copy has taken answers what that key's run of copies holds, or from a
 * store of its own.
 */
export class Along<K, V> extends Store<K, V> {
  private back: Store<K, V> | null = null;
  private backGone: Store<K, true> | null = null;

  constructor(
    readonly line: Store<K, Stand<V>>,
    readonly at: number,
    private readonly make: (key: K, before: V | undefined, known: boolean) => V | undefined,
  ) {
    super();
  }

  override get(key: K): V | undefined {
    const e = this.line.get(key);
    const at = this.at;
    if (e !== undefined) {
      if (e.at === at) return e.gone ? undefined : e.value;
      if (e.at > at) return this.behind(key, e);
      if (e.at === at - 1) {
        const v = this.make(key, e.gone ? undefined : e.value, true);
        if (v !== undefined) take(e, v, at);
        return v;
      }
    }
    const v = this.make(key, undefined, false);
    if (v !== undefined) this.advance(key, v);
    return v;
  }

  override set(key: K, value: V): void {
    this.backGone?.delete(key);
    this.own().set(key, value);
    this.advance(key, value);
  }

  private advance(key: K, value: V): void {
    const e = this.line.get(key);
    if (e === undefined)
      this.line.set(key, { value, at: this.at, since: this.at, until: this.at, gone: false });
    else if (e.at <= this.at) take(e, value, this.at);
    else {
      this.own().set(key, value);
      interrupt(e, this.at);
    }
  }

  override delete(key: K): void {
    this.back?.delete(key);
    const e = this.line.get(key);
    const at = this.at;
    if (e === undefined)
      this.line.set(key, { value: undefined, at, since: at, until: at, gone: true });
    else if (e.at > at) {
      this.ownGone().set(key, true);
    } else {
      if (e.at === at) e.until = Math.min(e.until, at - 1);
      passed(e, at);
      e.at = at;
      e.gone = true;
    }
  }

  override clear(): never {
    throw new Error('blits: cannot clear one view of a shared store');
  }

  private own(): Store<K, V> {
    this.back ??= new Store();
    return this.back;
  }

  private ownGone(): Store<K, true> {
    this.backGone ??= new Store();
    return this.backGone;
  }

  private behind(key: K, e: Stand<V>): V | undefined {
    if (this.backGone?.get(key) === true) return undefined;
    let v = this.back?.get(key);
    if (v !== undefined || (this.at >= e.since && this.at <= e.until)) return v ?? e.value;
    if (e.gaps !== undefined && within(e.gaps, this.at)) return undefined;
    v = this.make(key, undefined, false);
    if (v !== undefined) this.own().set(key, v);
    return v;
  }
}

/** Before the entry moves on to the copy at `at`, notes the copies up to it that had the key deleted. */
function passed<V>(e: Stand<V>, at: number): void {
  if (!e.gone || e.at >= at) return;
  e.gaps ??= [];
  const { gaps } = e;
  // One deleted at every copy keeps one run, not one a copy.
  if (gaps[gaps.length - 1] === e.at - 1) {
    gaps[gaps.length - 1] = at - 1;
    e.deletions ??= [];
    e.deletions.push(e.at);
  } else gaps.push(e.at, at - 1);
}

/** A write replaces the absent run from its copy up to the next explicit deletion. */
function interrupt<V>(e: Stand<V>, at: number): void {
  const { gaps, deletions } = e;
  if (gaps === undefined) return;
  for (let i = 0; i < gaps.length; i += 2) {
    const from = gaps[i] as number;
    const to = gaps[i + 1] as number;
    if (at < from) return;
    if (at > to) continue;
    let next: number | undefined;
    if (deletions !== undefined) {
      const index = deletions.findIndex((point) => point >= at);
      if (index >= 0) {
        if (deletions[index] === at) deletions.splice(index, 1);
        next = deletions[index];
      }
    }
    const ends: number[] = [];
    if (at > from) ends.push(from, at - 1);
    if (next !== undefined && next <= to) ends.push(next, to);
    gaps.splice(i, 2, ...ends);
    return;
  }
}

function take<V>(e: Stand<V>, value: V, at: number): void {
  passed(e, at);
  if (value !== e.value || e.until < at - 1) e.since = at;
  e.value = value;
  e.at = at;
  e.until = at;
  e.gone = false;
}

function within(gaps: readonly number[], at: number): boolean {
  for (let i = 0; i < gaps.length; i += 2)
    if (at >= (gaps[i] as number) && at <= (gaps[i + 1] as number)) return true;
  return false;
}
