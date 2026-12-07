import type { Expr } from '@pg/blits/composition';
import type { LeafRenderer } from '@weasel-js/labkit';
import { type LeafContext, MenuButton, PropertyControl } from '@weasel-js/ui';
import { useBurst } from './drafting';
import g from './Group.module.css';
import { ExprRow, errorOf, Row, useSpec } from './SpecFields';

const FOLLOW = 'follow a level';
const PRESETS: Record<string, string> = {
  'around the pointer': 'around(5, { ease: "ease-out" })',
  'by column': '(s) => s.x',
  pulse: '(s, set) => 0.5 + 0.5 * Math.sin(set.timestamp / 300 + s.index)',
};
const INSERTS = Object.keys(PRESETS).map((k) => ({ value: k, label: k }));
const FORMS = [
  { value: 'number', label: 'number' },
  { value: 'signal', label: 'signal' },
] as const;

/** A weight: a number from 0 to 1, or a signal typed as code, with a menu of signals to start from. */
export const weightRow: LeafRenderer = (row) => <WeightRow row={row} />;

function WeightRow({ row }: { row: LeafContext }) {
  const spec = useSpec();
  const burst = useBurst();
  const value = row.value as number | Expr;
  const isNum = typeof value === 'number';
  const level = spec.comp.levels[0]?.name;
  const inserts = [
    level === undefined
      ? { value: FOLLOW, label: FOLLOW, disabled: true, disabledReason: 'add a level first' }
      : { value: FOLLOW, label: `follow level “${level}”` },
    ...INSERTS,
  ];
  return (
    <Row row={row} wide>
      <div className={g.actions}>
        <PropertyControl
          kind="enum"
          control="toggle"
          name={`${row.pref.name} form`}
          value={isNum ? 'number' : 'signal'}
          options={FORMS}
          onChange={(form) => {
            if (form === 'number' && !isNum) row.setValue(1);
            if (form === 'signal' && isNum) row.setValue({ code: `() => ${value}` });
          }}
        />
        {isNum ? (
          <span className={g.num}>
            <PropertyControl
              kind="number"
              name={`${row.pref.name} value`}
              min={0}
              max={1}
              step={0.01}
              value={value}
              onChange={burst(row.setValue)}
            />
          </span>
        ) : (
          <MenuButton
            label="insert…"
            aria-label="insert a weight signal"
            items={inserts}
            onAction={(k) => {
              const code =
                k === FOLLOW && level !== undefined
                  ? `slew(level(${JSON.stringify(level)}), { riseMs: 200, fallMs: 600 })`
                  : PRESETS[k];
              if (code) row.setValue({ code });
            }}
          />
        )}
      </div>
      {!isNum && (
        <ExprRow
          row={row}
          value={value.code}
          error={errorOf(spec, 'weight')?.error ?? null}
          onCommit={(code) => row.setValue({ code })}
        />
      )}
    </Row>
  );
}
