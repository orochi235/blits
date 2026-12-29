import { type PointerEvent, useCallback, useLayoutEffect, useRef } from 'react';
import { tellEach } from '../deliver.js';
import type { Command, SubjectInfo, VoiceInfo } from '../protocol.js';
import type { Connection, State } from './state.js';

/**
 * The rows of one panel that pointers hover, a mouse and a pen each their own, outlined on the page:
 * the latest shows. The page settles between panels, by `viewer`. Answers what sets the row a pointer
 * is over, null for none.
 */
export function useOutline(
  connection: Connection | null,
  viewer: string,
  listed: readonly SubjectInfo[],
): (pointer: number, id: number | null) => void {
  const wanted = useRef(new Map<number, number>());
  const sent = useRef(new Map<number, number>());
  const attached = useRef<Connection | null>(null);

  const outline = useCallback(
    (pointer: number, subject: number | null) => {
      if (connection === null) return;
      if (subject === null) sent.current.delete(pointer);
      else sent.current.set(pointer, subject);
      connection.source.send({ kind: 'outline', subject, viewer: `${viewer}:${pointer}` });
    },
    [connection, viewer],
  );
  const reconcile = useCallback(() => {
    if (connection === null) return;
    if (attached.current !== connection) {
      attached.current = connection;
      sent.current.clear();
    }
    tellEach(sent.current.keys(), (pointer) => {
      if (!wanted.current.has(pointer)) outline(pointer, null);
    });
    tellEach(wanted.current, ([pointer, id]) => {
      if (sent.current.get(pointer) !== id) outline(pointer, id);
    });
  }, [connection, outline]);

  useLayoutEffect(
    () => () => {
      if (connection === null || attached.current !== connection) return;
      const pointers = [...sent.current.keys()];
      attached.current = null;
      sent.current.clear();
      tellEach(pointers, (pointer) =>
        connection.source.send({ kind: 'outline', subject: null, viewer: `${viewer}:${pointer}` }),
      );
    },
    [connection, viewer],
  );
  // A row removed from under a pointer sends no leave.
  useLayoutEffect(() => {
    if (connection === null) return;
    for (const [pointer, id] of wanted.current)
      if (!listed.some((x) => x.id === id)) wanted.current.delete(pointer);
    reconcile();
  }, [connection, listed, reconcile]);
  return (pointer, id) => {
    if (connection === null) return;
    if (id === null) wanted.current.delete(pointer);
    else wanted.current.set(pointer, id);
    reconcile();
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
  const circles = s.arm.circles ?? s.circles;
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
      <ul className="bp-list" aria-label="subjects" hidden={s.connection === null}>
        {shown.map((x) => (
          <li key={x.id}>
            <button
              type="button"
              className={x.id === s.subject ? 'bp-item bp-on' : 'bp-item'}
              aria-current={x.id === s.subject}
              title={x.label}
              disabled={s.connection === null}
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
          className={circles ? 'bp-on' : ''}
          aria-pressed={circles}
          disabled={!circles && !s.voices.some(circled)}
          title="draw each bounded voice's circle on the page"
          onClick={() => send({ kind: 'circles', on: !circles })}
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
