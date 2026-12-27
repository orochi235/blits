import { type PointerEvent, useEffect, useRef } from 'react';
import type { Command, Source, SubjectInfo, VoiceInfo } from '../protocol.js';
import type { State } from './state.js';

/** Active row hovers, sharing one page outline for viewers on the same source. */
const hovers = new WeakMap<Source, Map<object, number>>();

function hoverOn(source: Source, viewer: object, id: number | null): void {
  let active = hovers.get(source);
  if (id !== null) {
    if (active === undefined) {
      active = new Map();
      hovers.set(source, active);
    }
    active.delete(viewer);
    active.set(viewer, id);
    source.send({ kind: 'outline', subject: id });
    return;
  }
  if (active === undefined) return;
  const newest = [...active.keys()].at(-1);
  if (!active.delete(viewer)) return;
  if (newest === viewer)
    source.send({ kind: 'outline', subject: [...active.values()].at(-1) ?? null });
}

/** Clears the viewer's hover when its row, window, or panel is removed. */
export function useOutline(
  source: Source,
  listed: readonly SubjectInfo[],
): (id: number | null) => void {
  const viewer = useRef({});
  useEffect(() => {
    const id = hovers.get(source)?.get(viewer.current);
    if (id !== undefined && !listed.some((x) => x.id === id)) hoverOn(source, viewer.current, null);
  });
  useEffect(() => {
    const token = viewer.current;
    return () => hoverOn(source, token, null);
  }, [source]);
  return (id) => hoverOn(source, viewer.current, id);
}

/** A touch enters and leaves a row too, but only a mouse or pen hovers over one. */
const canHover = (e: PointerEvent) => e.pointerType !== 'touch';

/** The sidebar: the pick button, the subjects with their filter, and the voices. */
export function Side({
  s,
  shown,
  query,
  setQuery,
  hover,
  send,
}: {
  s: State;
  /** The subjects the filter lets through. */
  shown: readonly SubjectInfo[];
  query: string;
  setQuery: (q: string) => void;
  /** Outlines a subject on the page, or none. */
  hover: (id: number | null) => void;
  send: (c: Command) => void;
}) {
  const mix = s.mixes.find((m) => m.id === s.mix);
  /** What was asked for last until the page answers, so a second press takes back the first. */
  const arming = s.arm.asked ?? s.arming;
  const circled = (v: VoiceInfo) => v.circled ?? v.bounded;
  return (
    <div className="bp-side">
      <div className="bp-row">
        <button
          type="button"
          className={arming ? 'bp-on' : ''}
          aria-pressed={arming}
          disabled={!arming && mix === undefined && s.mixes.length === 0}
          title="pick a subject on the page"
          onClick={() => send({ kind: 'arm', on: !arming })}
        >
          ◎ pick
        </button>
        <input
          className="bp-search"
          placeholder="subjects"
          aria-label="filter subjects"
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
        />
      </div>
      <ul className="bp-list" aria-label="subjects">
        {shown.map((x) => (
          <li key={x.id}>
            <button
              type="button"
              className={x.id === s.subject ? 'bp-item bp-on' : 'bp-item'}
              aria-current={x.id === s.subject}
              onClick={() => send({ kind: 'subject', id: x.id })}
              onPointerEnter={(e) => canHover(e) && hover(x.id)}
              onPointerLeave={(e) => canHover(e) && hover(null)}
            >
              {x.label}
            </button>
          </li>
        ))}
      </ul>
      <div className="bp-row">
        <h3 className="bp-head">voices</h3>
        <button
          type="button"
          className={s.circles ? 'bp-on' : ''}
          aria-pressed={s.circles}
          disabled={!s.circles && !s.voices.some(circled)}
          title="draw each bounded voice's circle on the page"
          onClick={() => send({ kind: 'circles', on: !s.circles })}
        >
          ◯ circles
        </button>
      </div>
      <ul className="bp-list" aria-label="voices">
        {s.voices.map((v) => (
          <li key={v.id} className="bp-voice">
            <span>
              {v.name ?? `#${v.id}`}
              {circled(v) && (
                <span className="bp-muted" title="bounded to a circle">
                  {' ◯'}
                </span>
              )}
            </span>
            <span className="bp-reading">
              <span className="bp-muted">{v.state}</span>
              <span className="bp-num">{Number.isFinite(v.weight) ? v.weight.toFixed(2) : ''}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
