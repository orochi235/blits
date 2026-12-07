import { blendActivationFault, blendOf, stopOf } from '@pg/blits/blend';
import type { Voice } from '@pg/blits/composition';
import type { LeafRenderer } from '@weasel-js/labkit';
import { Button, type LeafContext } from '@weasel-js/ui';
import g from './Group.module.css';
import { ExprRow, FaultLine, Row, useSpec } from './SpecFields';

const FRESH = '(s) => s.x';

/**
 * A role cued by `mix.blend`: the one signal its voices split, in place of a weight each. Writes the
 * blend's `by`, or undefined to go back to each voice's own weight.
 */
export const blendRow: LeafRenderer = (row) => <BlendRow row={row} />;

function BlendRow({ row }: { row: LeafContext }) {
  const { x, comp, errors, blendMembers, blendFaults } = useSpec();
  const v = x as Voice;
  const blend = blendOf(comp, v);
  if (!blend) {
    const fault = blendActivationFault(comp, v.role);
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
  const n = cued.length;
  const error = errors.find(
    (e) => e.field === 'blend' && blend.members.some((m) => m.id === e.voice),
  );
  return (
    <Row
      row={row}
      label="blend by"
      hint="clear to unblend"
      wide
      readout={i < 0 ? 'not cued' : `stop ${i + 1} of ${n}: full at ${stopOf(i, n).toFixed(2)}`}
    >
      <ExprRow
        row={row}
        placeholder={FRESH}
        value={blend.by.code}
        error={error?.error ?? null}
        onCommit={(code) => row.setValue(code.trim() === '' ? undefined : { code })}
      />
      <FaultLine faults={blendFaults?.get(blend.role)} />
      <div className={g.actions}>
        <Button size="sm" variant="ghost" onClick={() => row.setValue(undefined)}>
          unblend
        </Button>
        <span className={g.note}>
          One spec plays every voice of a blend: a change here to timing, fade, stagger, target,
          freeze, anchor, or owner is made to all of them.
        </span>
      </div>
    </Row>
  );
}
