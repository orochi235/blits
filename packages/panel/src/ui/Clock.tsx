import { useCallback, useRef, useState } from 'react';
import type { Command, HoldInfo, Source } from '../protocol.js';
import { stepOf } from '../step.js';
import { gridOption } from './time.js';

const RATES = [0, 0.1, 0.25, 0.5, 1, 2];
/** The grids the menu offers, ms: none, then 30, 24, 12, 8 and 6 a second. */
const GRIDS = [0, 1000 / 30, 1000 / 24, 1000 / 12, 1000 / 8, 1000 / 6];

export interface Scrub {
  /** The latest time the held clock has reached, which a seek forward can return to. */
  frontier: number;
  /** Where the scrub bar shows the clock. */
  at: number;
  seek(to: number): void;
  observe(reading: HoldInfo): boolean;
}

/**
 * The scrub bar's reach and position, kept by the panel so they outlast the pill and window.
 * `viewer` is the panel's own id.
 */
export function useScrub(hold: HoldInfo, frontier: number, source: Source, viewer: string): Scrub {
  // Where the scrub bar was put, shown until the page answers that seek, which can take frames, or
  // the connection it was sent on is renewed:
  // without it the bar snaps back to a reading sent before the seek arrived.
  type Pending = { to: number; seq: number; on: HoldInfo; source: Source };
  const [sought, setSought] = useState<Pending | null>(null);
  const pending = useRef<Pending | null>(null);
  const seq = useRef(0);
  const observe = useCallback(
    (reading: HoldInfo) => {
      const seek = pending.current;
      if (seek === null) return false;
      const ack = reading.seekAck;
      const answered =
        ack === undefined
          ? reading.seek === undefined
            ? seek.on !== reading
            : reading.seek >= seek.seq
          : ack !== null && ack.viewer === viewer && ack.seq >= seek.seq;
      if (seek.source === source && reading.state === 'held' && !answered) return false;
      pending.current = null;
      setSought(null);
      return true;
    },
    [source, viewer],
  );
  return {
    frontier,
    at: sought?.source === source && hold.state === 'held' ? sought.to : hold.now,
    observe,
    seek: (to) => {
      const next = Math.max(seq.current, hold.seek ?? 0) + 1;
      seq.current = next;
      const request = { to, seq: next, on: hold, source };
      const was = pending.current;
      pending.current = request;
      setSought(request);
      try {
        source.send({ kind: 'seek', to, seq: next, viewer });
      } catch (error) {
        // Never sent, so nothing will answer it. A source in the page can have answered before it threw.
        if (pending.current === request) {
          pending.current = was;
          setSought(was);
        }
        throw error;
      }
    },
  };
}

/** A mix that has never synced has no time to step or scrub from. */
const timed = (hold: HoldInfo) => hold.state === 'held' && Number.isFinite(hold.now);

/** Whether the step button is on. An agent older than `canStep` leaves it out, and then a time is enough. */
export const steppable = (hold: HoldInfo) => timed(hold) && hold.canStep !== false;

/** Hold, step, and the scrub bar: the clock of the picked mix. */
export function Clock({
  hold,
  asked,
  scrub,
  mix,
  send,
}: {
  hold: HoldInfo;
  scrub: Scrub;
  asked: boolean | null;
  /** Whether a mix is picked. */
  mix: boolean;
  send: (c: Command) => void;
}) {
  const held = asked ?? hold.state === 'held';
  const scrubs = timed(hold);
  const holds =
    hold.canHold === false
      ? 'this mix was dropped from its transport'
      : hold.state === 'elsewhere' && !held
        ? 'held elsewhere: try again'
        : held
          ? 'free the clock'
          : 'hold the clock';
  const steps = (hold.grid ?? 0) > 0 ? 'step one grid interval' : 'step one frame';
  return (
    <>
      <button
        type="button"
        className={held ? 'bp-on' : ''}
        disabled={!mix || hold.canHold === false}
        title={holds}
        aria-label={holds}
        onClick={() => send({ kind: 'hold', on: !held })}
      >
        {held ? '▶' : '⏸'}
      </button>
      <button
        type="button"
        disabled={!steppable(hold)}
        title={steps}
        aria-label={steps}
        onClick={() => send({ kind: 'step', ms: stepOf(hold) })}
      >
        ⏭
      </button>
      <input
        type="range"
        className="bp-scrub"
        aria-label="scrub"
        disabled={!scrubs || !(scrub.frontier > hold.reach)}
        min={scrubs ? hold.reach : 0}
        max={scrubs ? scrub.frontier : 1}
        step="any"
        value={scrubs ? scrub.at : 0}
        onChange={(e) => {
          // Every `change` follows an `input` with the same value; by then React may have put the
          // reading before the seek back in the bar, and seeking to that would undo the seek.
          if (e.nativeEvent.type === 'change') return;
          scrub.seek(Number(e.currentTarget.value));
        }}
      />
    </>
  );
}

/** The rates the menu offers: the presets, and the clock's own where it is none of them. */
export function ratesWith(rate: number): number[] {
  return RATES.includes(rate) || !Number.isFinite(rate)
    ? RATES
    : [...RATES, rate].sort((a, b) => a - b);
}

/** The held clock's rate. */
export function RateSelect({ hold, send }: { hold: HoldInfo; send: (c: Command) => void }) {
  return (
    <select
      aria-label="rate"
      disabled={hold.state !== 'held'}
      value={hold.rate}
      onChange={(e) => send({ kind: 'rate', rate: Number(e.currentTarget.value) })}
    >
      {ratesWith(hold.rate).map((r) => (
        <option key={r} value={r}>
          ×{r}
        </option>
      ))}
    </select>
  );
}

/** The grids the menu offers: the presets, and the mix's own where it is none of them. */
export function gridsWith(grid: number): number[] {
  return GRIDS.includes(grid) || !Number.isFinite(grid)
    ? GRIDS
    : [...GRIDS, grid].sort((a, b) => a - b);
}

/** The picked mix's grid, beside the rate. */
export function GridSelect({
  hold,
  mix,
  send,
}: {
  hold: HoldInfo;
  /** Whether a mix is picked. */
  mix: boolean;
  send: (c: Command) => void;
}) {
  const grid = hold.grid ?? 0;
  const fixed = hold.grid === undefined || !(hold.canSetGrid ?? hold.state === 'free');
  const reasons = {
    dropped: 'this mix was dropped from its transport',
    elsewhere: 'the clock is held elsewhere',
    transport: 'the grid is one its transport sets, for every mix there',
    'no grid': 'this mix has no grid of its own to set',
  };
  const why =
    hold.gridFixed === undefined
      ? 'this agent cannot tell whether the grid can be edited'
      : reasons[hold.gridFixed];
  return (
    <select
      aria-label="grid"
      disabled={!mix || fixed}
      title={mix && fixed ? why : undefined}
      value={grid}
      onChange={(e) => send({ kind: 'grid', grid: Number(e.currentTarget.value) })}
    >
      {gridsWith(grid).map((g) => (
        <option key={g} value={g}>
          {gridOption(g)}
        </option>
      ))}
    </select>
  );
}
