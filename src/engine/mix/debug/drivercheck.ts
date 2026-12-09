import type { HistoryOptions, TapeMaker } from '../../../types/history.js';
import type { Mix } from '../../../types/mix.js';
import type { Transport } from '../../../types/transport.js';
import { same } from '../../history/history.js';
import { transport as makeTransport } from '../../time/transport/transport.js';
import { mix } from '../mixer.js';
import { Baseline, describe, show, snapshot } from './outputs.js';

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
  /** How much the driver keeps, checked not to grow as the mix plays on. */
  size?(): number;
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

const FRAME = 16;
const at = (f: number) => 1000 + f * FRAME;

/** The least history a run keeps: more where the scene's run spans more mix time than half this. */
const HISTORY = 60_000;

/** A run of the scene, alone or on a transport, frame `f` at host time `at(f) + shift`. */
function run(scene: DriverScene, shared: boolean, ms: number) {
  const history: HistoryOptions = { ms, tape: scene.tape };
  const t = shared ? makeTransport({ history }) : undefined;
  const r = scene.make(
    t === undefined ? { name: 'driver', history } : { name: 'driver', history, transport: t },
  );
  let shift = 0;
  /** The mix time each frame played at, where a seek on to it lands, whatever the mix's rate. */
  const times: number[] = [];
  /** The number of each frame, where a seek back to it lands, among frames at one mix time too. */
  const seqs: number[] = [];
  const sync = (f: number) => {
    const now = at(f) + shift;
    if (t === undefined) r.mix.sync(now);
    else t.sync(now);
    return t === undefined ? r.mix.now : t.now;
  };
  const draw = () => {
    r.frame();
    return snapshot(r.output());
  };
  return {
    r,
    times,
    /** Plays frame `f`, making `call` between the sync and the driver's frame work. */
    frame(f: number, call?: () => void) {
      times[f] = sync(f);
      seqs[f] = t === undefined ? r.mix.seq : t.seq;
      call?.();
      return draw();
    },
    draw,
    /** Plays a frame for the size check without snapshotting its output or retaining its time. */
    drive(f: number) {
      const now = sync(f);
      r.frame();
      return now;
    },
    seek(from: number, to: number) {
      // On, a frame played before a seek back is gone, so it is sought by its time.
      const where = to < from ? { frame: seqs[to] as number } : (times[to] as number);
      if (t === undefined) r.mix.seek(where);
      else t.seek(where);
      let reached = to;
      if (typeof where === 'number')
        while (reached + 1 < times.length && times[reached + 1] === where) reached++;
      shift += at(from) - at(reached);
      return reached;
    },
    get tape() {
      return r.mix.tape as NonNullable<DriverRun['mix']['tape']>;
    },
    set rate(v: number) {
      if (t === undefined) r.mix.rate = v;
      else t.rate = v;
    },
    rebase() {
      if (t === undefined) r.mix.rebase();
      else t.rebase();
    },
    skip(ms: number) {
      shift += ms;
    },
  };
}

/**
 * What a driver does that a host cannot rely on, one sentence per problem; empty when none. It
 * plays the scene alone and on a shared transport and checks they put out the same each frame;
 * that a paused mix puts out nothing new; that a hidden tab taken out by `rebase` puts out what
 * playing straight through does; that, for a scene that `restores`, a seek back and forward again
 * puts out what played, two seeks with no frame between included, and a `call` the run gives is
 * made again past a seek back, left behind by a host call after it, and brought back by
 * `switchBranch`; and that `size`, where given, does not grow as the mix plays on. Meant for
 * a driver's own tests: `expect(checkDriver(scene)).toEqual([])`.
 *
 * @category patch
 */
export function checkDriver(scene: DriverScene): string[] {
  const made: DriverRun[] = [];
  let closePeer: (() => void) | undefined;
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
        closePeer = () => peer.close();
      }
      const r = scene.make(opts);
      made.push(r);
      return r;
    },
  };
  try {
    return checks(tracked);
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
      } catch {
        // A failed teardown must not keep the other drivers open.
      }
    }
    closePeer?.();
  }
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

  let want: Baseline;
  let checksSize: boolean;
  // History keeps frames for its span of host time, which the seeks back and on stretch past the
  // span a run plays.
  let ms = Math.max(HISTORY, 4 * frames * FRAME);
  try {
    let alone = run(scene, false, ms);
    want = new Baseline();
    for (let f = 0; f <= frames; f++) want.push(alone.frame(f));
    // Twice the mix time the run spans, so every seek back lands within history at any rate.
    const span = (alone.times[frames] as number) - (alone.times[0] as number);
    if (span * 2 > ms) {
      ms = span * 2;
      // Played again with the history every other run keeps, which a driver may read.
      alone = run(scene, false, ms);
      want = new Baseline();
      for (let f = 0; f <= frames; f++) want.push(alone.frame(f));
    }
    checksSize = alone.r.size !== undefined;
  } catch (e) {
    return [`threw playing alone: ${describe(e)}`];
  }
  /** The first frame `play` puts out other than `expected` says, as a sentence's end. */
  const first = (
    play: (f: number) => unknown,
    from: number,
    expected: (f: number) => unknown,
    to = frames,
  ) => {
    for (let f = from; f <= to; f++) {
      const got = play(f);
      if (!same(got, expected(f))) return `${show(got)} at frame ${f}, where ${show(expected(f))}`;
    }
    return undefined;
  };

  try {
    const shared = run(scene, true, ms);
    const off = first(
      (f) => shared.frame(f),
      0,
      (f) => want.at(f),
    );
    if (off !== undefined) problems.push(`on a shared transport it puts out ${off} alone`);
  } catch (e) {
    problems.push(`threw on a shared transport: ${describe(e)}`);
  }

  try {
    const paused = run(scene, false, ms);
    let still: unknown;
    for (let f = 0; f <= half; f++) still = paused.frame(f);
    paused.rate = 0;
    // A log of all put out so far holds still from the last frame played; what a frame puts out
    // holds still from the first frame paused.
    const from = half + 1;
    for (let f = from; f <= half + 30; f++) {
      const got = paused.frame(f);
      if (f === from && scene.output !== 'log') {
        still = got;
        continue;
      }
      if (!same(got, still)) {
        problems.push(
          `at rate 0 it puts out ${show(got)}, ${f - from + 1} frames after ${show(still)}`,
        );
        break;
      }
    }
  } catch (e) {
    problems.push(`threw paused: ${describe(e)}`);
  }

  try {
    const hidden = run(scene, false, ms);
    for (let f = 0; f <= half; f++) hidden.frame(f);
    hidden.skip(5000);
    hidden.rebase();
    // The sync after a rebase moves the mix clock nothing, so it plays a frame behind from there,
    // to the last frame played straight. That sync itself is not compared: what a frame puts out
    // may differ in one that moved the clock nothing.
    hidden.frame(half + 1);
    const off = first(
      (f) => hidden.frame(f),
      half + 2,
      (f) => want.at(f - 1),
      frames + 1,
    );
    if (off !== undefined)
      problems.push(`after a rebase over a hidden tab it puts out ${off} played straight through`);
  } catch (e) {
    problems.push(`threw across a rebase: ${describe(e)}`);
  }

  try {
    const sought = run(scene, false, ms);
    for (let f = 0; f <= frames; f++) sought.frame(f);
    const back = Math.floor(frames / 4);
    sought.seek(frames, back);
    if (scene.restores) {
      const off = first(
        (f) => (f === back ? sought.draw() : sought.frame(f)),
        back,
        (f) => want.at(f),
      );
      if (off !== undefined)
        problems.push(
          `after a seek back to frame ${back}, drawing and playing on puts out ${off} played first`,
        );
      // Played to the end, as output it may put out anew is no reason to stop short of a throw.
    } else for (let f = back + 1; f <= frames; f++) sought.frame(f);
  } catch (e) {
    problems.push(`threw across a seek: ${describe(e)}`);
  }

  if (scene.restores) problems.push(...seeksAgain(scene, ms, frames, want, first));

  if (!checksSize) return problems;
  try {
    // A second of history, so what is kept for history's reach stops growing within the run; the
    // first count is taken past three of them in mix time, however few frames the scene asks for
    // and down to a rate of 0.01.
    const long = run(scene, false, 1000);
    if (long.r.size !== undefined) {
      const least = Math.max(frames, Math.ceil(3000 / FRAME));
      const maxWarm = Math.max(least, Math.ceil(3000 / (FRAME * 0.01)));
      let warm = 0;
      const start = long.drive(0);
      let now = start;
      while (warm < least || (now - start < 3000 && warm < maxWarm)) now = long.drive(++warm);
      const before = long.r.size();
      const more = Math.max(2 * frames, least);
      for (let f = warm + 1; f <= warm + more; f++) long.drive(f);
      const middle = long.r.size();
      for (let f = warm + more + 1; f <= warm + 2 * more; f++) long.drive(f);
      const later = long.r.size();
      if (before < middle && middle < later)
        problems.push(
          `what it keeps grew from ${before} to ${middle} to ${later} over two windows of ${more} frames`,
        );
    }
  } catch (e) {
    problems.push(`threw playing on: ${describe(e)}`);
  }
  return problems;
}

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
function seeksAgain(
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
    const called = run(scene, false, ms);
    if (called.r.call === undefined) return problems;
    const wantCalled = new Baseline();
    // A replay makes the call in the sync of its frame, before the driver's frame work, so the
    // first run makes it there too.
    const play = (r: ReturnType<typeof run>, f: number) =>
      r.frame(f, f === callAt ? () => r.r.call?.() : undefined);
    for (let f = 0; f <= frames; f++) wantCalled.push(play(called, f));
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
