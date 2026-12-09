import type { HistoryOptions } from '../../../types/history.js';
import { transport as makeTransport } from '../../time/transport/transport.js';
import type { DriverRun, DriverScene } from './drivercheck.js';
import { Baseline, snapshot } from './outputs.js';

export const FRAME = 16;
const at = (f: number) => 1000 + f * FRAME;

/** A run of the scene, alone or on a transport, frame `f` at host time `at(f) + shift`. */
export function run(scene: DriverScene, shared: boolean, ms: number) {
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

type Run = ReturnType<typeof run>;

/** Enough history to reach every frame this playback visited, with room for the seek replay. */
export function historySpan(run: Run): number {
  let earliest = Infinity;
  let latest = -Infinity;
  for (const time of run.times) {
    earliest = Math.min(earliest, time);
    latest = Math.max(latest, time);
  }
  return 2 * (latest - earliest);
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
