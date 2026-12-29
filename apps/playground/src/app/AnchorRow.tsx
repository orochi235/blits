import type { Placement } from '@msb235/blits';
import {
  mergePlacement,
  PLACEMENTS,
  parsePlacement,
  placesStart,
  presetFault,
  SPAN_PLACES_START,
  waitableOf,
} from '@pg/blits/anchor';
import type { LeafRenderer } from '@weasel-js/labkit';
import { Button, type LeafContext, MenuButton } from '@weasel-js/ui';
import { useCallback, useMemo, useState } from 'react';
import g from './Group.module.css';
import { ExprRow, Row, useSpec } from './SpecFields';

/**
 * The anchor, blits' `Placement` typed as JSON, with a menu of ones to start from that point at
 * "it", another voice's name. Under a span, which places it, it takes only an end or out anchor.
 */
export const anchorRow: LeafRenderer = (row) => <AnchorRow row={row} />;

function AnchorRow({ row }: { row: LeafContext }) {
  const { x, comp, spanned, placed, refusal } = useSpec();
  const [replacement, setReplacement] = useState(0);
  const placementFault = useCallback(
    (placement: Placement | undefined) =>
      spanned && placesStart(placement) ? SPAN_PLACES_START : refusal('anchor', placement),
    [spanned, refusal],
  );
  const clearFault = x.anchor && placementFault(undefined);
  const { it, inserts, made } = useMemo(() => {
    const cued = (id: string) => placed.handles.has(id) || placed.groupHandles.has(id);
    const target = waitableOf(comp, x, cued);
    /** The placement each preset offered writes. */
    const made = new Map<string, Placement>();
    const inserts = Object.entries(PLACEMENTS).map(([k, preset]) => {
      const placement = mergePlacement(x.anchor, preset.make(target?.name ?? ''));
      const fault = placementFault(placement) ?? presetFault(x, preset, target);
      if (fault !== null) return { value: k, label: k, disabled: true, disabledReason: fault };
      made.set(k, placement);
      return { value: k, label: k };
    });
    return { it: target?.name, inserts, made };
  }, [comp, x, placed, placementFault]);
  // One the field takes: the first the menu offers, else one that names no voice there is.
  const example =
    made.values().next().value ??
    (spanned ? { out: { with: 'intro' } } : { start: { after: 'intro' } });
  const refuse = useCallback(
    (text: string) => {
      const r = parsePlacement(text);
      if ('error' in r) return r.error;
      return placementFault(r.placement);
    },
    [placementFault],
  );
  const commit = (text: string) => {
    const r = parsePlacement(text);
    if (!('error' in r)) row.setValue(r.placement);
  };
  /** Sets the anchor from a button, over whatever the field still holds. */
  const replace = (placement: Placement | undefined) => {
    row.setValue(placement);
    setReplacement((n) => n + 1);
  };
  return (
    <Row
      row={row}
      wide
      hint={`${it === undefined ? 'no voice to wait on' : `“it” is ${it}`}${spanned ? '; its start: a span places it' : ''}`}
    >
      <ExprRow
        key={replacement}
        row={row}
        placeholder={JSON.stringify(example)}
        value={x.anchor ? JSON.stringify(x.anchor) : ''}
        error={null}
        onCommit={commit}
        refuse={refuse}
      />
      <div className={g.actions}>
        <MenuButton
          label="insert…"
          aria-label="insert an anchor"
          items={inserts}
          disabled={inserts.every((item) => item.disabled)}
          onAction={(k) => {
            const placement = made.get(k);
            if (placement) replace(placement);
          }}
        />
        {x.anchor && (
          <Button size="sm" variant="ghost" disabled={Boolean(clearFault)} onClick={() => replace(undefined)}>
            clear
          </Button>
        )}
        {clearFault && <span>{clearFault}</span>}
      </div>
    </Row>
  );
}
