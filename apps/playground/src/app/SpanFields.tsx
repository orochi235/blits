import type { FitStep, SpanSettings } from '@pg/blits/composition';
import { withKey } from '@pg/blits/keyed';
import { f, type LeafRenderer } from '@weasel-js/labkit';
import { type LeafContext, PropertyControl } from '@weasel-js/ui';
import { useMemo } from 'react';
import { docOf } from './docs';
import { resultRow } from './FitReadout';
import { fitRow } from './FitSteps';
import { optional, optionalNumber, Row, useSpec } from './SpecFields';

const d = (key: string) => docOf(`SpanSpec.${key}`) ?? '';
/** Choices whose blank leaves blits' default, named in its label. */
const choicesOf = (options: readonly string[], fallback: string) => [
  { value: '', label: `default (${fallback})` },
  ...options.map((value) => ({ value, label: value })),
];
const choice = (key: string, options: readonly string[], fallback: string) =>
  f.enum('', choicesOf(options, fallback)).describe(d(key));

const ORDERS = choicesOf(['queue', 'stagger', 'together'], 'queue');

/** The order, less those what the span holds refuses, with why beside it: a blend plays its voices together. */
const orderRow: LeafRenderer = (row) => <OrderRow row={row} />;

function OrderRow({ row }: { row: LeafContext }) {
  const { refusal } = useSpec();
  const { path } = row;
  const { options, why } = useMemo(() => {
    const faults = ORDERS.map((o) => refusal(path, o.value));
    return {
      options: ORDERS.map((o, i) => ({ ...o, disabled: faults[i] !== null })),
      why: faults.find((fault) => fault !== null),
    };
  }, [refusal, path]);
  return (
    <Row row={row} hint={why}>
      <PropertyControl
        kind="enum"
        name={row.pref.name}
        value={row.value as string}
        options={options}
        onChange={(order) => row.setValue(order)}
      />
    </Row>
  );
}

/** A span's own settings, at `span.<key>`: its budget, how it lays out and fits what it holds, and how it last fitted. */
export const spanGroup = f
  .group({
    duration: optional()
      .describe(d('duration'))
      .render(optionalNumber({ placeholder: 'none', min: 0, step: 10, unit: 'ms' })),
    priority: choice('priority', ['weak', 'strong', 'required'], 'strong'),
    order: f.enum('', ORDERS).describe(d('order')).render(orderRow),
    share: f
      .number(0.5)
      .range(0, 1)
      .step(0.05)
      .describe(d('share'))
      .showIf({ path: 'span.order', is: 'stagger' }),
    spill: choice('spill', ['instant', 'overrun'], 'instant'),
    fit: f.custom<FitStep[] | undefined>('fit', undefined).describe(d('fit')).render(fitRow),
    result: f.label('fit result').render(resultRow),
  })
  .label('span');

/** The span rows' values. */
export const spanConfig = (sp: SpanSettings) => ({
  duration: sp.duration,
  priority: sp.priority ?? '',
  order: sp.order ?? '',
  share: sp.share ?? 0.5,
  spill: sp.spill ?? '',
  fit: sp.fit,
});

/** `sp` with the row at `span.<key>` written. */
export function writtenSpan(sp: SpanSettings, key: string, value: unknown): SpanSettings {
  switch (key) {
    case 'duration': {
      const n = value as number | undefined;
      return withKey(
        sp,
        'duration',
        n !== undefined && Number.isFinite(n) && n >= 0 ? n : undefined,
      );
    }
    case 'priority':
    case 'order':
    case 'spill':
      return withKey(sp, key, (value || undefined) as SpanSettings[typeof key]);
    case 'share':
      return withKey(sp, 'share', value as number);
    case 'fit':
      return withKey(sp, 'fit', value as FitStep[] | undefined);
    default:
      return sp;
  }
}
