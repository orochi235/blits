import { useEffect, useRef, useState } from 'react';

/** A field's text being edited, committed when it differs from `value`, and only once: a draft
 *  the parent turned down, leaving `value` as it was, is not sent again until it changes. */
export function useDraft(value: string, onCommit: (next: string) => void, context?: unknown) {
  const [draft, setText] = useState(value);
  const current = useRef(value);
  const sent = useRef<{ text: string; context: unknown } | null>(null);
  useEffect(() => {
    current.current = value;
    setText(value);
    sent.current = null;
  }, [value]);
  const setDraft = (next: string) => {
    if (next !== current.current) sent.current = null;
    current.current = next;
    setText(next);
  };
  const commit = () => {
    const text = current.current;
    if (text === value || (text === sent.current?.text && Object.is(context, sent.current.context)))
      return;
    sent.current = { text, context };
    onCommit(text);
  };
  const revert = () => {
    current.current = value;
    setText(value);
    sent.current = null;
  };
  return { draft, setDraft, commit, revert };
}
