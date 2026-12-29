import type { HistoryOptions } from '../../../types/history.js';
import { transport as makeTransport, type Transport } from '../../time/transport/transport.js';
import type { Mixer } from '../mixer.js';
import type { DriverRun, DriverScene } from './drivercheck.js';
import { Baseline, snapshot } from './outputs.js';

export const FRAME = 16;

/** A frame a run stood at: the host frame it was played in, its mix time, and its number. */
export interface Stood {
  readonly f: number;
  readonly time: number;
  readonly seq: number;
}

/** The host frames of `line` from position `from` to `to`, by default its last. */
export const framesOf = (line: readonly Stood[], from: number, to = line.length - 1): number[] =>
  line.slice(from, to + 1).map(({ f }) => f);

/** A run of the scene, alone or on a transport, each frame 16 ms of host time after the last. */
export function run(
  scene: DriverScene,
  shared: boolean,
  ms: number,
  sizeProblem?: (what: string) => void,
) {
  const history: HistoryOptions = { ms, tape: scene.tape };
  const t = shared ? makeTransport({ history }) : undefined;
  const r = scene.make(
    t === undefined ? { name: 'driver', history } : { name: 'driver', history, transport: t },
  );
  let host = 1000 - FRAME;
  /** The earliest and latest mix times a frame played at. */
  let earliest = Infinity;
  let latest = -Infinity;
  /** The frames played with no drive on the mix that no seek of a drive's has discarded, by stretch. */
  const stretches: Stood[][] = [];
  let open: Stood[] | undefined;
  const engine = (t ?? (r.mix as unknown as Mixer<unknown, unknown>).transport) as
    | Transport
    | undefined;
  (t ?? r.mix).onSeek(({ back, frame }) => {
    if (!back) return;
    for (const stretch of stretches) while ((stretch.at(-1)?.seq ?? frame) > frame) stretch.pop();
  });
  /** Whether a rate below 0 has the host's syncs seek the mix, till it runs forward on its own again. */
  const driven = () => (engine?.drive ?? null) !== null;
  const sync = () => {
    host += FRAME;
    if (t === undefined) r.mix.sync(host);
    else t.sync(host);
    return t === undefined ? r.mix.now : t.now;
  };
  let frame = 0;
  let checkSize = r.size !== undefined && sizeProblem !== undefined;
  const work = () => {
    r.frame();
    if (!checkSize || sizeProblem === undefined) return;
    const limit = r.limit;
    if (limit === undefined) {
      sizeProblem('it gives a size and no limit, the most it may keep, to check it by');
      checkSize = false;
      return;
    }
    const kept = r.size?.();
    if (kept !== undefined && !(kept <= limit)) {
      sizeProblem(`it keeps ${kept} at frame ${frame}, over its limit of ${limit}`);
      checkSize = false;
    }
    frame++;
  };
  const draw = () => {
    work();
    return snapshot(r.output());
  };
  return {
    r,
    /**
     * The longest run of frames played that a seek can go back to and play on through in step: the
     * frames a rate below 0 ran back over are gone, and host time went on past where it turned.
     */
    get line(): readonly Stood[] {
      // A copy, as frames played after a seek join the last stretch.
      return [...stretches.reduce((a, b) => (b.length > a.length ? b : a), [])];
    },
    get span() {
      return latest - earliest;
    },
    /** Plays the next frame, `f` of the host's, making `call` between the sync and the driver's frame work. */
    frame(f: number, call?: () => void) {
      const before = driven();
      const time = sync();
      earliest = Math.min(earliest, time);
      latest = Math.max(latest, time);
      if (before || driven()) {
        open = undefined;
      } else {
        if (open === undefined) {
          open = [];
          stretches.push(open);
        }
        open.push({ f, time, seq: t === undefined ? r.mix.seq : t.seq });
      }
      call?.();
      return draw();
    },
    draw,
    /** Plays a frame for the size check without snapshotting its output or retaining its time. */
    drive() {
      const now = sync();
      work();
      return now;
    },
    /**
     * Has a mix still running back stand, as its rate is the host's: a seek leaves it on, and the mix
     * would play on from there backward.
     */
    stand() {
      if (!driven()) return;
      (t ?? r.mix).rate = 0;
      // A paused drive with calls ahead survives the sync and would also survive the next seek.
      if (engine?.callsAhead) r.mix.call('checkDriver', () => {});
      sync();
      work();
    },
    /** Seeks back to a frame on the line, by its number, so among frames at one mix time too. */
    seekBack(to: Stood) {
      if (t === undefined) r.mix.seek({ frame: to.seq });
      else t.seek({ frame: to.seq });
    },
    /** Seeks on to a mix time: a frame played before a seek back is gone, so it has no number. */
    seekOn(time: number) {
      if (t === undefined) r.mix.seek(time);
      else t.seek(time);
    },
    get callsAhead() {
      return engine?.callsAhead ?? false;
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
      host += ms;
    },
  };
}

type Run = ReturnType<typeof run>;

/** Enough history to reach every frame this playback visited, with room for the seek replay. */
export function historySpan(run: Run): number {
  return 2 * run.span;
}

export function collect(
  run: Run,
  frames: number,
  play: (run: Run, f: number) => unknown = (run, f) => run.frame(f),
): Baseline {
  const outputs = new Baseline();
  for (let f = 0; f <= frames; f++) outputs.push(play(run, f));
  return outputs;
}
