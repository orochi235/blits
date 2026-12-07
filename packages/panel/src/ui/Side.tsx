import type { Command, SubjectInfo } from '../protocol.js';
import type { State } from './state.js';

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
  return (
    <div className="bp-side">
      <div className="bp-row">
        <button
          type="button"
          className={s.arming ? 'bp-on' : ''}
          disabled={mix === undefined && s.mixes.length === 0}
          title="pick a subject on the page"
          onClick={() => send({ kind: 'arm', on: !s.arming })}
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
              onClick={() => send({ kind: 'subject', id: x.id })}
              onPointerEnter={() => hover(x.id)}
              onPointerLeave={() => hover(null)}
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
          disabled={!s.circles && !s.voices.some((v) => v.bounded)}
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
              {v.bounded && (
                <span className="bp-muted" title="bounded to a circle">
                  {' ◯'}
                </span>
              )}
            </span>
            <span className="bp-muted">{v.state}</span>
            <span className="bp-num">{Number.isFinite(v.weight) ? v.weight.toFixed(2) : ''}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
