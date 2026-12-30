import { createHistory } from '@weasel-js/history';
import { heading, ownerReading } from '../../../src/engine/time/owner.js';
import { changeAhead, shifts } from '../../../src/engine/time/stints.js';
import type { Voice } from '../../../src/engine/voice/voice.js';
import { mixerOf } from '../../../src/gpu/engine.js';
import { type Handle, kit, type Mix, mix, type OwnerHandle, sum } from '../../../src/index.js';
import { rng } from './rng.js';

/**
 * Random chains of clocks, and what each clock read while it played. Where a time is crossed is found
 * by scanning those readings, which knows nothing of how the engine keeps the clocks a voice ran on.
 */

interface Pose {
  x: number;
}
export type Clocked = Voice<number, Pose>;

/** Mix ms between frames, and how many are played with calls and then without. */
export const TICK = 1;
const PLAYED = 500;
const AFTER = 400;

/** The voice's readings, NaN before its start: frame `i`, at mix time `i * TICK`, as it opened and once its calls had run. */
export interface Log {
  readonly opened: number[];
  readonly closed: number[];
}

export interface Crossed {
  /** The frames it was crossed between: equal where a call took it past. */
  readonly lo: number;
  readonly hi: number;
  /** Whether it went past without running through: by a call, a stepped remap, or its owner running back over a seek. */
  readonly jumped: boolean;
}

/**
 * - `rebuilt`: a seek that rebuilds state, before which no walk looks.
 * - `behind`: a clock written while its owner ran back, or behind a change it would take again. The
 *   clocks ahead are let go of, though the voice ran on them.
 * - `still`: a clock written while its owner stood still, which puts it and the one it left at one time.
 * - `sought`: an owner's seek that kept state, which moves the clocks below it on no clock of theirs.
 */
export type Lost = 'rebuilt' | 'behind' | 'still' | 'sought';

export interface Chain {
  readonly m: Mix<number, Pose>;
  readonly voice: Clocked;
  readonly log: Log;
  readonly said: string;
  /** The frame the voice itself was last sought and rebuilt; 0 where it never was. */
  readonly rebuiltAt: number;
  /** The frame the topmost clock was, the voice's own with no owner. */
  readonly topRebuiltAt: number;
  /** The seeks made, in order: the frame, and whether it rebuilt the voice's records. */
  readonly seeks: readonly { readonly at: number; readonly rebuilt: boolean }[];
  /** What its calls did that a walk over the clocks kept today is known to lose sight of. */
  readonly lost: ReadonlySet<Lost>;
  /** Asks when the voice next reads each of `es`, then plays on with no calls, logging. */
  on(es: readonly number[]): void;
  /** What `on` was told of `e`, at `t`; undefined where the controls then don't say. */
  next(e: number): { readonly got: number | undefined; readonly t: number };
}

const CURVES = {
  // Stands still through its middle.
  plateau: (u: number) => (u < 0.3 ? u : u < 0.6 ? 0.3 : 0.3 + ((u - 0.6) * 0.7) / 0.4),
  steps: (u: number) => Math.floor(u * 4) / 4,
  bowed: (u: number) => u * u,
};
type Shape = keyof typeof CURVES;

const RATES = [-2, -1, -0.5, 0, 0.5, 1, 1, 2] as const;

/** `each` sees the chain after every frame played with calls. */
export function chain(seed: number, each?: (c: Chain) => void): Chain {
  const r = rng(seed * 7919 + 17);
  const said: string[] = [];
  const m = mix<number, Pose>(kit<Pose>({ x: sum() }), {
    history: { ms: 1e5, tape: createHistory },
  });
  m.sync(0);
  const clocks: (OwnerHandle<number> | Handle<number>)[] = [];
  let owner: OwnerHandle<number> | undefined;
  for (let i = r.i(4); i > 0; i--) {
    const shape = r.p(0.3) ? r.pick(Object.keys(CURVES) as Shape[]) : undefined;
    const spec = { rate: r.pick(RATES), seek: r.pick([0, 0, 100, 400]) };
    said.push(`owner ${JSON.stringify({ ...spec, shape })}`);
    owner = m.owns({
      ...spec,
      ...(owner && { owner }),
      ...(shape && { remap: { window: [0, 300], length: 300, curve: CURVES[shape] } }),
    });
    clocks.push(owner);
  }
  const spec = { rate: r.pick(RATES), seek: r.pick([0, 100, 400]), start: 0 };
  said.push(`voice ${JSON.stringify(spec)}`);
  const h = m.cue({
    ...spec,
    ...(owner && { owner }),
    loop: false,
    freeze: 'both',
    // Stateful, so every clock it leaves is kept.
    patch: {
      form: 'fn',
      // Finite, as a voice cued backward with no end has no start to date anything from.
      duration: 1e6,
      writes: ['x'],
      at: () => ({ x: 0 }),
      state: () => ({}),
      step: () => {},
    },
  });
  clocks.push(h);
  const played = mixerOf(m).cued.find((v) => v.holding === null) as unknown as Clocked;

  const log: Log = { opened: [], closed: [] };
  // Until it begins it plays nothing, though its clock can be read there.
  const read = () => {
    const at = played.owner === null ? m.now : ownerReading(played.owner, m.now);
    return at === -Infinity || !Number.isFinite(played.begunSeq)
      ? Number.NaN
      : played.elapsedAt(m.now);
  };
  const lost = new Set<Lost>();
  const seeks: { at: number; rebuilt: boolean }[] = [];
  let rebuiltAt = 0;
  let topRebuiltAt = 0;
  const cued = () => [...mixerOf(m).cued] as unknown as Clocked[];
  const calls = new Map<number, () => void>();
  for (let n = r.i(7); n > 0; n--) {
    const at = 1 + r.i(PLAYED - 1);
    const which = r.i(clocks.length);
    const clock = clocks[which] as Handle<number>;
    const what = r.pick(['rate', 'rate', 'ramp', 'seek', 'keep'] as const);
    const rate = r.pick(RATES);
    const over = r.pick([30, 100]);
    const to = r.pick([0, 80, 250, 400]);
    if (calls.has(at)) continue;
    calls.set(at, () => {
      if (clock.state === 'done') return;
      const v = cued().find((c) => c.id === clock.id);
      if (v === undefined) return;
      if (what === 'seek' || what === 'keep') seeks.push({ at, rebuilt: what === 'seek' });
      if (what === 'seek') lost.add('rebuilt');
      if (what === 'seek' && v.holding === null) rebuiltAt = at;
      if (what === 'seek' && v.owner === null) topRebuiltAt = at;
      if (what === 'keep' && v.holding !== null) lost.add('sought');
      const way = v.owner === null ? 1 : heading(v.owner, m.now, true);
      if (way < 0 || changeAhead(v) >= 0) lost.add('behind');
      if (way === 0) lost.add('still');
      if (what === 'rate') clock.rate = rate;
      else if (what === 'ramp') clock.ramp(rate, over);
      else clock.seek(to, what === 'keep' ? { state: 'keep' } : {});
    });
    const value = what === 'rate' ? rate : what === 'ramp' ? `${rate} over ${over}` : to;
    said.push(`at ${at}: clock ${which} ${what} ${value}`);
  }
  const told = new Map<number, number>();
  const frame = (i: number) => {
    m.sync(i * TICK);
    log.opened.push(read());
    calls.get(i)?.();
    log.closed.push(read());
  };
  const c: Chain = {
    m,
    voice: played,
    log,
    said: said.join('\n'),
    rebuiltAt,
    topRebuiltAt,
    lost,
    seeks,
    next: (e) => ({ got: told.get(e), t: (PLAYED - 1) * TICK }),
    on(es) {
      let plain = true;
      for (let v: Clocked | null = played; v !== null; v = v.owner)
        if (shifts(v) || v.turns) plain = false;
      if (plain) for (const e of es) told.set(e, played.reaches(e));
      for (let i = PLAYED; i < PLAYED + AFTER; i++) frame(i);
    },
  };
  for (let i = 0; i < PLAYED; i++) {
    frame(i);
    each?.(c);
  }
  return Object.assign(c, { rebuiltAt, topRebuiltAt });
}

/** Whether frame `i` opened further on than the clock runs in a frame, by the frames either side. */
export function leapt(log: Log, i: number): boolean {
  const ran = (k: number): number => {
    const d = Math.abs((log.opened[k] as number) - (log.closed[k - 1] as number));
    return Number.isFinite(d) ? d : 0;
  };
  return ran(i) > 4 * Math.max(ran(i - 1), ran(i + 1)) + 1e-9;
}

/** Each time the log passes `e` going `way`, in order. */
export function crossings(log: Log, e: number, way: 1 | -1): Crossed[] {
  const out: Crossed[] = [];
  const passed = (a: number, b: number) => (way > 0 ? a < e && b >= e : a > e && b <= e);
  for (let i = 0; i < log.opened.length; i++) {
    const opened = log.opened[i] as number;
    if (i > 0 && passed(log.closed[i - 1] as number, opened))
      out.push({ lo: i - 1, hi: i, jumped: leapt(log, i) });
    if (passed(opened, log.closed[i] as number)) out.push({ lo: i, hi: i, jumped: true });
  }
  return out;
}

/**
 * Whether the clock was at `e` around mix time `at`, as near as frames can tell: it turns between two
 * of them where the log shows no crossing. True before the voice's start, which no walk looks at.
 */
export function readsAt(log: Log, e: number, at: number): boolean {
  const i = Math.floor(at / TICK);
  let lo = Infinity;
  let hi = -Infinity;
  let travel = 0;
  for (let k = Math.max(0, i - 1); k <= Math.min(log.opened.length - 1, i + 2); k++) {
    const a = log.opened[k] as number;
    const b = log.closed[k] as number;
    if (Number.isNaN(a) || Number.isNaN(b)) return true;
    const was = log.closed[k - 1];
    if (was !== undefined) travel = Math.max(travel, Math.abs(a - was));
    lo = Math.min(lo, a, b);
    hi = Math.max(hi, a, b);
  }
  return e >= lo - travel && e <= hi + travel;
}
