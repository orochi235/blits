import { stopText } from '@pg/blits/blend';
import { blendOf } from '@pg/blits/blendSpec';
import type { Expr, Voice } from '@pg/blits/composition';
import type { LeafRenderer } from '@weasel-js/labkit';
import { Button, type LeafContext } from '@weasel-js/ui';
import { useCallback, useMemo } from 'react';
import g from './Group.module.css';
import { ExprRow, FaultLine, Row, useSpec } from './SpecFields';

const FRESH = '(s) => s.x';
/** The signal `code` blends by; blank unblends. */
const byOf = (code: string): Expr | undefined => (code.trim() === '' ? undefined : { code });

/**
 * A role cued by `mix.blend`: the one signal its voices split, in place of a weight each. Writes the
 * blend's `by`, or undefined to go back to each voice's own weight.
 */
export const blendRow: LeafRenderer = (row) => <BlendRow row={row} />;

function BlendRow({ row }: { row: LeafContext }) {
  const { x, comp, errors, blendMembers, blendFaults, refusal } = useSpec();
  const v = x as Voice;
  const blend = blendOf(comp, v);
  const blended = blend !== undefined;
  /** Why the button that starts the blend, or ends it, would do nothing. */
  const fault = useMemo(
    () => refusal('blend', blended ? undefined : { code: FRESH }),
    [refusal, blended],
  );
  const refuse = useCallback((code: string) => refusal('blend', byOf(code)), [refusal]);
  if (!blend) {
    return (
      <Row row={row} hint={fault ?? 'one signal in place of a weight each'}>
        <Button size="sm" disabled={fault !== null} onClick={() => row.setValue({ code: FRESH })}>
          blend role “{v.role}”
        </Button>
      </Row>
    );
  }
  const cued = blendMembers?.get(blend.role) ?? [];
  const i = cued.indexOf(v.id);
  const error = errors.find(
    (e) => e.field === 'blend' && blend.members.some((m) => m.id === e.voice),
  );
  return (
    <Row
      row={row}
      label="blend by"
      hint="clear to unblend"
      wide
      readout={i < 0 ? 'not cued' : stopText(i, cued.length)}
    >
      <ExprRow
        row={row}
        placeholder={FRESH}
        value={blend.by.code}
        error={error?.error ?? null}
        onCommit={(code) => row.setValue(byOf(code))}
        refuse={refuse}
      />
      <FaultLine faults={blendFaults?.get(blend.role)} />
      <div className={g.actions}>
        <Button
          size="sm"
          variant="ghost"
          disabled={fault !== null}
          onClick={() => row.setValue(undefined)}
        >
          unblend
        </Button>
        {fault !== null && <span className={g.note}>{fault}</span>}
        <span className={g.note}>
          One spec plays every voice of a blend: a change here to timing, fade, stagger, target,
          freeze, anchor, or owner is made to all of them.
        </span>
      </div>
    </Row>
  );
}
