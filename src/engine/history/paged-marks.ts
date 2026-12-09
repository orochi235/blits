import type { Announced } from '../time/transport/announce.js';

/** The first and last announced, and the earliest and latest by time, for one query. */
type Ends = [Announced, Announced, Announced, Announced];

/** Every query endpoint that can answer now or at a frame memory still holds. */
export function endMarks(
  marks: readonly Announced[],
  timeOf: (a: Announced) => number,
  firstSeq: number,
): Set<Announced> {
  const ends = new Map<string, Ends>();
  const out = new Set<Announced>();
  const keep = (e: Ends) => {
    for (const a of e) out.add(a);
  };
  const take = (key: string, a: Announced) => {
    const e = ends.get(key);
    if (e === undefined) {
      ends.set(key, [a, a, a, a]);
      return;
    }
    if (a.seq >= firstSeq) keep(e);
    const t = timeOf(a);
    if (a.order < e[0].order) e[0] = a;
    if (a.order > e[1].order) e[1] = a;
    if (t < timeOf(e[2])) e[2] = a;
    if (t > timeOf(e[3])) e[3] = a;
  };
  const takeScope = (scope: readonly (string | number)[], a: Announced) => {
    take(JSON.stringify([scope]), a);
    take(JSON.stringify([scope, a.name, null]), a);
    for (const tag of a.tags) {
      take(JSON.stringify([scope, null, tag]), a);
      take(JSON.stringify([scope, a.name, tag]), a);
    }
  };
  for (const a of [...marks].sort((a, b) => a.seq - b.seq || a.order - b.order)) {
    takeScope([a.score ?? a.slot], a);
    if (a.score !== undefined) takeScope([a.score, a.slot], a);
  }
  for (const e of ends.values()) keep(e);
  return out;
}
