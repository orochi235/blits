import { Input, useIdleSettle } from '@weasel-js/ui';
import type { KeyboardEvent } from 'react';
import { useDraft } from '../draft';
import s from './ExprInput.module.css';

export interface ExprInputProps {
  value: string;
  onCommit(next: string): void;
  onRevert?(): void;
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
  settleOnIdle = true,
  error,
  placeholder,
  label,
  hideLabel = false,
}: ExprInputProps) {
  const { draft, setDraft, commit: send, revert } = useDraft(value, onCommit);
  const commit = () => {
    idle.stop();
    send();
  };
  const idle = useIdleSettle(commit);
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Enter') commit();
    if (e.key === 'Escape') {
      idle.stop();
      revert();
      onRevert?.();
    }
  };
  return (
    <Input
      className={s.field}
      label={hideLabel ? undefined : label}
      aria-label={hideLabel ? label : undefined}
      value={draft}
      placeholder={placeholder}
      spellCheck={false}
      invalid={Boolean(error)}
      errorMessage={error ?? undefined}
      onChange={(next) => {
        setDraft(next);
        if (settleOnIdle) idle.typed();
      }}
      onBlur={commit}
      onKeyDown={key}
    />
  );
}
