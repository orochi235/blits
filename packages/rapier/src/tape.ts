import type { Tape } from '@msb235/blits';

/**
 * Where a tape stands, in a few numbers whatever its length: how deep, and the host times of its
 * first call, its last call made and the next call ahead.
 */
export interface Taped {
  depth: number;
  first: number | undefined;
  last: number | undefined;
  next: number | undefined;
  branch: number | undefined;
}

export const standOf = (tape: Tape | undefined): Taped | undefined => {
  if (tape === undefined) return undefined;
  const depth = tape.undoDepth();
  const next = tape.timestampAt(depth);
  return {
    depth,
    first: tape.timestampAt(0),
    last: tape.timestampAt(depth - 1),
    next,
    branch:
      next === undefined
        ? undefined
        : (tape.idAt?.(depth) ?? tape.branches().find((b) => b.current)?.id),
  };
};

/**
 * Who made the calls a tape took since `was`: the tape playing calls it held ahead, the host making
 * a new one, or nobody. `to` is the host time of the first call of the branch `switchBranch` picked
 * instead of the one `was` stood on, where the host picked one; the tape may have played its
 * calls since too. A branch the host makes starts with a call `kept` does not know, so it never
 * passes for one picked.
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
