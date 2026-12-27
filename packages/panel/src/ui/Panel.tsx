import { type ReactNode, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import type { Command, HoldInfo, MixInfo, Source } from '../protocol.js';
import { Samples } from '../store.js';
import { Clock, GridSelect, RateSelect, useScrub } from './Clock.js';
import { Plots } from './Plots.js';
import { usePlace } from './place.js';
import { Side, useOutline } from './Side.js';
import { initial, reduce } from './state.js';
import { clockText, gridText } from './time.js';

/**
 * Unicode's full default case folding, of NFC text. Only a character Unicode says folding changes
 * is touched, so ı stays apart from i. JavaScript has the property but no fold: it is the lowercase
 * of the uppercase, or the uppercase itself where that is what the script folds to (Cherokee).
 */
const caseFold = (text: string) =>
  text
    .normalize('NFC')
    .replace(/\p{Changes_When_Casefolded}/gu, (c) => {
      const upper = c.toLowerCase().toUpperCase();
      return /\p{Changes_When_Casefolded}/u.test(upper) ? upper.toLowerCase() : upper;
    })
    .normalize('NFC');

/** What the subject filter compares: labels case folded, with İ, which folds to a dotted i, as i. */
const folded = (label: string) => caseFold(label).replaceAll('i\u0307', 'i');

/** By source: the viewer whose arm stands, null once it is disarmed, and the last arm's `seq`. */
const arms = new WeakMap<Source, { owner: string | null; seq: number }>();

/**
 * Turns picking off where `viewer` is the panel that armed it. One on another connection may have
 * armed it since, which is only known for sure on the page, so the command names whose arm it ends.
 */
function disarm(source: Source, viewer: string): void {
  const last = arms.get(source);
  if (last?.owner !== viewer) return;
  last.owner = null;
  source.send({ kind: 'arm', on: false, viewer });
}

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
  const { place, style, move, drag, ref } = usePlace();
  const [query, setQuery] = useState('');
  const [viewer] = useState(() => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36));
  const toggle = useRef<HTMLButtonElement>(null);
  const focusToggle = useRef(false);
  useLayoutEffect(() => {
    if (!focusToggle.current) return;
    focusToggle.current = false;
    toggle.current?.focus();
  });
  const toggleOpen = (open: boolean, keyboard: boolean) => {
    focusToggle.current = keyboard;
    move(open);
  };
  /** Whether the sidebar shows, and with it the pick button. */
  const open = docked || place.open;
  useLayoutEffect(() => {
    if (!open) disarm(source, viewer);
  }, [open, source, viewer]);
  const find = folded(query);
  const shown = s.subjects.filter((x) => folded(x.label).includes(find));
  const hover = useOutline(source, open ? shown : []);
  const scrub = useScrub(s.hold, s.frontier, source, viewer);
  const { observe } = scrub;

  useEffect(() => {
    // Samples and the clock come every frame of the mix; both are drawn at most once a frame here.
    let queued = 0;
    let hold: HoldInfo | null = null;
    // Taken from every reading, not just those drawn: one frame can carry several. The agent's own
    // furthest time stands alone, since a replaced page starts from less; only an agent too old to
    // send one has its readings' furthest kept here.
    let frontier = Number.NEGATIVE_INFINITY;
    const draw = () => {
      queued = 0;
      if (hold !== null) dispatch({ kind: 'hold', hold, frontier });
      hold = null;
      dispatch({ kind: 'drawn' });
    };
    const later = () => {
      if (queued === 0) queued = requestAnimationFrame(draw);
    };
    // A new source starts from nothing: what the last one sent, its samples above all, is not its.
    samples.current.reset();
    dispatch({ kind: 'forget' });
    observe(initial.hold);
    let mix: number | null = null;
    let subject: number | null = null;
    const off = source.subscribe((e) => {
      if (e.kind === 'picked') {
        // The samples of another pick are not this one's, whether or not a reset follows.
        if (e.mix !== mix || e.subject !== subject) samples.current.reset();
        if (e.mix !== mix) {
          hold = null;
          frontier = initial.frontier;
          observe(initial.hold);
        }
        mix = e.mix;
        subject = e.subject;
        dispatch(e);
        dispatch({ kind: 'drawn' });
      } else if (e.kind === 'samples') {
        if (e.reset) samples.current.reset();
        for (const x of e.samples) samples.current.push(x);
        later();
      } else if (e.kind === 'hold') {
        hold = e.hold;
        if (hold.state !== 'held') frontier = Number.NEGATIVE_INFINITY;
        else {
          if (hold.frontier !== undefined) frontier = hold.frontier;
          if (hold.now > frontier) frontier = hold.now;
        }
        // Acknowledgments and releases cannot wait behind the ordinary sample batch.
        if (observe(hold)) dispatch({ kind: 'hold', hold, frontier });
        later();
      } else if (e.kind === 'renewed') {
        // A seek still unanswered may have been lost with the connection.
        observe(initial.hold);
      } else {
        if (e.kind === 'arming' && !e.on) {
          // One from an earlier arm, or another viewer's, says nothing of the arm still on its way.
          const last = arms.get(source);
          if (
            last !== undefined &&
            (e.viewer === undefined || e.viewer === last.owner) &&
            (e.seq === undefined || e.seq >= last.seq)
          )
            last.owner = null;
        }
        dispatch(e);
      }
    });
    return () => {
      off();
      if (queued !== 0) cancelAnimationFrame(queued);
      // Last: another subscriber can throw from it.
      disarm(source, viewer);
    };
  }, [source, observe, viewer]);

  const send = (command: Command) => {
    if (command.kind !== 'arm') return source.send(command);
    const last = arms.get(source);
    if (command.on) {
      const seq = (last?.seq ?? 0) + 1;
      arms.set(source, { owner: viewer, seq });
      source.send({ ...command, seq, viewer });
    } else {
      if (last !== undefined) last.owner = null;
      source.send(command);
    }
  };
  const mix = s.mixes.find((m) => m.id === s.mix);
  const clock = <Clock hold={s.hold} scrub={scrub} mix={mix !== undefined} send={send} />;

  if (!open)
    return (
      <div ref={ref} className="bp-pill" style={style} onPointerDown={drag}>
        <span className="bp-name" title={mix?.name}>
          {mix?.name ?? 'blits'}
        </span>
        {clock}
        <button
          ref={toggle}
          type="button"
          title="open"
          aria-label="open"
          onClick={(e) => toggleOpen(true, e.detail === 0)}
        >
          ⤢
        </button>
        <span className="bp-time">{clockText(s.hold.shown ?? s.hold.now)}</span>
      </div>
    );

  return (
    <div
      ref={docked ? undefined : ref}
      className={docked ? 'bp-window bp-docked' : 'bp-window'}
      style={docked ? undefined : style}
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
              {m.grid ? `${m.name} · ${gridText(m.grid)}` : m.name}
            </option>
          ))}
        </select>
        {clock}
        <RateSelect hold={s.hold} send={send} />
        <GridSelect hold={s.hold} mix={mix !== undefined} send={send} />
        {bar}
        {!docked && (
          <button
            ref={toggle}
            type="button"
            title="collapse"
            aria-label="collapse"
            onClick={(e) => toggleOpen(false, e.detail === 0)}
          >
            ⤡
          </button>
        )}
        <span className="bp-time">{clockText(s.hold.shown ?? s.hold.now)}</span>
      </div>
      {mix !== undefined && <Notes mix={mix} hold={s.hold} />}
      <div className="bp-body">
        <Side s={s} shown={shown} query={query} setQuery={setQuery} hover={hover} send={send} />
        <Plots
          samples={samples.current}
          drawn={s.drawn}
          voices={s.voices}
          marks={s.marks}
          playhead={s.hold.shown ?? s.hold.now}
          picked={s.subject !== null}
          mix={mix !== undefined}
        />
      </div>
    </div>
  );
}

function Notes({ mix, hold }: { mix: MixInfo; hold: HoldInfo }) {
  const h = mix.history;
  const duration =
    h === null ? '' : h.ms < 1000 ? `${h.ms} ms` : `${Number((h.ms / 1000).toFixed(2))} s`;
  // A free clock's reading says nothing of stepping. A held one's leaves it out only where the agent is
  // older than the field, and there the step button is on.
  const steps = hold.canStep ?? hold.state === 'held';
  const held = steps
    ? 'playback and stepping available while held'
    : 'playback available while held';
  const note =
    h === null
      ? `no history · ${held}`
      : !h.tape
        ? `no tape · ${held}`
        : h.added
          ? `history: ${duration}, added by the debugger`
          : `history: ${duration}, its own`;
  return (
    <p className="bp-note">
      {note}
      {hold.state === 'elsewhere' && ' · its clock is held elsewhere'}
    </p>
  );
}
