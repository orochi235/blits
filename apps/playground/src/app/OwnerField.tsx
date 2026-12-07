import { joinGroup } from '@pg/blits/groupEdits';
import type { LeafRenderer } from '@weasel-js/labkit';
import { type LeafContext, PropertyControl } from '@weasel-js/ui';
import { errorOf, Row, useSpec } from './SpecFields';

/** The panel writes `''` as no owner: the mix. */
const NONE = '';

/**
 * The group a voice or group plays under, chosen from those it may join: never itself or a group
 * it holds, and never a span for an owner. Writes the owner's id, or `''` for the mix.
 */
export const ownerRow: LeafRenderer = (row) => <OwnerRow row={row} />;

function OwnerRow({ row }: { row: LeafContext }) {
  const spec = useSpec();
  const { comp, x } = spec;
  const canJoin = (to: string | null) =>
    (x.owner ?? null) === to || joinGroup(comp, x.id, to) !== comp;
  const offered = (comp.groups ?? []).filter((group) => canJoin(group.id));
  return (
    <Row row={row} error={errorOf(spec, 'owner')?.error}>
      <PropertyControl
        kind="enum"
        name={row.pref.name}
        value={x.owner ?? NONE}
        options={[
          ...(canJoin(null) ? [{ value: NONE, label: 'none (the mix)' }] : []),
          ...offered.map((g) => ({ value: g.id, label: `${g.name} · ${g.kind}` })),
        ]}
        onChange={(id) => row.setValue(id)}
      />
    </Row>
  );
}
