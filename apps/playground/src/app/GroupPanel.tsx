import type { FitResult, Placement } from '@msb235/blits';
import type { Built } from '@pg/blits/compile';
import type { Composition, Expr, Group } from '@pg/blits/composition';
import type { Faults } from '@pg/blits/expr';
import { tryGroup } from '@pg/blits/groupEdits';
import { withKey } from '@pg/blits/keyed';
import type { FieldError } from '@pg/blits/spec';
import { ControlPanel, f, type LeafRenderer } from '@weasel-js/labkit';
import { type LeafContext, PropertyControl } from '@weasel-js/ui';
import { useCallback, useMemo } from 'react';
import { anchorRow } from './AnchorRow';
import s from './App.module.css';
import { docOf } from './docs';
import { useDraft } from './drafting';
import { hintsConfig, hintsGroup, writtenHints } from './HintsFields';
import { marksConfig, marksNodes, writtenMarks } from './MarksFields';
import { ownerRow } from './OwnerField';
import { spanConfig, spanGroup, writtenSpan } from './SpanFields';
import {
  deleteRow,
  faultsRow,
  looseErrorsRow,
  optionalNumber,
  Row,
  rowErrors,
  SpecProvider,
  sharedConfig,
  sharedNodes,
  specSchema,
  useSpec,
  when,
  writtenShared,
} from './SpecFields';
import { weightRow } from './WeightField';

const spanned = when<{ spanned: boolean }>((c) => c.spanned);
const showStart = when<{ spanned: boolean; start: number }>((c) => !c.spanned || c.start !== 0);
/** Errors on fields that have no row of their own, shown in a list at the top. */
/** Errors on fields with a plain row, including a start that needs clearing under a span. */
const ROWED = { name: 'name', rate: 'rate', start: 'start' };
const claimed = (field: string) =>
  Object.hasOwn(ROWED, field) ||
  field === 'owner' ||
  field === 'weight' ||
  field.startsWith('span.fit.');

/**
 * Owner or span; a span holds no owner or motion voice and runs forward, and a group under a span
 * can only be a span.
 */
const kindRow: LeafRenderer = (row) => <KindRow row={row} />;

function KindRow({ row }: { row: LeafContext }) {
  const { refusal } = useSpec();
  const { owner, span } = useMemo(
    () => ({ owner: refusal('kind', 'owner'), span: refusal('kind', 'span') }),
    [refusal],
  );
  return (
    <Row row={row}>
      <PropertyControl
        kind="enum"
        name={row.pref.name}
        value={row.value as Group['kind']}
        options={[
          {
            value: 'owner',
            label: owner ? `owner (${owner})` : 'owner',
            disabled: owner !== null,
          },
          {
            value: 'span',
            label: span ? `span (${span})` : 'span',
            disabled: span !== null,
          },
        ]}
        onChange={(kind) => row.setValue(kind)}
      />
    </Row>
  );
}

/** The panel's schema for a group of `kind`, whose doc comments come from its own spec type. */
function schemaOf(kind: Group['kind']) {
  const doc = (member: string) => docOf(`${kind === 'span' ? 'SpanSpec' : 'OwnerSpec'}.${member}`);
  const d = (member: string) => doc(member) ?? '';
  const shared = sharedNodes(doc);
  return specSchema({
    name: shared.name,
    kind: f.enum(kind, ['owner', 'span']).render(kindRow),
    errors: f.label('group errors').render(looseErrorsRow(claimed)),
    // Under a span, which places it, a group has no start of its own.
    start: shared.start
      .section('timing')
      .showIf(showStart)
      .enableIf(when<{ spanned: boolean; anchored: boolean }>((c) => c.spanned || !c.anchored)),
    // An owner runs back below 0, and its members with it; a span lays them out forward only.
    rate: f
      .number(1)
      .range(kind === 'owner' ? -4 : 0, 4)
      .step(0.05)
      .describe(d('rate'))
      .section('timing'),
    seek: shared.seek.section('timing').render(
      optionalNumber({
        placeholder: '0',
        hint: ({ x }) => `ms its clock starts at${x.rate < 0 ? ', running back to 0' : ''}`,
        step: 10,
      }),
    ),
    fadeIn: shared.fadeIn.section('fade'),
    fadeOut: shared.fadeOut.section('fade'),
    fadeEase: shared.fadeEase.section('fade'),
    freeze: shared.freeze.section('blending'),
    weight: f
      .custom<number | Expr>('weight', 1)
      .label('weight')
      .describe(d('weight'))
      .section('blending')
      .render(weightRow),
    faults: f.label('faults').section('blending').render(faultsRow),
    owner: f.string('').describe(d('owner')).section('placement').render(ownerRow),
    anchor: f
      .custom<Placement | undefined>('anchor', undefined)
      .label('anchor')
      .describe(d('anchor'))
      .section('placement')
      .render(anchorRow),
    hints: hintsGroup(spanned, 'span').section('placement'),
    ...(kind === 'span' ? { span: spanGroup.section('span') } : {}),
    ...Object.fromEntries(
      Object.entries(marksNodes(false, doc)).map(([k, n]) => [k, n.section('tags and marks')]),
    ),
    delete: f
      .action(() => {})
      .label('delete group')
      .section('tags and marks')
      .render(deleteRow('delete group')),
  });
}
const SCHEMAS = { owner: schemaOf('owner'), span: schemaOf('span') };

/** The panel's values for `g`. */
const configOf = (g: Group, spanned: boolean) => ({
  ...sharedConfig(g),
  kind: g.kind,
  weight: g.weight,
  owner: g.owner ?? '',
  anchor: g.anchor,
  hints: hintsConfig(g.hints),
  span: spanConfig(g.span ?? {}),
  ...marksConfig(g),
  spanned,
});

/** One edited row, written back into the group it came from. */
function written(g: Group, path: string, value: unknown): Group {
  const shared = writtenShared(g, path, value) ?? writtenMarks(g, path, value);
  if (shared) return shared;
  if (path.startsWith('hints.'))
    return withKey(g, 'hints', writtenHints(g.hints, path.slice('hints.'.length), value));
  if (g.kind === 'span' && path.startsWith('span.'))
    return { ...g, span: writtenSpan(g.span ?? {}, path.slice('span.'.length), value) };
  switch (path) {
    case 'kind': {
      if (value === g.kind) return g;
      const { span: _span, ...base } = g;
      return value === 'span' ? { ...base, kind: 'span' } : { ...base, kind: 'owner' };
    }
    case 'weight':
      return { ...g, weight: value as number | Expr };
    case 'anchor':
      return withKey(g, 'anchor', value as Placement | undefined);
    default:
      return g;
  }
}

export interface GroupPanelProps {
  group: Group;
  comp: Composition;
  /** Under a span, which places it: no start or start anchor, and hints for the span's fit. */
  spanned: boolean;
  /** The build of `comp` that places the score. */
  placed: Built;
  errors: FieldError[];
  /** Faults by voice or group id. */
  faultsOf(key: string): Faults | undefined;
  fitFaults?: ReadonlyMap<number, Faults>;
  /** For a running span, how it last fitted its children. */
  result: FitResult | undefined;
  onChange(g: Group): void;
  onJoin(owner: string | null): void;
  onDelete(): void;
}

export function GroupPanel(p: GroupPanelProps) {
  const { group: g, comp, spanned } = p;
  const write = (path: string, value: unknown) => {
    if (path === 'owner') p.onJoin((value as string) || null);
    else p.onChange(written(g, path, spanned && path === 'start' ? 0 : value));
  };
  const refusal = useCallback(
    (path: string, value: unknown) => tryGroup(comp, written(g, path, value)).refused,
    [comp, g],
  );
  const draft = useDraft(write);
  return (
    <section className={s.panel} aria-label={`group ${g.name}`}>
      <SpecProvider
        value={{
          x: g,
          comp,
          spanned,
          placed: p.placed,
          refusal,
          errors: p.errors,
          faultsOf: p.faultsOf,
          fitFaults: p.fitFaults,
          result: p.result,
          onDelete: p.onDelete,
        }}
      >
        <ControlPanel
          title={`${g.kind} · ${g.name}`}
          schema={SCHEMAS[g.kind]}
          config={configOf(g, spanned)}
          setConfig={write}
          draftConfig={draft}
          errors={rowErrors(p.errors, g.id, ROWED)}
        />
      </SpecProvider>
    </section>
  );
}
