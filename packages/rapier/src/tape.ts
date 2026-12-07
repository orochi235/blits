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
}

export const standOf = (tape: Tape | undefined): Taped | undefined => {
  if (tape === undefined) return undefined;
  const depth = tape.undoDepth();
  return {
    depth,
    first: tape.timestampAt(0),
    last: tape.timestampAt(depth - 1),
    next: tape.timestampAt(depth),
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
  kept: (first: number) => boolean,
): { made: 'tape' | 'host' | 'none'; to?: number } {
  // Letting go of old calls moves every call down the tape; it lets go of every call before a
  // host time, the first call included, so an unchanged first call means none was let go of.
  const after =
    now.first === was.first || was.last === undefined ? was.depth : tape.depthAt(was.last);
  if (now.depth > after) {
    const played = tape.timestampAt(after);
    if (played === was.next) return { made: 'tape' };
    if (was.next !== undefined && played !== undefined && kept(played))
      return { made: 'tape', to: played };
    return { made: 'host' };
  }
  if (now.next !== was.next)
    return now.next === undefined ? { made: 'host' } : { made: 'none', to: now.next };
  return { made: 'none' };
}
