import { type PointerEvent, useCallback, useEffect, useRef } from 'react';
import { throwLater } from '../deliver.js';
import type { Command, Source, SubjectInfo, VoiceInfo } from '../protocol.js';
import type { State } from './state.js';

/**
 * The rows of one panel that pointers hover, a mouse and a pen each their own, outlined on the page:
 * the latest shows. The page settles between panels, by `viewer`. Answers what sets the row a pointer
 * is over, null for none.
 */
export function useOutline(
  source: Source,
  viewer: string,
  listed: readonly SubjectInfo[],
): (pointer: number, id: number | null) => void {
  /** By pointer, the latest to enter a row last. */
  const hovers = useRef(new Map<number, number>());
  /** Lets go of some pointers' rows, and outlines the latest left where that was one of them. */
  const drop = useCallback(
    (gone: (pointer: number, id: number) => boolean) => {
      const active = hovers.current;
      if (active.size === 0) return;
      const shown = [...active.keys()].at(-1);
      const left = [...active].filter(([pointer, id]) => !gone(pointer, id));
      // First, so that one that could not be sent is tried again.
      if (left.at(-1)?.[0] !== shown)
        source.send({ kind: 'outline', subject: left.at(-1)?.[1] ?? null, viewer });
      hovers.current = new Map(left);
    },
    [source, viewer],
  );
  // A row removed from under a pointer sends no leave. Thrown from an effect, an error would take the
  // panel down, and a renewal that could not reach the page empties the list with the wire still down.
  useEffect(() => {
    try {
      drop((_, id) => !listed.some((x) => x.id === id));
    } catch (error) {
      throwLater(error);
    }
  });
  useEffect(() => () => drop(() => true), [drop]);
  return (pointer, id) => {
    if (id === null) return drop((p) => p === pointer);
    hovers.current.delete(pointer);
    hovers.current.set(pointer, id);
    source.send({ kind: 'outline', subject: id, viewer });
  };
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
  /** Outlines the subject a pointer is over on the page, or none. */
  hover: (pointer: number, id: number | null) => void;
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
              onPointerEnter={(e) => canHover(e) && hover(e.pointerId, x.id)}
              onPointerLeave={(e) => canHover(e) && hover(e.pointerId, null)}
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
