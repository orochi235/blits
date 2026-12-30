import type { FitResult } from '@msb235/blits';
import { placesStart } from '@pg/blits/anchor';
import { blendOf } from '@pg/blits/blendSpec';
import type { Built } from '@pg/blits/compile';
import { type Composition, type Group, isMotion, type Voice } from '@pg/blits/composition';
import type { Faults } from '@pg/blits/expr';
import { tryDeleteGroup, tryDeleteVoice } from '@pg/blits/groupEdits';
import { withKey } from '@pg/blits/keyed';
import type { FieldError } from '@pg/blits/spec';
import type { Refuse } from '@pg/widgets/draft';
import { ExprInput } from '@pg/widgets/ExprInput';
import { type ConfigShape, f, type LeafRenderer, resolveConfigSchema } from '@weasel-js/labkit';
import {
  Button,
  type LeafContext,
  PropertyControl,
  PropertyRow,
  prefFieldProps,
  RowScope,
} from '@weasel-js/ui';
import { createContext, type ReactNode, useContext, useMemo } from 'react';
import { useBurst } from './drafting';
import { EaseField } from './EaseField';
import g from './Group.module.css';

/** What a voice and a group both carry, under blits' own names. */
export type Timed = Voice | Group;

/** What a voice's or group's rows read beyond their own value. */
export interface Spec {
  x: Timed;
  comp: Composition;
  /** Under a span, which places it. */
  spanned: boolean;
  /** The build that places the score, asked what blits makes of `comp` as authored. */
  placed: Built;
  /** Why writing `value` to the row at `path` is refused, asked of the edit itself; null where it is taken. Not for `owner`. */
  refusal(path: string, value: unknown): string | null;
  /** Every compile error of the composition. */
  errors: FieldError[];
  /** Faults by voice or group id. */
  faultsOf(key: string): Faults | undefined;
  fitFaults?: ReadonlyMap<number, Faults>;
  blendMembers?: ReadonlyMap<string, readonly string[]>;
  blendFaults?: ReadonlyMap<string, Faults>;
  /** For a running span, how it last fitted its children. */
  result?: FitResult;
  onDelete(): void;
}

const SpecContext = createContext<Spec | null>(null);
export const SpecProvider = SpecContext.Provider;

export function useSpec(): Spec {
  const spec = useContext(SpecContext);
  if (!spec) throw new Error('a spec row outside a SpecProvider');
  return spec;
}

/** `x`'s own compile error on `field`. */
export const errorOf = (spec: Spec, field: string): FieldError | null =>
  spec.errors.find((e) => e.voice === spec.x.id && e.field === field) ?? null;

/** `id`'s errors on the fields `rows` names, keyed by the panel path of the row each shows under. */
export function rowErrors(
  errors: readonly FieldError[],
  id: string,
  rows: Readonly<Record<string, string>>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const e of errors) {
    const path = rows[e.field];
    if (e.voice === id && path !== undefined) out[path] = e.error;
  }
  return out;
}

/** A control panel schema of `shape`. */
export function specSchema(shape: ConfigShape) {
  return resolveConfigSchema(f.schema(shape));
}

/** A `showIf` / `enableIf` over a panel's config, typed as the panel builds it. */
export const when =
  <C,>(test: (c: C) => boolean) =>
  (c: Record<string, unknown>) =>
    test(c as C);

/**
 * A row drawn by hand, in the panel's own frame: its label and doc comment, a muted `hint` after the
 * label, and an `error` under the controls. `wide` takes the panel's whole width.
 */
export function Row({
  row,
  label = row.pref.name,
  hint,
  readout,
  wide,
  error,
  children,
}: {
  row: LeafContext;
  label?: string;
  hint?: ReactNode;
  /** A value read off the row, beside its label. */
  readout?: ReactNode;
  wide?: boolean;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <PropertyRow
      group
      span={wide}
      label={label}
      description={row.pref.description || undefined}
      hint={hint}
      readout={readout}
      disabled={row.disabled}
    >
      <div className={g.cell}>
        {children}
        {error && (
          <span className={g.error} role="alert">
            {error}
          </span>
        )}
      </div>
    </PropertyRow>
  );
}

/** The leaf's own control, with `hint` after its label, or `off` while it is disabled. */
export const noted =
  (hint?: string, off?: string): LeafRenderer =>
  (row) => <NotedRow row={row} hint={hint} off={off} />;

function NotedRow({ row, hint, off }: { row: LeafContext; hint?: string; off?: string }) {
  const burst = useBurst();
  const setValue = row.pref.kind === 'number' ? burst(row.setValue) : row.setValue;
  const field = prefFieldProps(row.pref, { value: row.value, setValue }, 'lab');
  if (!field) return null;
  return (
    <RowScope error={row.error}>
      <PropertyRow
        label={row.pref.name}
        description={row.pref.description || undefined}
        hint={row.disabled ? (off ?? hint) : hint}
        disabled={row.disabled}
      >
        <PropertyControl
          {...field}
          {...(field.kind === 'number' ? { onInput: () => {} } : {})}
          name={row.pref.name}
          disabled={row.disabled}
        />
      </PropertyRow>
    </RowScope>
  );
}

/** The start row, disabled with why while a span or a start anchor places it instead. */
const startRow: LeafRenderer = (row) => <StartRow row={row} />;

function StartRow({ row }: { row: LeafContext }) {
  const { spanned } = useSpec();
  return (
    <NotedRow
      row={row}
      hint={spanned && !row.disabled ? 'the span places it; set start to 0' : undefined}
      off={spanned ? 'a span places it' : 'its anchor places it'}
    />
  );
}

/** The freeze row, whose unset choice says what the voice or group takes from its groups instead. */
const freezeRow: LeafRenderer = (row) => <FreezeRow row={row} />;

function FreezeRow({ row }: { row: LeafContext }) {
  const { x, placed, comp } = useSpec();
  const motion = 'patch' in x && isMotion(x.patch);
  const applicable = useMemo(() => {
    const members = motion ? blendOf(comp, x)?.members : undefined;
    return members
      ?.filter((v) => !isMotion(v.patch))
      .map((v) => v.name)
      .join(', ');
  }, [motion, comp, x]);
  const onlyClear = motion && !applicable;
  const hint = onlyClear
    ? 'Motion already holds its target'
    : applicable
      ? `Applies to ${applicable}`
      : undefined;
  const ownersFreeze = useMemo(() => {
    const cued = placed.handles.get(x.id) ?? placed.groupHandles.get(x.id);
    return cued && placed.mix.timing(cued).ownersFreeze;
  }, [placed, x.id]);
  return (
    <Row row={row} hint={hint}>
      <PropertyControl
        kind="enum"
        name={row.pref.name}
        value={row.value as string}
        disabled={row.disabled || (onlyClear && !x.freeze)}
        options={['none', 'before', 'after', 'both'].map((value) => ({
          disabled: onlyClear && value !== 'none',
          value,
          label:
            value === 'none' && ownersFreeze !== undefined
              ? `inherited from its group (${ownersFreeze})`
              : value,
        }))}
        onChange={(freeze) => row.setValue(freeze)}
      />
    </Row>
  );
}

export interface OptionalNumber {
  placeholder: string | ((spec: Spec) => string);
  hint?: string | ((spec: Spec) => string);
  min?: number;
  step?: number;
  unit?: string;
}

const read = <T,>(v: T | ((spec: Spec) => T), spec: Spec): T =>
  typeof v === 'function' ? (v as (spec: Spec) => T)(spec) : v;

/** A number that may be unset, which blits then defaults: emptied, the field writes undefined. */
function OptionalNumberRow({ row, o }: { row: LeafContext; o: OptionalNumber }) {
  const spec = useSpec();
  const burst = useBurst();
  const value = typeof row.value === 'number' ? row.value : undefined;
  return (
    <Row row={row} hint={o.hint === undefined ? undefined : read(o.hint, spec)}>
      <span className={g.num}>
        <PropertyControl
          kind="number"
          name={row.pref.name}
          value={value}
          placeholder={read(o.placeholder, spec)}
          min={o.min}
          step={o.step}
          unit={o.unit}
          disabled={row.disabled}
          onChange={burst((n: number) =>
            row.setValue(o.min !== undefined && n < o.min ? o.min : n),
          )}
          onClear={() => row.setValue(undefined)}
        />
      </span>
    </Row>
  );
}

export const optionalNumber =
  (o: OptionalNumber): LeafRenderer =>
  (row) => <OptionalNumberRow row={row} o={o} />;

/** An optional number leaf: `undefined` until set. */
export const optional = () => f.custom<number | undefined>('optional-number', undefined);

/**
 * An expression typed as code, committed on Enter or blur as one step, its compile error under it.
 * The label is the row's, and names the input for assistive tech.
 */
export function ExprRow({
  row,
  placeholder,
  error,
  value = typeof row.value === 'string' ? row.value : '',
  onCommit = (code) => row.setValue(code),
  refuse,
}: {
  row: LeafContext;
  placeholder?: string;
  error: string | null;
  value?: string;
  onCommit?(code: string): void;
  /** Turns down a commit, saying why under the field. */
  refuse?: Refuse;
}) {
  return (
    <ExprInput
      label={row.pref.name}
      hideLabel
      placeholder={placeholder}
      value={value}
      error={error}
      onCommit={onCommit}
      refuse={refuse}
      settleOnIdle={false}
    />
  );
}

/** A code row: the leaf's value is the code, blank for none. */
export const exprRow =
  (placeholder: string): LeafRenderer =>
  (row) => <CodeRow row={row} placeholder={placeholder} />;

function CodeRow({ row, placeholder }: { row: LeafContext; placeholder: string }) {
  const spec = useSpec();
  return (
    <Row row={row} wide>
      <ExprRow row={row} placeholder={placeholder} error={errorOf(spec, row.path)?.error ?? null} />
    </Row>
  );
}

/** The ease both fades take, on a row of its own. */
export const fadeEaseRow: LeafRenderer = (row) => (
  <EaseField
    label={row.pref.name}
    description={row.pref.description || undefined}
    value={row.value as Timed['fade']['ease']}
    onChange={(ease) => row.setValue(ease)}
  />
);

/** Removes the voice or group. */
export const deleteRow =
  (label: string): LeafRenderer =>
  () => <DeleteButton label={label} />;

function DeleteButton({ label }: { label: string }) {
  const { x, comp, onDelete } = useSpec();
  const refused = useMemo(
    () => ('patch' in x ? tryDeleteVoice(comp, x.id) : tryDeleteGroup(comp, x.id)).refused,
    [comp, x],
  );
  return (
    <PropertyRow group span layout="inline" label="">
      <Button size="sm" onClick={onDelete} disabled={refused !== null}>
        {label}
      </Button>
      {refused !== null && <span>{refused}</span>}
    </PropertyRow>
  );
}

/** Errors on fields that have no row of their own, in a list. */
export const looseErrorsRow =
  (claimed: (field: string, spec: Spec) => boolean): LeafRenderer =>
  (row) => <LooseErrors claimed={claimed} label={row.pref.name} />;

function LooseErrors({
  claimed,
  label,
}: {
  claimed: (field: string, spec: Spec) => boolean;
  label: string;
}) {
  const spec = useSpec();
  const loose = spec.errors.filter((e) => e.voice === spec.x.id && !claimed(e.field, spec));
  if (loose.length === 0) return null;
  return (
    <div className={g.wide} role="alert">
      <ul className={g.errors} aria-label={label}>
        {loose.map((e) => (
          <li key={e.field}>
            {e.field}: {e.error}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** How many calls of `x`'s expressions failed, and the first message; nothing while none have. */
export const faultsRow: LeafRenderer = () => <XFaults />;

function XFaults() {
  const spec = useSpec();
  const faults = spec.faultsOf(spec.x.id);
  return faults?.count ? (
    <div className={g.wide}>
      <FaultLine faults={faults} />
    </div>
  ) : null;
}

/** How many calls of an expression failed, by throwing or by giving what blits cannot use, and the first message. */
export function FaultLine({ faults }: { faults: Faults | undefined }) {
  if (!faults || faults.count === 0) return null;
  return (
    <p className={g.error} role="status">
      {faults.count} {faults.count === 1 ? 'call' : 'calls'} failed; first: {faults.first}
    </p>
  );
}

/** The rows a voice's and a group's panels share, each described by `doc(member)`. */
export function sharedNodes(doc: (member: string) => string | undefined) {
  const d = (member: string) => doc(member) ?? '';
  return {
    name: f.string('').describe(d('name')),
    start: f
      .number(0)
      .step(10)
      .describe(d('start'))
      .enableIf(when<{ anchored: boolean }>((c) => !c.anchored))
      .render(startRow),
    seek: optional().label('seek').describe(d('seek')),
    // Unset differs from 0: a `rise` with no `over` takes `fade.out` where `fade.in` is unset.
    fadeIn: optional()
      .label('fade in')
      .describe(d('fade'))
      .render(
        optionalNumber({
          placeholder: '0',
          hint: 'emptied, a rise without its own over takes the fade out',
          min: 0,
          step: 10,
        }),
      ),
    fadeOut: f.number(0).step(10).label('fade out').describe(d('fade')),
    fadeEase: f
      .custom<Timed['fade']['ease']>('ease', undefined)
      .label('fade ease')
      .render(fadeEaseRow)
      .describe(d('fade')),
    freeze: f
      .enum('none', ['none', 'before', 'after', 'both'])
      .describe(d('freeze'))
      .render(freezeRow),
  };
}

/** The shared rows' values for `x`. */
export const sharedConfig = (x: Timed) => ({
  name: x.name,
  start: x.start,
  /** A start anchor places it, so blits ignores its `start`. */
  anchored: placesStart(x.anchor),
  rate: x.rate,
  seek: x.seek,
  fadeIn: x.fade.in,
  fadeOut: x.fade.out ?? 0,
  fadeEase: x.fade.ease,
  freeze: x.freeze ?? 'none',
});

/** A shared row edited and written back into `x`; undefined for a row that is not shared. */
export function writtenShared(x: Voice, path: string, value: unknown): Voice | undefined;
export function writtenShared(x: Group, path: string, value: unknown): Group | undefined;
export function writtenShared(x: Timed, path: string, value: unknown): Timed | undefined;
export function writtenShared(x: Timed, path: string, value: unknown): Timed | undefined {
  const n = Number.isFinite(value) ? (value as number) : undefined;
  switch (path) {
    case 'name':
      return { ...x, name: (value as string) || '' };
    case 'start':
      return n === undefined ? x : { ...x, start: n };
    case 'rate':
      return n === undefined ? x : { ...x, rate: n };
    case 'seek':
      return withKey(x, 'seek', n);
    case 'fadeIn':
      if (value === undefined) return { ...x, fade: withKey(x.fade, 'in', undefined) };
      return n === undefined ? x : { ...x, fade: { ...x.fade, in: Math.max(0, n) } };
    case 'fadeOut':
      return n === undefined ? x : { ...x, fade: { ...x.fade, out: Math.max(0, n) } };
    case 'fadeEase':
      return { ...x, fade: withKey(x.fade, 'ease', value as Timed['fade']['ease']) };
    case 'freeze':
      return withKey(x, 'freeze', value === 'none' ? undefined : (value as Timed['freeze']));
    default:
      return undefined;
  }
}
