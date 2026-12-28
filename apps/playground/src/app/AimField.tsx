import type { Value } from '@msb235/blits';
import { isMotion, type Motion, type PatchSource } from '@pg/blits/composition';
import { compileExpr, type Scope } from '@pg/blits/expr';
import type { Player } from '@pg/blits/player';
import { namesAround } from '@pg/blits/pointer';
import { refusalOf } from '@pg/blits/spec';
import type { Subject } from '@pg/blits/stage';
import { ExprInput } from '@pg/widgets/ExprInput';
import { Button } from '@weasel-js/ui';
import { useRef, useState } from 'react';

export interface AimFieldProps {
  player: Player;
  /** The motion voice's id. */
  id: string;
  patch: Motion;
  act: Player['live'];
}

/**
 * `src` run for each subject as a motion's `to`, or a glide's `velocity`: the error to show, and the
 * values to send unless it did not compile. A blank `src` sends nothing and clears the error.
 */
export function aimOf(
  p: PatchSource,
  scope: Scope,
  subjects: readonly Subject[],
  src: string,
): { error: string | null; values?: (Value | undefined)[] } {
  if (!isMotion(p) || src.trim() === '') return { error: null };
  const key = p.kind === 'glide' ? 'velocity' : 'to';
  const r = compileExpr<(s: Subject) => unknown>({ code: src }, scope, undefined);
  if ('error' in r) return { error: r.error };
  const refuse = refusalOf(p.channel, key);
  let wrong: string | null = null;
  const values = subjects.map((subject) => {
    const out = r.fn(subject);
    const why = out === undefined ? null : refuse(out);
    wrong ??= why;
    if (why !== null) return undefined;
    return Array.isArray(out) ? [...out] : (out as Value | undefined);
  });
  return {
    error: wrong ? `${key} ${wrong}` : r.faults.first,
    ...(values.some((value) => value !== undefined) ? { values } : {}),
  };
}

export function aimExample(p: Motion): string {
  const push = p.kind === 'glide';
  if (p.channel === 'offset') return push ? '(s) => [200, 0]' : '(s) => [0, 40]';
  if (p.channel === 'color') return push ? '(s) => [0, 0.1, 0, 0]' : '(s) => [0.5, 0, 0, 1]';
  return push ? '(s) => 0.5' : '(s) => 1';
}

/** A per-subject `to` for a motion voice as it runs, or a glide's `velocity` by `push`. */
export function AimField({ player, id, patch: p, act }: AimFieldProps) {
  const [code, setCode] = useState('');
  const commits = useRef(0);
  const pressedAt = useRef<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const key = p.kind === 'glide' ? 'velocity' : 'to';
  const aim = (src: string) => {
    if (player.built.place && namesAround(src)) player.built.mix.moved();
    const { error, values } = aimOf(p, player.built.scope, player.subjects, src);
    setError(error);
    if (!values) return;
    act(id, (handle, _patch, heard) => {
      if (!heard) return;
      player.subjects.forEach((subject, i) => {
        const value = values[i];
        if (value === undefined) return;
        if (key === 'to') handle.to(subject, value);
        else handle.push(subject, value);
      });
    });
  };
  return (
    <>
      <ExprInput
        label={key === 'to' ? 'retarget' : 'push'}
        placeholder={aimExample(p)}
        value={code}
        error={error}
        onCommit={(next) => {
          commits.current++;
          setCode(next);
          aim(next);
        }}
      />
      <Button
        size="sm"
        disabled={code.trim() === ''}
        onPointerDown={() => {
          pressedAt.current = commits.current;
        }}
        onPointerCancel={() => {
          pressedAt.current = null;
        }}
        onClick={(event) => {
          // A pointer press that commits the draft on blur has already applied the expression.
          const applied =
            event.detail > 0 && pressedAt.current !== null && pressedAt.current !== commits.current;
          pressedAt.current = null;
          if (!applied) aim(code);
        }}
      >
        {key === 'to' ? 'retarget' : 'push'} again
      </Button>
    </>
  );
}
