import { TextArea, useIdleSettle } from '@weasel-js/ui';
import { type KeyboardEvent, useEffect, useLayoutEffect, useRef } from 'react';
import { type Refuse, useDraft } from '../draft';
import { tookByIme } from '../textarea';
import s from './ExprInput.module.css';

export interface ExprInputProps {
  value: string;
  onCommit(next: string): void;
  /** Turns down a commit, whose reason shows under the text in place of `error` for as long as both stand. */
  refuse?: Refuse;
  /** Commit on a pause while typing. False waits for Enter or blur. */
  settleOnIdle?: boolean;
  error?: string | null;
  placeholder?: string;
  label: string;
  /** Draw no label: the row around the input already names it, and `label` becomes its accessible name. */
  hideLabel?: boolean;
}

export function ExprInput({
  value,
  onCommit,
  refuse,
  settleOnIdle = true,
  error,
  placeholder,
  label,
  hideLabel = false,
}: ExprInputProps) {
  const { draft, setDraft, commit: send, revert, refused } = useDraft(value, onCommit, refuse);
  const shown = refused ?? error;
  const composing = useRef(false);
  /** Focus has left the field, so what an IME still puts in it is committed as it lands. */
  const left = useRef(false);
  /** The commit waiting to see whether an IME sends its final text after composing ends. */
  const late = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Calls off the waiting commit; whether there was one. */
  const dropLate = () => {
    if (late.current === null) return false;
    clearTimeout(late.current);
    late.current = null;
    return true;
  };
  const commit = () => {
    idle.stop();
    dropLate();
    if (!composing.current) send();
  };
  const latest = useRef(commit);
  useLayoutEffect(() => {
    latest.current = commit;
  });
  useEffect(
    () => () => {
      if (late.current !== null) latest.current();
    },
    [],
  );
  // Turned off, it drops a wait already begun; on, the kit's own setting still has its say.
  const idle = useIdleSettle(commit, settleOnIdle ? undefined : false);
  /** After a change: commits it in a field already left, else once typing rests. */
  const changed = () => {
    if (composing.current) return;
    if (left.current) commit();
    else idle.typed();
  };
  const key = (e: KeyboardEvent) => {
    if (composing.current || tookByIme(e.nativeEvent)) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      commit();
    }
    if (e.key === 'Escape') {
      idle.stop();
      dropLate();
      revert();
    }
  };
  return (
    <TextArea
      rows={1}
      className={s.field}
      label={hideLabel ? undefined : label}
      aria-label={hideLabel ? label : undefined}
      value={draft}
      placeholder={placeholder}
      spellCheck="false"
      ref={(el) => el?.setAttribute('autocapitalize', 'none')}
      autoCorrect="off"
      invalid={Boolean(shown)}
      errorMessage={shown ?? undefined}
      onChange={(next) => {
        setDraft(next);
        changed();
      }}
      onCompositionStart={() => {
        composing.current = true;
        idle.stop();
        dropLate();
      }}
      onCompositionEnd={() => {
        composing.current = false;
        // The final text may still come, as an input event of its own, and only it is committed.
        if (left.current) late.current = setTimeout(() => latest.current(), 0);
        else idle.typed();
      }}
      onFocus={() => {
        left.current = false;
        if (dropLate()) idle.typed();
      }}
      onBlur={() => {
        left.current = true;
        commit();
      }}
      onKeyDown={key}
    />
  );
}
