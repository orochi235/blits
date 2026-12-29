import { collect, framesOf, historySpan, run, type Stood } from './driver-run.js';
import type { DriverScene } from './drivercheck.js';
import { type Baseline, describe } from './outputs.js';

type First = (
  play: (f: number) => unknown,
  frames: readonly number[],
  expected: (f: number) => unknown,
) => string | undefined;

/**
 * What a driver whose output follows the mix gets wrong across seeks beyond one seek back: two
 * seeks with no frame between, and, where the scene makes one, a call of its own on the tape. `line`
 * is what is left to seek to of the frames `want` was put out in.
 */
export function seeksAgain(
  scene: DriverScene,
  ms: number,
  frames: number,
  want: Baseline,
  line: readonly Stood[],
  first: First,
  sizeProblem: (what: string) => void,
): string[] {
  const problems: string[] = [];
  const end = line.length - 1;
  if (end < 1) return problems;
  try {
    const sought = run(scene, false, ms, sizeProblem);
    for (let f = 0; f <= frames; f++) sought.frame(f);
    const stood = sought.line;
    const last = stood.length - 1;
    sought.stand();
    const eighth = Math.floor(last / 8);
    const quarter = Math.floor(last / 4);
    const half = Math.floor(last / 2);
    sought.seekBack(stood[quarter] as Stood);
    for (const f of framesOf(stood, quarter + 1, half)) sought.frame(f);
    sought.seekBack(stood[eighth] as Stood);
    // Of frames at one mix time, the seek on lands on the last.
    const { time } = stood[half + quarter] as Stood;
    let on = half + quarter;
    while (stood[on + 1]?.time === time) on++;
    sought.seekOn(time);
    const reached = stood[on]?.f;
    const off = first(
      (f) => (f === reached ? sought.draw() : sought.frame(f)),
      framesOf(stood, on),
      (f) => want.at(f),
    );
    if (off !== undefined)
      problems.push(
        `after a seek back to frame ${stood[eighth]?.f} and on to ${reached} with no frame between, drawing and playing on puts out ${off} played first`,
      );
  } catch (e) {
    problems.push(`threw across two seeks with no frame between: ${describe(e)}`);
  }

  // Past the frame every seek back here goes to, however few frames the scene plays.
  const callAt = line[Math.max(Math.floor(end / 2), Math.floor(end / 4) + 1)]?.f as number;
  try {
    let called = run(scene, false, ms, sizeProblem);
    if (called.r.call === undefined) return problems;
    // A replay makes the call in the sync of its frame, before the driver's frame work, so the
    // first run makes it there too.
    const play = (r: ReturnType<typeof run>, f: number) =>
      r.frame(f, f === callAt ? () => r.r.call?.() : undefined);
    let wantCalled = collect(called, frames, play);
    const span = historySpan(called);
    if (span > ms) {
      ms = span;
      called = run(scene, false, ms, sizeProblem);
      wantCalled = collect(called, frames, play);
      want = collect(run(scene, false, ms, sizeProblem), frames);
    }
    const sought = run(scene, false, ms, sizeProblem);
    for (let f = 0; f <= frames; f++) play(sought, f);
    const stood = sought.line;
    const callOn = stood.findIndex((s) => s.f === callAt);
    // A call that turns the mix back past itself leaves nothing to seek back over.
    if (callOn < 1) return problems;
    const from = Math.min(Math.floor((stood.length - 1) / 4), callOn - 1);
    const back = stood[from] as Stood;
    const after = framesOf(stood, from + 1);
    sought.stand();
    sought.seekBack(back);
    let off = first(
      (f) => sought.frame(f),
      after,
      (f) => wantCalled.at(f),
    );
    // A check that fails stops its run short of the frame the next seek counts from.
    if (off !== undefined)
      return [
        ...problems,
        `after a seek back to frame ${back.f}, playing on past its call at frame ${callAt} puts out ${off} played first`,
      ];
    sought.seekBack(back);
    const original = sought.tape.branches().find((b) => b.current)?.id;
    // A host call no driver sees, made at the frame sought so it stays clear of the driver's call.
    sought.r.mix.call('checkDriver', () => {});
    let expected = (f: number) => want.at(f);
    const reference = run(scene, false, ms, sizeProblem);
    for (let f = 0; f <= frames; f++) reference.frame(f);
    const referenceLine = reference.line;
    const landing = referenceLine.findIndex(({ f }) => f === back.f);
    if (landing >= 0) {
      const target = referenceLine[landing] as Stood;
      reference.stand();
      reference.seekBack(target);
      if (reference.callsAhead) {
        // Follow the same history as the called run before branching away from other scene calls.
        for (const f of framesOf(referenceLine, landing + 1)) reference.frame(f);
        reference.seekBack(target);
        reference.r.mix.call('checkDriver', () => {});
        const forked = new Map<number, unknown>();
        for (const f of after) forked.set(f, reference.frame(f));
        expected = (f) => forked.get(f);
      }
    }
    off = first((f) => sought.frame(f), after, expected);
    if (off !== undefined)
      return [
        ...problems,
        `after a seek back and a host call starting a new future, it puts out ${off} with no call at frame ${callAt}`,
      ];
    sought.seekBack(back);
    const old = sought.tape.branches().find((b) => b.id === original && !b.current);
    if (old === undefined)
      return [
        ...problems,
        `after a seek back and a host call starting a new future, its tape keeps no branch with the call at frame ${callAt} to switch back to`,
      ];
    sought.tape.switchBranch(old.id);
    off = first(
      (f) => sought.frame(f),
      after,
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
