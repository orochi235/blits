import { useEffect, useMemo, useRef, useState } from 'react';
import { asShown } from './textarea';

/** Why a draft cannot be committed, or null when it can. */
export type Refuse = (text: string) => string | null;

/**
 * A textarea's text being edited, committed when it reads differently from `value`, whose line breaks
 * the textarea may have changed, and only once. A draft
 * `refuse` turns down stays, with `refused` saying why until it changes, is reverted, or `value`
 * does; `refuse` is asked again as it changes, so the reason goes once it no longer holds.
 */
export function useDraft(value: string, onCommit: (next: string) => void, refuse?: Refuse) {
  const [draft, setText] = useState(value);
  const current = useRef(value);
  const sent = useRef<string | null>(null);
  /** The draft last turned down. */
  const [tried, setTried] = useState<string | null>(null);
  const start = (text: string) => {
    current.current = text;
    setText(text);
    sent.current = null;
    setTried(null);
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: `start` only sets state and refs.
  useEffect(() => start(value), [value]);
  const setDraft = (next: string) => {
    if (next !== current.current) start(next);
  };
  const commit = () => {
    const text = current.current;
    if (text === sent.current || asShown(text) === asShown(value)) return;
    if (refuse && refuse(text) !== null) {
      setTried(text);
      return;
    }
    sent.current = text;
    setTried(null);
    onCommit(text);
  };
  const revert = () => start(value);
  const refused = useMemo(
    () => (tried === null || tried !== draft ? null : (refuse?.(tried) ?? null)),
    [tried, draft, refuse],
  );
  return { draft, setDraft, commit, revert, refused };
}
