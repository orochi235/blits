import type { Tape } from '@msb235/blits';

/**
 * Where a tape stands, in a few numbers whatever its length: how deep, and the host times of its
 * first, last applied and next call, and the next call’s branch id.
 */
export interface Taped {
  depth: number;
  first: number | undefined;
  last: number | undefined;
  next: number | undefined;
  branch: number | undefined;
  /** Sibling calls at this fork. Their timestamps also identify entries without IDs. */
  alternatives?: readonly { id: number; timestamp: number }[];
}

export const standOf = (tape: Tape | undefined): Taped | undefined => {
  if (tape === undefined) return undefined;
  const depth = tape.undoDepth();
  const next = tape.timestampAt(depth);
  const id = next === undefined ? undefined : tape.idAt?.(depth);
  const branches = next === undefined ? undefined : tape.branches();
  return {
    depth,
    first: tape.timestampAt(0),
    last: tape.timestampAt(depth - 1),
    next,
    branch: id ?? branches?.find((b) => b.current)?.id,
    alternatives: branches?.filter((b) => !b.current),
  };
};

/**
 * Who made the calls a tape took since `was`: the tape playing calls it held ahead, the host making
 * a new one, or nobody. `to` is the id of a different branch if the host picked one. The tape
 * may have played calls on it since the pick.
 */
export function madeSince(
  tape: Tape,
  was: Taped,
  now: Taped,
  kept: (branch: number) => boolean,
  host: boolean,
  picked = false,
): { made: 'tape' | 'host' | 'none'; to?: number; nested?: number } {
  // Letting go of old calls moves every call down the tape; it lets go of every call before a
  // host time, the first call included, so an unchanged first call means none was let go of.
  const after =
    now.first === was.first || was.last === undefined ? was.depth : tape.depthAt(was.last);
  if (now.depth > after) {
    const played = tape.timestampAt(after);
    if (host) return { made: 'host' };
    let id = tape.idAt?.(after);
    if (id === undefined) {
      if (played === was.next && played !== undefined) id = was.branch;
      else {
        const candidates = was.alternatives?.filter(
          (branch) => branch.timestamp === played && kept(branch.id),
        );
        if (candidates?.length === 1) id = candidates[0]?.id;
      }
    }
    if (id === undefined || (id !== was.branch && !kept(id))) return { made: 'host' };
    const result: { made: 'tape'; to?: number; nested?: number } = { made: 'tape' };
    if (kept(id)) result.to = id;
    // Merely replaying into a fork does not pick its pending call. A branch event identifies a
    // separate pick there; without one, resolve it when that call replays or the stand changes.
    if (picked && now.branch !== undefined) result.nested = now.branch;
    return result;
  }
  if (now.branch !== was.branch)
    return now.branch === undefined ? { made: 'host' } : { made: 'none', to: now.branch };
  return { made: 'none' };
}

/** Weasel reports branch picks before a sync can pass the fork, and pushes separately from redo. */
export function observeTape(
  tape: Tape | undefined,
  listener: (event: { kind: string }) => void,
): (() => void) | undefined {
  return (
    tape as (Tape & { observe?: (fn: typeof listener) => () => void }) | undefined
  )?.observe?.(listener);
}
