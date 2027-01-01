import type { Placement } from '@msb235/blits';
import {
  mergePlacement,
  PLACEMENTS,
  parsePlacement,
  placesStart,
  presetFault,
  queried,
  SPAN_PLACES_START,
  waitableVoices,
} from '@pg/blits/anchor';
import { placementAnswer } from '@pg/blits/anchorFaults';
import { liveMarkQuery, queryPicking } from '@pg/blits/pickQuery';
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
  const clearFault = useMemo(
    () => x.anchor && placementFault(undefined),
    [x.anchor, placementFault],
  );
  const { it, inserts, made } = useMemo(() => {
    const cued = (id: string) => placed.handles.has(id) || placed.groupHandles.has(id);
    const targets = waitableVoices(comp, x, cued);
    const it = targets[0]?.name;
    const beats = (comp.announced ?? []).filter((a) => a.name === 'beat' && a.score === undefined);
    const authoredBeat = beats.map((a) => queryPicking(comp, x, a)).find((q) => q !== undefined);
    const beat = authoredBeat ?? (beats.length === 0 ? liveMarkQuery(comp, x, 'beat') : undefined);
    /** The placement each preset offered writes. */
    const made = new Map<string, Placement>();
    const inserts = Object.entries(PLACEMENTS).map(([k, preset]) => {
      const candidates = preset.withoutVoice || targets.length === 0 ? [undefined] : targets;
      const sample = preset.make('it');
      const slot = sample.start !== undefined ? 'start' : sample.in !== undefined ? 'in' : 'out';
      const anchor = sample[slot];
      const leaf =
        typeof anchor === 'object' ? ((anchor.all ?? anchor.any)?.[0] ?? anchor) : undefined;
      const mark =
        leaf !== undefined && leaf.all === undefined && leaf.any === undefined
          ? queried(leaf).mark
          : 'start';
      let why: string | undefined;
      for (const target of candidates) {
        const query = target === undefined ? undefined : queryPicking(comp, x, target, slot, mark);
        const change = preset.make(query ?? '', beat);
        const placement = mergePlacement(x.anchor, change);
        const fault =
          placementFault(placement) ??
          (preset.beat && beat === undefined ? 'No reachable announcement named “beat”' : null) ??
          presetFault(x, preset, target, false, beat) ??
          (!preset.withoutVoice && query === undefined
            ? 'No query picks the suggested voice'
            : null);
        if (fault !== null || placementAnswer(comp, x, placement, change) === 'never') {
          why ??= fault ?? 'The requested mark never comes';
          continue;
        }
        made.set(k, placement);
        const who = target !== undefined && target.name !== it ? ` (“it” is ${target.name})` : '';
        const live = preset.beat && authoredBeat === undefined ? ' (waits for a live beat)' : '';
        return { value: k, label: k + who + live };
      }
      return { value: k, label: k, disabled: true, disabledReason: why };
    });
    return { it, inserts, made };
  }, [comp, x, placed, placementFault]);
  // One the field takes: the first the menu offers, else one that names no voice there is.
  const example = made.values().next().value ?? (spanned ? { out: 1000 } : { start: 1000 });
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
          <Button
            size="sm"
            variant="ghost"
            disabled={Boolean(clearFault)}
            onClick={() => replace(undefined)}
          >
            clear
          </Button>
        )}
        {clearFault && <span>{clearFault}</span>}
      </div>
    </Row>
  );
}
