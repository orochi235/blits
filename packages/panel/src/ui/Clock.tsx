import { useRef, useState } from 'react';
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
export function useScrub(hold: HoldInfo, send: (c: Command) => void): Scrub {
  const frontier = useRef(Number.NEGATIVE_INFINITY);
  // Where the scrub bar was put, shown until the page's next clock reading, which can come frames
  // later: without it the bar snaps back to the reading before the seek.
  const [sought, setSought] = useState<{ to: number; on: HoldInfo } | null>(null);
  const held = hold.state === 'held';
  if (held && hold.now > frontier.current) frontier.current = hold.now;
  if (!held) frontier.current = Number.NEGATIVE_INFINITY;
  return {
    frontier: frontier.current,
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
        disabled={!held}
        title="step one frame"
        onClick={() => send({ kind: 'step', ms: STEP_MS })}
      >
        ⏭
      </button>
      <input
        type="range"
        className="bp-scrub"
        aria-label="scrub"
        disabled={!held || !(scrub.frontier > hold.reach)}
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

/** The held clock's rate. */
export function RateSelect({ hold, send }: { hold: HoldInfo; send: (c: Command) => void }) {
  return (
    <select
      aria-label="rate"
      disabled={hold.state !== 'held'}
      value={hold.rate}
      onChange={(e) => send({ kind: 'rate', rate: Number(e.currentTarget.value) })}
    >
      {RATES.map((r) => (
        <option key={r} value={r}>
          ×{r}
        </option>
      ))}
    </select>
  );
}
