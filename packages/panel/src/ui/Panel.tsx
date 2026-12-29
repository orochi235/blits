import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import type { Command, Event, HoldInfo, MixInfo, Source } from '../protocol.js';
import { Samples } from '../store.js';
import { ask, disarm, follow, heard, leave, unarmed } from './arm.js';
import { Clock, GridSelect, RateSelect, steppable, useScrub } from './Clock.js';
import { Plots } from './Plots.js';
import { PanelAttachment, usePlace } from './place.js';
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

/**
 * `text` with each dotted i as i, whatever other marks it has. A dot typed over another mark, as in
 * i, acute, dot, is not the i's own.
 */
const undotted = (text: string) =>
  text
    .normalize('NFD')
    .replace(/i(\p{M}*?)\u0307/gu, (run, marks: string) =>
      `i\u0307${marks}`.normalize('NFD') === run ? `i${marks}` : run,
    )
    .normalize('NFC');

/** What the subject filter compares: labels case folded, with İ, which folds to a dotted i, as i. */
const noSubjects = [] as const;

const folded = (label: string) => {
  const text = caseFold(label);
  return text.includes('\u0307') ? undotted(text) : text;
};

export interface PanelProps {
  source: Source;
  /** Fills its container, with no pill and no dragging: for a host such as a DevTools tab. */
  docked?: boolean;
  /** More controls for the top bar, from the host. */
  bar?: ReactNode;
}

export const ModalBlocked = createContext(0);

/** The panel: a pill in a corner that opens into a window over the page, or docked, the window alone. */
export function Panel({ source, docked = false, bar }: PanelProps) {
  const modal = useContext(ModalBlocked);
  const [state, dispatch] = useReducer(reduce, initial);
  const s = state.connection?.source === source ? state : initial;
  const samples = useRef(new Samples());
  const { place, style, move, drag, ref } = usePlace(modal);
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
  const open = modal === 0 && (docked || place.open);
  /** Again where the page is heard to have taken an arm after all: the off for it was lost. */
  const armed = s.arm.owners.has(viewer);
  useLayoutEffect(() => {
    if (!open && armed) disarm(source, viewer);
  }, [open, armed, source, viewer]);
  const find = folded(query);
  // Keep row nodes available for a synchronous replacement snapshot. Until it arrives, its
  // predecessor's rows are hidden and cannot send commands.
  const subjects = s.connection === null ? state.subjects : s.subjects;
  const shown = useMemo(
    () => subjects.filter((x) => folded(x.label).includes(find)),
    [subjects, find],
  );
  const hover = useOutline(s.connection, viewer, open ? shown : noSubjects);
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
    let mix: number | null = null;
    let subject: number | null = null;
    let armNow = unarmed;
    const unfollow = follow(source, (arm) => {
      armNow = arm;
      dispatch({ kind: 'arm', arm });
    });
    /**
     * Starts from nothing, as for a new source: what the last page sent, its samples above all, is not
     * this one's, though both number their mixes alike.
     */
    const anew = () => {
      hold = null;
      frontier = initial.frontier;
      mix = null;
      subject = null;
      samples.current.reset();
      dispatch({ kind: 'forget', arm: armNow, connection: { source } });
      observe(initial.hold);
    };
    anew();
    let off = () => {};
    const stop = () => {
      off();
      unfollow();
      if (queued !== 0) cancelAnimationFrame(queued);
      // Last: another subscriber can throw from it.
      leave(source, viewer);
    };
    const hear = (e: Event) => {
      if (e.kind === 'picked') {
        heard(source, e);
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
        const pendingHold = armNow.hold;
        if (e.answer !== null) heard(source, e);
        hold = e.hold;
        if (hold.state !== 'held') frontier = Number.NEGATIVE_INFINITY;
        else {
          if (hold.frontier !== undefined) frontier = hold.frontier;
          if (hold.now > frontier) frontier = hold.now;
        }
        // Acknowledgments and releases cannot wait behind the ordinary sample batch.
        if (observe(hold) || e.answer != null || pendingHold !== armNow.hold)
          dispatch({ kind: 'hold', hold, frontier });
        later();
      } else if (e.kind === 'renewed') {
        // The page may be another now, and a seek still unanswered may have been lost with the connection.
        heard(source, e);
        anew();
      } else {
        if (e.kind === 'arming' || e.kind === 'circles') heard(source, e);
        dispatch(e);
      }
    };
    try {
      off = source.subscribe(hear);
    } catch (error) {
      // React runs no cleanup of an effect that threw.
      stop();
      throw error;
    }
    return stop;
  }, [source, observe, viewer]);

  const send = (command: Command) => {
    if (command.kind === 'arm' || command.kind === 'circles' || command.kind === 'hold')
      ask(source, viewer, command.on, command.kind);
    else source.send(command);
  };
  const mix = s.mixes.find((m) => m.id === s.mix);
  const clock = (
    <Clock hold={s.hold} asked={s.arm.hold} scrub={scrub} mix={mix !== undefined} send={send} />
  );

  if (modal !== 0)
    return (
      <div
        ref={docked ? undefined : ref}
        popover={docked ? undefined : 'manual'}
        className="bp-pill"
        style={style}
        role="status"
      >
        {!docked && <PanelAttachment />}
        blits unavailable while a modal dialog is open
      </div>
    );
  if (!open)
    return (
      <div ref={ref} popover="manual" className="bp-pill" style={style} onPointerDown={drag}>
        <PanelAttachment />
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
      popover={docked ? undefined : 'manual'}
      className={docked ? 'bp-window bp-docked' : 'bp-window'}
      style={docked ? undefined : style}
    >
      {!docked && <PanelAttachment />}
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
        {bar != null && <span className="bp-host-bar">{bar}</span>}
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
          backward={s.hold.backward}
          now={s.hold.now}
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
  // A tape makes a stopped clock steppable, and only without one is this shown.
  const held =
    hold.canPlay === false
      ? 'its own clock is stopped'
      : steppable(hold)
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
