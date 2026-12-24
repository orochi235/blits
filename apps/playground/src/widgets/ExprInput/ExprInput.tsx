import { TextArea, useIdleSettle } from '@weasel-js/ui';
import { type KeyboardEvent, useRef } from 'react';
import { useDraft } from '../draft';
import s from './ExprInput.module.css';

export interface ExprInputProps {
  value: string;
  onCommit(next: string): void;
  onRevert?(): void;
  /** Changing validation context allows the same draft to be submitted again. */
  commitContext?: unknown;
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
  onRevert,
  commitContext,
  settleOnIdle = true,
  error,
  placeholder,
  label,
  hideLabel = false,
}: ExprInputProps) {
  const { draft, setDraft, commit: send, revert } = useDraft(value, onCommit, commitContext);
  const composing = useRef(false);
  const commit = () => {
    idle.stop();
    if (!composing.current) send();
  };
  // Turned off, it drops a wait already begun; on, the kit's own setting still has its say.
  const idle = useIdleSettle(commit, settleOnIdle ? undefined : false);
  const key = (e: KeyboardEvent) => {
    if (composing.current || e.nativeEvent.isComposing) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      commit();
    }
    if (e.key === 'Escape') {
      idle.stop();
      revert();
      onRevert?.();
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
      invalid={Boolean(error)}
      errorMessage={error ?? undefined}
      onChange={(next) => {
        setDraft(next);
        if (!composing.current) idle.typed();
      }}
      onCompositionStart={() => {
        composing.current = true;
        idle.stop();
      }}
      onCompositionEnd={() => {
        composing.current = false;
        idle.typed();
      }}
      onBlur={commit}
      onKeyDown={key}
    />
  );
}
