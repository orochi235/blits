import { type ReactNode, useEffect, useReducer, useRef, useState } from 'react';
import type { HoldInfo, MixInfo, Source } from '../protocol.js';
import { Samples } from '../store.js';
import { Clock, RateSelect, useScrub } from './Clock.js';
import { Plots } from './Plots.js';
import { usePlace } from './place.js';
import { Side } from './Side.js';
import { initial, reduce } from './state.js';
import { clockText } from './time.js';

export interface PanelProps {
  source: Source;
  /** Fills its container, with no pill and no dragging: for a host such as a DevTools tab. */
  docked?: boolean;
  /** More controls for the top bar, from the host. */
  bar?: ReactNode;
}

/** The panel: a pill in a corner that opens into a window over the page, or docked, the window alone. */
export function Panel({ source, docked = false, bar }: PanelProps) {
  const [s, dispatch] = useReducer(reduce, initial);
  const samples = useRef(new Samples());
  const { place, move, drag, ref } = usePlace();
  const [query, setQuery] = useState('');
  const [hovered, setHovered] = useState<number | null>(null);
  // A row can vanish under the pointer, which then never leaves it: clear its outline here.
  useEffect(() => {
    if (hovered !== null && !s.subjects.some((x) => x.id === hovered)) {
      setHovered(null);
      source.send({ kind: 'outline', subject: null });
    }
  }, [hovered, s.subjects, source]);

  useEffect(() => {
    // Samples and the clock come every frame of the mix; both are drawn at most once a frame here.
    let queued = 0;
    let hold: HoldInfo | null = null;
    const draw = () => {
      queued = 0;
      if (hold !== null) dispatch({ kind: 'hold', hold });
      hold = null;
      dispatch({ kind: 'drawn' });
    };
    const later = () => {
      if (queued === 0) queued = requestAnimationFrame(draw);
    };
    const off = source.subscribe((e) => {
      if (e.kind === 'samples') {
        if (e.reset) samples.current.reset();
        for (const x of e.samples) samples.current.push(x);
        later();
      } else if (e.kind === 'hold') {
        hold = e.hold;
        later();
      } else dispatch(e);
    });
    return () => {
      off();
      if (queued !== 0) cancelAnimationFrame(queued);
    };
  }, [source]);

  const send = source.send.bind(source);
  const mix = s.mixes.find((m) => m.id === s.mix);
  const scrub = useScrub(s.hold, send);
  const clock = <Clock hold={s.hold} scrub={scrub} mix={mix !== undefined} send={send} />;
  const hover = (id: number | null) => {
    setHovered(id);
    send({ kind: 'outline', subject: id });
  };

  if (!docked && !place.open)
    return (
      <div
        ref={ref}
        className="bp-pill"
        style={{ left: place.x, top: place.y }}
        onPointerDown={drag}
      >
        <span className="bp-name">{mix?.name ?? 'blits'}</span>
        {clock}
        <button type="button" title="open" onClick={() => move(true)}>
          ⤢
        </button>
        <span className="bp-time">{clockText(s.hold.now)}</span>
      </div>
    );

  const shown = s.subjects.filter((x) => x.label.toLowerCase().includes(query.toLowerCase()));
  return (
    <div
      ref={docked ? undefined : ref}
      className={docked ? 'bp-window bp-docked' : 'bp-window'}
      style={docked ? undefined : { left: place.x, top: place.y }}
    >
      <div className="bp-bar" onPointerDown={docked ? undefined : drag}>
        <select
          aria-label="mix"
          value={s.mix ?? ''}
          onChange={(e) =>
            send({
              kind: 'mix',
              id: e.currentTarget.value === '' ? null : Number(e.currentTarget.value),
            })
          }
        >
          <option value="">pick a mix</option>
          {s.mixes.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        {clock}
        <RateSelect hold={s.hold} send={send} />
        {bar}
        {!docked && (
          <button type="button" title="collapse" onClick={() => move(false)}>
            ⤡
          </button>
        )}
        <span className="bp-time">{clockText(s.hold.now)}</span>
      </div>
      {mix !== undefined && <Notes mix={mix} hold={s.hold} />}
      <div className="bp-body">
        <Side s={s} shown={shown} query={query} setQuery={setQuery} hover={hover} send={send} />
        <Plots
          samples={samples.current}
          drawn={s.drawn}
          voices={s.voices}
          marks={s.marks}
          playhead={s.hold.now}
          picked={s.subject !== null}
          mix={mix !== undefined}
        />
      </div>
    </div>
  );
}

function Notes({ mix, hold }: { mix: MixInfo; hold: HoldInfo }) {
  const h = mix.history;
  const note =
    h === null
      ? 'no history: made before the panel, or the panel was told not to add it, so it only pauses and steps forward'
      : !h.tape
        ? 'no tape: it only pauses and steps forward'
        : h.added
          ? `history: ${(h.ms / 1000).toFixed(0)} s, added by the debugger`
          : `history: ${(h.ms / 1000).toFixed(0)} s, its own`;
  return (
    <p className="bp-note">
      {note}
      {hold.state === 'elsewhere' && ' · its clock is held elsewhere'}
    </p>
  );
}
