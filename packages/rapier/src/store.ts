import type { HistoryStore, Paged } from '@msb235/blits';

/** The subject key the world's frame records go under in a history store, on the `host` stream. */
export const FRAMES = 'blits-rapier frames';
/** Follows `FRAMES` in the subject of a frame's part before a seek into it, ahead of its mix time. */
export const SPLIT = ' to ';
export const HOLDS = 'blits-rapier holds';
export const BRANCH = 'blits-rapier branch ';

/** A world paging its frames through a store: whose they are, and how to take them back. */
export interface Pages {
  ours(r: Paged): boolean;
  restore(records: readonly Paged[], from: number, t: number): void;
  name: string;
}

export const paging = new WeakMap<HistoryStore, Set<Pages>>();

/**
 * Wraps a history store so the worlds of physics mixes on a transport page their log of each
 * frame's pushes through it, and get it back on `prepare`. Make the transport with
 * `history: { ..., store: physicsStore(store) }`; a mix made alone wraps its own store.
 */
export function physicsStore(store: HistoryStore): HistoryStore {
  if (paging.has(store)) return store;
  const worlds = new Set<Pages>();
  const pending = new Set<{ through: number; pages: Paged[] }>();
  const wrapped: HistoryStore = {
    page(out) {
      store.page(out);
      for (const load of pending) for (const r of out) if (physicsRecord(r)) load.pages.push(r);
    },
    cut(seq) {
      store.cut(seq);
      for (const load of pending) {
        load.through = Math.min(load.through, seq);
        load.pages = load.pages.filter((r) => r.seq <= seq);
      }
    },
    async load(t) {
      const load = { through: Infinity, pages: [] as Paged[] };
      pending.add(load);
      try {
        const all = await store.load(t);
        const ready: [Pages, readonly Paged[], number][] = [];
        for (const w of [...worlds]) {
          // A replay to t starts at the world's latest copy at or before it.
          let from = -Infinity;
          for (const r of all)
            if (
              r.mix === w.name &&
              r.stream === 'snap' &&
              r.subject === 'world' &&
              r.seq <= load.through &&
              r.at <= t &&
              r.at > from
            )
              from = r.at;
          if (from === -Infinity) from = t;
          ready.push([w, from < t ? await store.load(from) : all, from]);
        }
        for (const [w, records, from] of ready)
          if (worlds.has(w))
            w.restore(
              merged(
                records.filter((r) => r.seq <= load.through),
                load.pages,
              ),
              from,
              t,
            );
        return all.filter((r) => !physicsRecord(r));
      } finally {
        pending.delete(load);
      }
    },
  };
  paging.set(wrapped, worlds);
  return wrapped;
}

/** What a load read, with the pages written meanwhile over the older copies it may have read of them. */
function merged(records: readonly Paged[], pages: readonly Paged[]): readonly Paged[] {
  if (pages.length === 0) return records;
  const byKey = new Map<string, Paged>();
  for (const list of [records, pages])
    for (const r of list)
      byKey.set(JSON.stringify([r.mix, r.stream, r.voice, r.subject, r.seq]), r);
  return [...byKey.values()];
}

export const framesSubject = (subject: Paged['subject']): boolean =>
  subject === FRAMES || (typeof subject === 'string' && subject.startsWith(FRAMES + SPLIT));

function physicsRecord(r: Paged): boolean {
  return (
    r.stream === 'host' &&
    r.voice === undefined &&
    (framesSubject(r.subject) ||
      r.subject === HOLDS ||
      (typeof r.subject === 'string' && r.subject.startsWith(BRANCH)))
  );
}
