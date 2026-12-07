import { useState } from 'react';
import type { Command, HoldInfo } from '../protocol.js';

const RATES = [0, 0.1, 0.25, 0.5, 1, 2];
const STEP_MS = 1000 / 60;

export interface Scrub {
  /** The latest time the held clock has reached, which a seek forward can return to. */
  frontier: number;
  /** Where the scrub bar shows the clock. */
  at: number;
  seek(to: number): void;
}

/** The scrub bar's reach and position, kept by the panel so they outlast the pill and window. */
export function useScrub(hold: HoldInfo, frontier: number, send: (c: Command) => void): Scrub {
  // Where the scrub bar was put, shown until the page's next clock reading, which can come frames
  // later: without it the bar snaps back to the reading before the seek.
  const [sought, setSought] = useState<{ to: number; on: HoldInfo } | null>(null);
  return {
    frontier,
    at: sought !== null && sought.on === hold ? sought.to : hold.now,
    seek: (to) => {
      setSought({ to, on: hold });
      send({ kind: 'seek', to });
    },
  };
}

/** Hold, step, and the scrub bar: the clock of the picked mix. */
export function Clock({
  hold,
  scrub,
  mix,
  send,
}: {
  hold: HoldInfo;
  scrub: Scrub;
  /** Whether a mix is picked. */
  mix: boolean;
  send: (c: Command) => void;
}) {
  const held = hold.state === 'held';
  // A mix that has never synced has no time to step or scrub from.
  const timed = held && Number.isFinite(hold.now);
  return (
    <>
      <button
        type="button"
        className={held ? 'bp-on' : ''}
        disabled={!mix}
        title={
          hold.state === 'elsewhere'
            ? 'held elsewhere: try again'
            : held
              ? 'free the clock'
              : 'hold the clock'
        }
        onClick={() => send({ kind: 'hold', on: !held })}
      >
        {held ? '▶' : '⏸'}
      </button>
      <button
        type="button"
        disabled={!timed}
        title="step one frame"
        onClick={() => send({ kind: 'step', ms: STEP_MS })}
      >
        ⏭
      </button>
      <input
        type="range"
        className="bp-scrub"
        aria-label="scrub"
        disabled={!timed || !(scrub.frontier > hold.reach)}
        min={held ? hold.reach : 0}
        max={held ? scrub.frontier : 1}
        step="any"
        value={held ? scrub.at : 0}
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
