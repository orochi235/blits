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
  ready: boolean,
): (pointer: number, id: number | null) => void {
  /** By pointer, the latest to enter a row last. */
  const hovers = useRef(new Map<number, number>());
  const attached = useRef<Source | null>(null);
  const outline = useCallback(
    (pointer: number, subject: number | null) =>
      source.send({ kind: 'outline', subject, viewer: `${viewer}:${pointer}` }),
    [source, viewer],
  );
  const drop = useCallback(
    (gone: (id: number) => boolean) => {
      for (const [pointer, id] of hovers.current) {
        if (!gone(id)) continue;
        outline(pointer, null);
        hovers.current.delete(pointer);
      }
    },
    [outline],
  );
  // A row removed from under a pointer sends no leave.
  useEffect(() => {
    if (!ready) return;
    try {
      const transferring = attached.current !== source;
      if (transferring) {
        for (const [pointer, id] of hovers.current) {
          if (listed.some((x) => x.id === id)) outline(pointer, id);
          else hovers.current.delete(pointer);
        }
        attached.current = source;
      } else drop((id) => !listed.some((x) => x.id === id));
    } catch (error) {
      throwLater(error);
    }
  });
  useEffect(
    () => () => {
      if (attached.current !== source) return;
      for (const pointer of hovers.current.keys()) outline(pointer, null);
      attached.current = null;
    },
    [source, outline],
  );
  return (pointer, id) => {
    if (id === null) {
      if (hovers.current.has(pointer)) outline(pointer, null);
      hovers.current.delete(pointer);
    } else {
      hovers.current.set(pointer, id);
      outline(pointer, id);
    }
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
      <ul className="bp-list" aria-label="subjects">
        {shown.map((x) => (
          <li key={x.id}>
            <button
              type="button"
              className={x.id === s.subject ? 'bp-item bp-on' : 'bp-item'}
              aria-current={x.id === s.subject}
              title={x.label}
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
