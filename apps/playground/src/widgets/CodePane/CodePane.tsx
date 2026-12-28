import { type KeyboardEvent, useId, useLayoutEffect, useRef } from 'react';
import { useDraft } from '../draft';
import { asShown, tookByIme } from '../textarea';
import s from './CodePane.module.css';
import { lineCount, rowOf } from './lines';

export interface CodePaneProps {
  value: string;
  onCommit(next: string): void;
  error?: string | null;
  /** The line of `value` the error is on, counted as JavaScript counts lines and named by its row here,
   *  only while the text still reads as `value`. Null: the message shows without a line. */
  errorLine?: number | null;
  label: string;
  rows?: number;
}

/** Puts `text` in place of the selection as typing does, so it can be undone and `onChange` hears it. */
function insert(el: HTMLTextAreaElement, text: string) {
  // Deprecated, but no other call leaves the browser an undo step.
  if (document.execCommand?.('insertText', false, text)) return;
  el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end');
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

export function CodePane({ value, onCommit, error, errorLine, label, rows = 6 }: CodePaneProps) {
  const { draft, setDraft, commit } = useDraft(value, onCommit);
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const gutter = useRef<HTMLOListElement>(null);
  const code = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const list = gutter.current;
    const el = code.current;
    if (!list || !el) return;
    const align = () => {
      list.style.height = `${el.clientHeight}px`;
      list.scrollTop = el.scrollTop;
    };
    align();
    const observer = new ResizeObserver(align);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  // Escape lets the next Tab move focus on, so the pane is no keyboard trap.
  const release = useRef(false);
  const key = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (tookByIme(e.nativeEvent)) return;
    if (e.key === 'Escape') release.current = true;
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      commit();
    }
    if (e.key !== 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return;
    const released = release.current;
    release.current = false;
    if (released || e.shiftKey) return;
    e.preventDefault();
    insert(e.currentTarget, '  ');
  };
  // The error was found in `value`, so an edit since can have moved its line.
  const badLine =
    error && errorLine && asShown(draft) === asShown(value) ? rowOf(value, errorLine) : null;
  const lines = Math.max(rows, lineCount(draft));
  return (
    <div className={s.pane}>
      <div className={s.head}>
        <span className={s.label}>{label}</span>
        <span id={hintId} className={s.hint}>
          Tab indents. Press Escape, then Tab, to move on.
        </span>
      </div>
      <div className={error ? s.bodyBad : s.body}>
        <ol ref={gutter} className={s.gutter} aria-hidden="true">
          {Array.from({ length: lines }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the gutter is positional
            <li key={i} className={i + 1 === badLine ? s.marked : undefined}>
              {i + 1}
            </li>
          ))}
        </ol>
        <textarea
          ref={code}
          className={s.code}
          value={draft}
          rows={lines}
          wrap="off"
          spellCheck={false}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${errorId} ${hintId}` : hintId}
          onScroll={(e) => {
            if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop;
          }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            release.current = false;
            commit();
          }}
          onKeyDown={key}
        />
      </div>
      {error && (
        <span id={errorId} className={s.error} role="alert">
          {badLine ? `line ${badLine}: ` : ''}
          {error}
        </span>
      )}
    </div>
  );
}
