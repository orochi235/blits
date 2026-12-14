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
  /** Alternate calls at this depth, used only when the tape has no stable call IDs. */
  alternatives?: readonly { id: number; timestamp: number }[];
}

export const standOf = (tape: Tape | undefined): Taped | undefined => {
  if (tape === undefined) return undefined;
  const depth = tape.undoDepth();
  const next = tape.timestampAt(depth);
  const branches = tape.idAt === undefined ? tape.branches() : undefined;
  return {
    depth,
    first: tape.timestampAt(0),
    last: tape.timestampAt(depth - 1),
    next,
    branch:
      branches !== undefined
        ? branches.find((b) => b.current)?.id
        : next === undefined
          ? undefined
          : (tape.idAt?.(depth) ?? tape.branches().find((b) => b.current)?.id),
    alternatives: branches
      ?.filter((b) => !b.current)
      .map(({ id, timestamp }) => ({ id, timestamp })),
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
): { made: 'tape' | 'host' | 'none'; to?: number } {
  // Letting go of old calls moves every call down the tape; it lets go of every call before a
  // host time, the first call included, so an unchanged first call means none was let go of.
  const after =
    now.first === was.first || was.last === undefined ? was.depth : tape.depthAt(was.last);
  if (now.depth > after) {
    const played = tape.timestampAt(after);
    const id = tape.idAt?.(after);
    if (host) return { made: 'host' };
    if (
      id === undefined &&
      now.branch !== undefined &&
      now.branch !== was.branch &&
      kept(now.branch)
    )
      return { made: 'tape', to: now.branch };
    if (id === undefined && played !== was.next) {
      const candidates = was.alternatives?.filter(
        ({ id, timestamp }) => timestamp === played && kept(id),
      );
      if (candidates?.length === 1) return { made: 'tape', to: candidates[0]?.id };
    }
    if (id === undefined ? played === was.next && played !== undefined : id === was.branch)
      return { made: 'tape' };
    if (was.branch !== undefined && id !== undefined && kept(id)) return { made: 'tape', to: id };
    return { made: 'host' };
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
