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
  const { x, comp, spanned, placed } = useSpec();
  const [replacement, setReplacement] = useState(0);
  const target = useMemo(
    () => waitableOf(comp, x, (id) => placed.handles.has(id) || placed.groupHandles.has(id)),
    [comp, x, placed],
  );
  const it = target?.name;
  const inserts = Object.entries(PLACEMENTS).map(([k, preset]) => {
    const fault = presetFault(x, preset, target, spanned);
    return fault === null
      ? { value: k, label: k }
      : { value: k, label: k, disabled: true, disabledReason: fault };
  });
  const refuse = useCallback(
    (text: string) => {
      const r = parsePlacement(text);
      if ('error' in r) return r.error;
      return spanned && placesStart(r.placement) ? SPAN_PLACES_START : null;
    },
    [spanned],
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
        placeholder={JSON.stringify({ start: { after: it ?? 'intro' } })}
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
            const preset = PLACEMENTS[k];
            if (!preset || presetFault(x, preset, target, spanned) !== null) return;
            replace(mergePlacement(x.anchor, preset.make(it ?? '')));
          }}
        />
        {x.anchor && (
          <Button size="sm" variant="ghost" onClick={() => replace(undefined)}>
            clear
          </Button>
        )}
      </div>
    </Row>
  );
}
