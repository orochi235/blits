import type { HistoryOptions, TapeMaker } from '../../../types/history.js';
import type { Mix } from '../../../types/mix.js';
import type { Transport } from '../../../types/transport.js';
import { sameOutput } from '../../history/host-equal.js';
import { mix } from '../mixer.js';
import { seeksAgain } from './driver-replay.js';
import { collect, FRAME, framesOf, historySpan, run, type Stood } from './driver-run.js';
import { apart, type Baseline, describe } from './outputs.js';

/**
 * What a driver's scene is made on. Alone, `transport` is unset, and the scene's mix is made with
 * `name` and `history`. On a shared transport, which owns history, it is made with `name` and
 * `transport` and no `history`: a mix given both throws. So a driver passes
 * `opts.transport ? { name: opts.name, transport: opts.transport } : opts` on to the mix it makes.
 *
 * @category patch
 */
export interface DriverMixOptions {
  name: string;
  /** The history the scene keeps: the mix's own alone, and the transport's when `transport` is set. */
  history: HistoryOptions;
  /** Set when the scene plays on a shared transport: passed in place of `history`. */
  transport?: Transport;
}

/** @category patch */
export interface DriverRun {
  // biome-ignore lint/suspicious/noExplicitAny: any mix a driver plays on
  mix: Mix<any, any, any>;
  /** What the host calls each frame after the mix, or its transport, syncs. */
  frame(): void;
  /**
   * What the driver has put out, as plain data compared with `same`: all of it so far, or what
   * this frame put out where that is what a paused mix holds still, as values written ahead.
   * The checker reads this only after `frame()`. A host showing the output while scrubbing
   * calls `frame()` after each seek.
   */
  output(): unknown;
  /** How much the driver keeps, checked after every frame to be within `limit`, which it needs. */
  size?(): number;
  /**
   * The most `size` may reach, by whatever bounds it: the history the scene was made with, a ring's
   * length. A leak is caught once it passes this within the frames played, so where writes are rare,
   * give a tight limit and enough {@link DriverScene.frames | `frames`}.
   */
  limit?: number;
  /** Releases resources the driver owns, after the checker closes its mix. */
  close?(): void;
  /**
   * A call the host makes on the driver once, such as an impulse on a body, for a scene that
   * `restores`: checked to be made again after a seek back past it, and to be left behind when
   * another host call after the seek starts a new future, until `tape.switchBranch` picks the old.
   */
  call?(): void;
}

/** @category patch */
export interface DriverScene {
  /** Makes the driver and its scene, cued and ready for the first frame. */
  make(opts: DriverMixOptions): DriverRun;
  /** The `history.tape` the checks seek with. */
  tape: TapeMaker;
  /**
   * Whether a seek back and forward again puts out what played: true for a driver whose output
   * follows the mix's state, false for one whose output, once sent, is not taken back.
   */
  restores: boolean;
  /** Whether each output is a cumulative log or a frame’s own data. Defaults to `'frame'`. */
  output?: 'log' | 'frame';
  /** Frames each check plays, 16 ms apart so every time is exact: a whole number above 0. Default 240. */
  frames?: number;
}

// The least history a run keeps, before measuring its span.
const HISTORY = 60_000;

/**
 * What a driver does that a host cannot rely on, one sentence per problem; empty when none. It
 * plays the scene alone and on a shared transport and checks they put out the same each frame;
 * that a paused mix puts out nothing new; that a hidden tab taken out by `rebase` puts out what
 * playing straight through does; that, for a scene that `restores`, a seek back and forward again
 * puts out what played, two seeks with no frame between included, and a `call` the run gives is
 * made again past a seek back, left behind by a host call after it, and brought back by
 * `switchBranch`; that `size`, where given, stays within the run's `limit`; and that `close`
 * does not throw. Meant for a driver's own tests: `expect(checkDriver(scene)).toEqual([])`.
 *
 * @category patch
 */
export function checkDriver(scene: DriverScene): string[] {
  const made: DriverRun[] = [];
  const closePeers: (() => void)[] = [];
  const tracked: DriverScene = {
    get tape() {
      return scene.tape;
    },
    get restores() {
      return scene.restores;
    },
    get output() {
      return scene.output;
    },
    get frames() {
      return scene.frames;
    },
    make(opts) {
      if (opts.transport !== undefined) {
        const peer = mix({}, { name: 'driver peer', transport: opts.transport });
        closePeers.push(() => peer.close());
      }
      const r = scene.make(opts);
      made.push(r);
      return r;
    },
  };
  // Each driver is likely to fail its teardown alike, so one problem says it.
  const closing = new Set<string>();
  let problems: string[];
  try {
    problems = checks(tracked);
  } finally {
    // Closed, so a debugger listing the registry is told each scene mix is gone.
    for (const r of made) {
      try {
        r.mix.close();
      } catch {
        // A mix the driver closed or broke itself.
      }
      try {
        r.close?.();
      } catch (e) {
        // A failed teardown must not keep the other drivers open.
        closing.add(`threw closing: ${describe(e)}`);
      }
    }
    for (const close of closePeers) close();
  }
  return [...problems, ...closing];
}

function checks(scene: DriverScene): string[] {
  const problems: string[] = [];
  const configured = scene.frames ?? 240;
  if (!(Number.isSafeInteger(configured) && configured > 0))
    throw new RangeError(
      `blits: checkDriver plays a safe whole number of frames above 0, not ${configured}`,
    );
  const frames = Math.max(2, configured);
  const half = Math.floor(frames / 2);
  const every = Array.from({ length: frames + 2 }, (_, f) => f);

  let want: Baseline;
  let soloSize = false;
  let sharedSize = false;
  let sizeProblem: string | undefined;
  const reportSize = (mode: string) => (what: string) => {
    sizeProblem ??= `${what} (${mode})`;
  };
  /** What a seek could go back to of the frames `want` was put out in. */
  let line: readonly Stood[];
  // History keeps frames for its span of host time, which the seeks back and on stretch past the
  // span a run plays.
  let ms = Math.max(HISTORY, 4 * frames * FRAME);
  try {
    let alone = run(scene, false, ms, reportSize('alone'));
    want = collect(alone, frames);
    const span = historySpan(alone);
    if (span > ms) {
      ms = span;
      // Played again with the history every other run keeps, which a driver may read.
      alone = run(scene, false, ms, reportSize('alone'));
      want = collect(alone, frames);
    }
    line = alone.line;
    soloSize = alone.r.size !== undefined;
  } catch (e) {
    return [
      `threw playing alone: ${describe(e)}`,
      ...(sizeProblem === undefined ? [] : [sizeProblem]),
    ];
  }
  /**
   * The first frame `play` puts out other than `expected` says, as a sentence's end. With nothing
   * expected it plays to the end, as output put out anew is no reason to stop short of a throw.
   */
  const first = (
    play: (f: number) => unknown,
    played: readonly number[],
    expected?: (f: number) => unknown,
  ) => {
    for (const f of played) {
      const got = play(f);
      if (expected === undefined) continue;
      const wanted = expected(f);
      if (!sameOutput(got, wanted)) {
        const [ours, theirs] = apart(got, wanted);
        return `${ours} at frame ${f}, where ${theirs}`;
      }
    }
    return undefined;
  };

  try {
    const shared = run(scene, true, ms, reportSize('shared'));
    sharedSize = shared.r.size !== undefined;
    const off = first(
      (f) => shared.frame(f),
      every.slice(0, frames + 1),
      (f) => want.at(f),
    );
    if (off !== undefined) problems.push(`on a shared transport it puts out ${off} alone`);
  } catch (e) {
    problems.push(`threw on a shared transport: ${describe(e)}`);
  }

  try {
    const paused = run(scene, false, ms, reportSize('paused run'));
    let still: unknown;
    for (let f = 0; f <= half; f++) still = paused.frame(f);
    const time = paused.r.mix.now;
    paused.rate = 0;
    // A log of all put out so far holds still from the last frame played; what a frame puts out
    // holds still from the first frame paused.
    const from = half + 1;
    for (let f = from; f <= half + 30; f++) {
      const got = paused.frame(f);
      if (paused.r.mix.rate !== 0 || paused.r.mix.now !== time) break;
      if (f === from && scene.output !== 'log') {
        still = got;
        continue;
      }
      if (!sameOutput(got, still)) {
        const [now, before] = apart(got, still);
        problems.push(`at rate 0 it puts out ${now}, ${f - from + 1} frames after ${before}`);
        break;
      }
    }
  } catch (e) {
    problems.push(`threw paused: ${describe(e)}`);
  }

  try {
    const hidden = run(scene, false, ms, reportSize('rebased run'));
    for (let f = 0; f <= half; f++) hidden.frame(f);
    hidden.skip(5000);
    hidden.rebase();
    // The sync after a rebase moves the mix clock nothing, so it plays a frame behind from there,
    // to the last frame played straight. That sync itself is only compared for logs: what a frame puts out
    // may differ in one that moved the clock nothing.
    const from = scene.output === 'log' ? half + 1 : half + 2;
    if (from === half + 2) hidden.frame(half + 1);
    const off = first(
      (f) => hidden.frame(f),
      every.slice(from),
      (f) => want.at(f - 1),
    );
    if (off !== undefined)
      problems.push(`after a rebase over a hidden tab it puts out ${off} played straight through`);
  } catch (e) {
    problems.push(`threw across a rebase: ${describe(e)}`);
  }

  try {
    const sought = run(scene, false, ms, reportSize('seek replay'));
    for (let f = 0; f <= frames; f++) sought.frame(f);
    const stood = sought.line;
    // A scene that ran all the way back leaves none to seek back to.
    const from = Math.floor((stood.length - 1) / 4);
    const back = stood[from]?.f;
    sought.stand();
    if (stood.length > 1) sought.seekBack(stood[from] as Stood);
    // Drawn where it lands for every scene, as a host that scrubs does.
    const off = first(
      (f) => (f === back ? sought.draw() : sought.frame(f)),
      stood.length > 1 ? framesOf(stood, from) : [],
      scene.restores ? (f) => want.at(f) : undefined,
    );
    if (off !== undefined)
      problems.push(
        `after a seek back to frame ${back}, drawing and playing on puts out ${off} played first`,
      );
  } catch (e) {
    problems.push(`threw across a seek: ${describe(e)}`);
  }

  if (scene.restores)
    problems.push(
      ...seeksAgain(scene, ms, frames, want, line, first, reportSize('repeated seeks')),
    );

  const endurance = (shared: boolean) => {
    const mode = shared ? 'shared' : 'alone';
    try {
      // Fill a second of history three times in mix time, even at a rate of 0.01.
      const long = run(scene, shared, 1000, (what) =>
        reportSize(long.r.mix.rate === 0 ? `paused, playing on ${mode}` : `playing on ${mode}`)(
          what,
        ),
      );
      if (long.r.size === undefined) return;
      const least = Math.max(frames, Math.ceil(3000 / FRAME));
      const maxWarm = Math.max(least, Math.ceil(3000 / (FRAME * 0.01)));
      const more = Math.max(2 * frames, least);
      const start = long.drive();
      let now = start;
      let last = Number.POSITIVE_INFINITY;
      for (let f = 0; f <= last && sizeProblem === undefined; f++) {
        if (f > 0) now = long.drive();
        if (
          last === Number.POSITIVE_INFINITY &&
          f >= least &&
          (now - start >= 3000 || f >= maxWarm)
        )
          last = f + 2 * more;
      }
      if (sizeProblem === undefined) {
        long.rate = 0;
        for (let f = 0; f < more && sizeProblem === undefined; f++) long.drive();
      }
    } catch (e) {
      problems.push(`threw playing on ${mode}: ${describe(e)}`);
    }
  };
  if (soloSize && sizeProblem === undefined) endurance(false);
  if (sharedSize && sizeProblem === undefined) endurance(true);
  if (sizeProblem !== undefined) problems.push(sizeProblem);
  return problems;
}
