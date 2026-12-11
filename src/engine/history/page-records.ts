import type { Paged } from '../../types.js';

interface OrderedPage {
  order: number;
  value: unknown;
  objectSubject?: true;
}

function isOrdered(data: unknown): data is OrderedPage {
  return typeof data === 'object' && data !== null && 'order' in data && 'value' in data;
}

export function pageOrder(r: Paged): number {
  return isOrdered(r.data) ? r.data.order : 0;
}

export function lifeData(r: Paged): Paged {
  return isOrdered(r.data) ? { ...r, data: r.data.value } : r;
}

export function objectPage(record: Paged): boolean {
  return isOrdered(record.data) && record.data.objectSubject === true;
}

/** A subject's key in history records; undefined for the unit subject. */
export type Key = string | number | undefined;

/** An object subject whose key survives its collection. */
export const GONE = Symbol('collected history subject');

/**
 * Object subjects by key, for a mix with a store, held weakly: a subject the host has let go of
 * can never be probed again, so nothing it kept is put back.
 */
export class Keys {
  private readonly refs = new Map<string | number, WeakRef<object>>();
  private readonly primitives = new Map<string | number, unknown>();
  private readonly gone = new FinalizationRegistry<string | number>((key) => {
    const ref = this.refs.get(key);
    if (ref !== undefined && ref.deref() === undefined) this.refs.delete(key);
  });

  constructor(private readonly of: ((subject: never) => string | number) | undefined) {}

  /** The key a subject is paged under; throws for an object subject without `keyOf`. */
  key(subject: unknown): Key {
    if (subject === undefined || typeof subject === 'string' || typeof subject === 'number')
      return subject;
    const of = this.of;
    if (of === undefined)
      throw new Error(
        'blits: a mix whose history has a store pages its subjects by key; give it keyOf for subjects that are not strings or numbers',
      );
    const key = of(subject as never);
    if (!isObjectSubject(subject)) {
      this.primitives.set(key, subject);
    } else if (this.refs.get(key)?.deref() !== subject) {
      this.refs.set(key, new WeakRef(subject));
      this.gone.register(subject, key);
    }
    return key;
  }

  /** The subject a key stands for: an object the mix met under it, else the key itself. */
  subject(key: Key, objectSubject = false): unknown {
    if (key === undefined) return undefined;
    const ref = this.refs.get(key);
    if (ref !== undefined) return ref.deref() ?? GONE;
    return objectSubject ? GONE : this.primitives.has(key) ? this.primitives.get(key) : key;
  }

  weak(key: Key): boolean {
    return key !== undefined && this.refs.has(key);
  }
}

export function isObjectSubject(subject: unknown): subject is object {
  return (typeof subject === 'object' && subject !== null) || typeof subject === 'function';
}

/** Keeps distinct subject lives that share a store key. */
export class PagedLives {
  private readonly records = new Map<
    string,
    { first: Paged; lives: { at: number; data: unknown }[] }
  >();

  readonly add = (r: Paged): void => {
    const key = JSON.stringify([r.mix, r.stream, r.voice, r.subject, r.seq]);
    const rows = (r.data as { lives?: { at: number; data: unknown }[] } | null)?.lives ?? [
      { at: r.at, data: r.data },
    ];
    const group = this.records.get(key);
    if (group === undefined) this.records.set(key, { first: r, lives: [...rows] });
    // A send row can already carry a life paged with it here.
    else
      for (const row of rows)
        if (!isOrdered(row.data) || !group.lives.some((l) => sameLife(l.data, row.data)))
          group.lives.push(row);
  };

  packed(): Paged[] {
    return [...this.records.values()].map(({ first, lives }) =>
      lives.length === 1 ? first : { ...first, data: { lives } },
    );
  }
}

function sameLife(a: unknown, b: unknown): boolean {
  return isOrdered(a) && isOrdered(b) && a.order === b.order;
}

/** Expands packed lives while accepting the former single-life record. */
export function pagedLives(record: Paged): Paged[] {
  const data = record.data as { lives?: { at: number; data: unknown }[] } | null;
  if (data?.lives === undefined) return [record];
  return data.lives.map(({ at, data }) => ({ ...record, at, data }));
}
