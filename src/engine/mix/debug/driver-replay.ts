import { collect, historySpan, run } from './driver-run.js';
import type { DriverScene } from './drivercheck.js';
import { type Baseline, describe } from './outputs.js';

type First = (
  play: (f: number) => unknown,
  from: number,
  expected: (f: number) => unknown,
  to?: number,
) => string | undefined;

/**
 * What a driver whose output follows the mix gets wrong across seeks beyond one seek back: two
 * seeks with no frame between, and, where the scene makes one, a call of its own on the tape.
 */
export function seeksAgain(
  scene: DriverScene,
  ms: number,
  frames: number,
  want: Baseline,
  first: First,
): string[] {
  const problems: string[] = [];
  const eighth = Math.floor(frames / 8);
  const quarter = Math.floor(frames / 4);
  const half = Math.floor(frames / 2);
  const on = half + quarter;
  // Past the frame every seek back here goes to, however few frames the scene plays.
  const callAt = Math.max(half, quarter + 1);
  try {
    const sought = run(scene, false, ms);
    for (let f = 0; f <= frames; f++) sought.frame(f);
    sought.seek(frames, quarter);
    for (let f = quarter + 1; f <= half; f++) sought.frame(f);
    sought.seek(half, eighth);
    const reached = sought.seek(eighth, on);
    const off = first(
      (f) => (f === reached ? sought.draw() : sought.frame(f)),
      reached,
      (f) => want.at(f),
    );
    if (off !== undefined)
      problems.push(
        `after a seek back to frame ${eighth} and on to ${reached} with no frame between, drawing and playing on puts out ${off} played first`,
      );
  } catch (e) {
    problems.push(`threw across two seeks with no frame between: ${describe(e)}`);
  }

  try {
    let called = run(scene, false, ms);
    if (called.r.call === undefined) return problems;
    // A replay makes the call in the sync of its frame, before the driver's frame work, so the
    // first run makes it there too.
    const play = (r: ReturnType<typeof run>, f: number) =>
      r.frame(f, f === callAt ? () => r.r.call?.() : undefined);
    let wantCalled = collect(called, frames, play);
    const span = historySpan(called);
    if (span > ms) {
      ms = span;
      called = run(scene, false, ms);
      wantCalled = collect(called, frames, play);
      want = collect(run(scene, false, ms), frames);
    }
    const sought = run(scene, false, ms);
    for (let f = 0; f <= frames; f++) play(sought, f);
    sought.seek(frames, quarter);
    let off = first(
      (f) => sought.frame(f),
      quarter + 1,
      (f) => wantCalled.at(f),
    );
    // A check that fails stops its run short of the frame the next seek counts from.
    if (off !== undefined)
      return [
        ...problems,
        `after a seek back to frame ${quarter}, playing on past its call at frame ${callAt} puts out ${off} played first`,
      ];
    sought.seek(frames, quarter);
    const original = sought.tape.branches().find((b) => b.current)?.id;
    // A host call no driver sees, made at the frame sought so it stays clear of the driver's call.
    sought.r.mix.call('checkDriver', () => {});
    off = first(
      (f) => sought.frame(f),
      quarter + 1,
      (f) => want.at(f),
    );
    if (off !== undefined)
      return [
        ...problems,
        `after a seek back and a host call starting a new future, it puts out ${off} with no call at frame ${callAt}`,
      ];
    sought.seek(frames, quarter);
    const old = sought.tape.branches().find((b) => b.id === original && !b.current);
    if (old === undefined)
      return [
        ...problems,
        `after a seek back and a host call starting a new future, its tape keeps no branch with the call at frame ${callAt} to switch back to`,
      ];
    sought.tape.switchBranch(old.id);
    off = first(
      (f) => sought.frame(f),
      quarter + 1,
      (f) => wantCalled.at(f),
    );
    if (off !== undefined)
      problems.push(
        `after switchBranch back to the future with its call at frame ${callAt}, it puts out ${off} played first`,
      );
  } catch (e) {
    problems.push(`threw across a seek past its call: ${describe(e)}`);
  }
  return problems;
}
