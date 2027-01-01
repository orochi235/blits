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

/** The identity a store uses for one row, including its frame. */
export function pageKey(row: Paged): string {
  return JSON.stringify([row.mix, row.stream, row.voice, row.subject, row.seq]);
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
  /** The key `keyOf` gave each subject, asked once: teardown and paging file by it whatever it says later. */
  private readonly objects = new WeakMap<object, string | number>();
  private readonly others = new Map<unknown, string | number>();
  private readonly gone = new FinalizationRegistry<string | number>((key) => {
    const ref = this.refs.get(key);
    if (ref !== undefined && ref.deref() === undefined) this.refs.delete(key);
  });

  constructor(private readonly of: ((subject: never) => string | number) | undefined) {}

  /**
   * The key a subject is paged under, asked of the host at first and kept; throws for an object
   * subject without `keyOf`.
   */
  key(subject: unknown): Key {
    if (subject === undefined || typeof subject === 'string' || typeof subject === 'number')
      return subject;
    const known = this.known(subject);
    if (known === undefined) return this.ask(subject);
    if (isObjectSubject(subject)) this.refer(known, subject);
    return known;
  }

  /** The key a subject was given; undefined for the unit subject, and for one never asked about. */
  known(subject: unknown): Key {
    if (subject === undefined || typeof subject === 'string' || typeof subject === 'number')
      return subject;
    return isObjectSubject(subject) ? this.objects.get(subject) : this.others.get(subject);
  }

  private ask(subject: unknown): string | number {
    const of = this.of;
    if (of === undefined)
      throw new Error(
        'blits: a mix whose history has a store pages its subjects by key; give it keyOf for subjects that are not strings or numbers',
      );
    const key = of(subject as never);
    const registered = this.known(subject);
    if (registered !== undefined) return registered;
    if (isObjectSubject(subject)) {
      this.objects.set(subject, key);
      this.refer(key, subject);
    } else {
      this.others.set(subject, key);
      this.primitives.set(key, subject);
    }
    return key;
  }

  private refer(key: string | number, subject: object): void {
    if (this.refs.get(key)?.deref() === subject) return;
    this.refs.set(key, new WeakRef(subject));
    this.gone.register(subject, key);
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

/** One life's entry in a frame's row. */
export interface Life {
  at: number;
  data: unknown;
}

/** Puts a life's entry in a row, in place of the one it has there already. */
export function putLife(lives: Life[], life: Life): void {
  const i = lives.findIndex((l) => sameLife(l.data, life.data));
  if (i < 0) lives.push(life);
  else lives[i] = life;
}

/** Keeps distinct subject lives that share a store key. */
export class PagedLives {
  private readonly records = new Map<string, { first: Paged; lives: Life[] }>();

  readonly add = (r: Paged): void => {
    const key = JSON.stringify([r.mix, r.stream, r.voice, r.subject, r.seq]);
    const rows = livesIn(r) ?? [{ at: r.at, data: r.data }];
    const group = this.records.get(key);
    if (group === undefined) this.records.set(key, { first: r, lives: [...rows] });
    // A send row can already carry a life paged with it here.
    else for (const row of rows) putLife(group.lives, row);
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

/** The lives a packed row holds; undefined for a single life's own. */
export function livesIn(record: Paged): Life[] | undefined {
  return (record.data as { lives?: Life[] } | null)?.lives;
}

/** Expands packed lives while accepting the former single-life record. */
export function pagedLives(record: Paged): Paged[] {
  const lives = livesIn(record);
  if (lives === undefined) return [record];
  return lives.map(({ at, data }) => ({ ...record, at, data }));
}
