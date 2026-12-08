import { useEffect, useRef, useState } from 'react';

/** A field's text being edited, committed when it differs from `value`, and only once: a draft
 *  the parent turned down, leaving `value` as it was, is not sent again until it changes. */
export function useDraft(value: string, onCommit: (next: string) => void) {
  const [draft, setText] = useState(value);
  const sent = useRef<string | null>(null);
  useEffect(() => {
    setText(value);
    sent.current = null;
  }, [value]);
  const setDraft = (next: string) => {
    if (next !== draft) sent.current = null;
    setText(next);
  };
  const commit = () => {
    if (draft === value || draft === sent.current) return;
    sent.current = draft;
    onCommit(draft);
  };
  const revert = () => {
    setText(value);
    sent.current = null;
  };
  return { draft, setDraft, commit, revert };
}
