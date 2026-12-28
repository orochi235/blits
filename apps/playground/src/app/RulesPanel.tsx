import type { Composition } from '@pg/blits/composition';
import { withKey } from '@pg/blits/keyed';
import {
  CHANNELS,
  COLOR_RULES,
  type ColorRuleSpec,
  DEFAULT_RULES,
  foldsAlike,
  isBounds,
  kitOf,
  type NumberRule,
  type NumberRuleSpec,
  type Rules,
  rulesFor,
  UNBOUNDED,
} from '@pg/blits/kit';
import { Glyph } from '@pg/widgets/Glyph';
import {
  type ConfigEntry,
  ControlPanel,
  f,
  type LeafRenderer,
  resolveConfigSchema,
} from '@weasel-js/labkit';
import { Button, PropertyControl, PropertyRow, RowScope } from '@weasel-js/ui';
import { useMemo } from 'react';
import s from './App.module.css';
import { actionRow, useLatest } from './CompositionControls';
import { useBurst } from './drafting';
import r from './Rows.module.css';

type NumberChannel = Exclude<keyof Rules, 'color'>;

/** What the engine calls each channel's fold with its bounds left out, which have a row of their own. */
function kindsOf(rules: Rules) {
  const plain = CHANNELS.map((ch) => {
    const spec = rules[ch];
    return [ch, 'bounds' in spec ? withKey(spec, 'bounds', undefined) : spec];
  });
  return kitOf(Object.fromEntries(plain) as Rules);
}

const ignore = () => {};
const bandOf = (ch: string) => `${ch}Bounds`;
const label = (spec: Rules[keyof Rules]) =>
  'type' in spec
    ? `${spec.rule}, ${spec.type}`
    : spec.bounds
      ? `${spec.rule} [${spec.bounds.join(', ')}]`
      : spec.rule;

/** A row per channel, whose renderer draws it, a bounds row under each bounded one, and a reset for all. */
function rulesSchema(reset: { current: () => void }) {
  const shape: Record<string, ConfigEntry> = {};
  for (const ch of CHANNELS) {
    shape[ch] = f.custom('rule', null).label(ch);
    if (ch !== 'color')
      shape[bandOf(ch)] = f
        .custom('bounds', null)
        .label('bounds')
        .showIf((c) => c[bandOf(ch)] === true);
  }
  shape.reset = f
    .action(() => reset.current())
    .label("all to blits' defaults")
    .render(actionRow)
    .enableIf((c) => c.changed === true);
  return resolveConfigSchema(f.schema(shape));
}

/** Each channel's fold rule, which the composition's kit is made from. */
export function RulesPanel({
  comp,
  onChange,
}: {
  comp: Composition;
  onChange(c: Composition): void;
}) {
  const burst = useBurst();
  const rules = { ...DEFAULT_RULES, ...comp.rules };
  const kinds = useMemo(() => kindsOf({ ...DEFAULT_RULES, ...comp.rules }), [comp.rules]);
  const set = <K extends keyof Rules>(ch: K, spec: Rules[K]) => {
    if (foldsAlike(ch, spec, rules[ch])) return;
    const next = withKey(
      comp.rules ?? {},
      ch,
      foldsAlike(ch, spec, DEFAULT_RULES[ch]) ? undefined : spec,
    );
    onChange(withKey(comp, 'rules', Object.keys(next).length > 0 ? next : undefined));
  };
  const reset = useLatest(() => onChange(withKey(comp, 'rules', undefined)));
  // biome-ignore lint/correctness/useExhaustiveDependencies: the reset is read through its ref
  const schema = useMemo(() => rulesSchema(reset), []);
  const changed = (ch: keyof Rules) => !foldsAlike(ch, rules[ch], DEFAULT_RULES[ch]);
  const config: Record<string, unknown> = { changed: CHANNELS.some(changed) };
  for (const ch of CHANNELS) {
    if (ch === 'color') continue;
    const spec = rules[ch];
    config[bandOf(ch)] = !UNBOUNDED.includes(spec.rule) && spec.bounds !== undefined;
  }

  const select = (
    name: string,
    value: string,
    options: readonly string[],
    to: (v: string) => void,
  ) => (
    <PropertyControl
      kind="enum"
      className={r.select}
      name={name}
      value={value}
      options={options.map((o) => ({ value: o, label: o }))}
      onChange={to}
    />
  );
  const back = (ch: keyof Rules) => (
    <span className={changed(ch) ? undefined : r.idle}>
      <Button
        iconOnly
        variant="ghost"
        size="sm"
        aria-label={`default ${ch} rule`}
        tooltip={`back to blits' default: ${label(DEFAULT_RULES[ch])}`}
        onClick={() => set(ch, DEFAULT_RULES[ch])}
      >
        <Glyph name="ui:reset" />
      </Button>
    </span>
  );

  const numberRow =
    (ch: NumberChannel): LeafRenderer =>
    () => {
      const spec = rules[ch];
      const options = rulesFor(ch);
      const kind = kinds[ch].kind ?? 'custom';
      return (
        <RowScope changed={changed(ch)}>
          <PropertyRow
            group
            layout="inline"
            label={ch}
            hint={kind !== spec.rule ? kind : undefined}
          >
            <span className={r.controls}>
              {select(`${ch} rule`, spec.rule, options, (v) => {
                const rule = v as NumberRule;
                set(
                  ch,
                  (UNBOUNDED.includes(rule) ? { rule } : { ...spec, rule }) as Rules[typeof ch],
                );
              })}
              {!UNBOUNDED.includes(spec.rule) && (
                <PropertyControl
                  kind="boolean"
                  control="toggle"
                  name={`${ch} bounds`}
                  glyph="bounds"
                  value={spec.bounds !== undefined}
                  onChange={(on: boolean) =>
                    set(
                      ch,
                      withKey(
                        spec,
                        'bounds',
                        on ? (DEFAULT_RULES[ch].bounds ?? [0, 1]) : undefined,
                      ) as Rules[typeof ch],
                    )
                  }
                />
              )}
              {back(ch)}
            </span>
          </PropertyRow>
        </RowScope>
      );
    };

  const boundsRow =
    (ch: NumberChannel): LeafRenderer =>
    () => {
      const spec: NumberRuleSpec = rules[ch];
      const [lo, hi] = spec.bounds ?? [0, 1];
      // Bounds that would cross are refused, and the field shows what it held.
      const edit = (i: 0 | 1) => (n: number) => {
        const next: [number, number] = i === 0 ? [n, hi] : [lo, n];
        if (isBounds(next)) set(ch, { ...spec, bounds: next } as Rules[typeof ch]);
      };
      const field = (i: 0 | 1) => (
        <PropertyControl
          kind="number"
          name={`${ch} ${i === 0 ? 'lower' : 'upper'} bound`}
          className={r.bound}
          value={i === 0 ? lo : hi}
          step={0.1}
          onInput={ignore}
          onChange={burst(edit(i))}
          onOffset={burst((delta: number) => edit(i)((i === 0 ? lo : hi) + delta))}
        />
      );
      return (
        <PropertyRow group layout="inline" label={`${ch} bounds`}>
          <span className={r.controls}>
            {field(0)}
            <span className={r.to}>to</span>
            {field(1)}
          </span>
        </PropertyRow>
      );
    };

  const colorRow: LeafRenderer = () => {
    const spec: ColorRuleSpec = rules.color;
    return (
      <RowScope changed={changed('color')}>
        <PropertyRow group layout="inline" label="color">
          <span className={r.controls}>
            {select('color rule', spec.rule, COLOR_RULES, (v) =>
              set('color', { ...spec, rule: v as ColorRuleSpec['rule'] }),
            )}
            <span className={r.to}>as</span>
            {select('color type', spec.type, ['color', 'ink'], (v) =>
              set('color', { ...spec, type: v as ColorRuleSpec['type'] }),
            )}
            {back('color')}
          </span>
        </PropertyRow>
      </RowScope>
    );
  };

  const renderers: Record<string, LeafRenderer> = { color: colorRow };
  for (const ch of CHANNELS) {
    if (ch === 'color') continue;
    renderers[ch] = numberRow(ch);
    renderers[bandOf(ch)] = boundsRow(ch);
  }
  return (
    <section className={s.panel} aria-label="fold rules">
      <ControlPanel
        title="fold rules"
        collapsible
        pack="one-up"
        layout="inline"
        schema={schema}
        config={config}
        setConfig={ignore}
        renderers={renderers}
      />
    </section>
  );
}
