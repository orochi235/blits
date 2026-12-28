import type { Placement } from '@msb235/blits';
import { tryBlend, tryVoice } from '@pg/blits/blend';
import { blendOf } from '@pg/blits/blendSpec';
import type { Built } from '@pg/blits/compile';
import { type Composition, type Expr, isStepped, passOf, type Voice } from '@pg/blits/composition';
import type { Faults } from '@pg/blits/expr';
import { withKey } from '@pg/blits/keyed';
import type { FieldError } from '@pg/blits/spec';
import { ControlPanel, f, type LeafRenderer } from '@weasel-js/labkit';
import type { LeafContext } from '@weasel-js/ui';
import { useCallback, useMemo } from 'react';
import { anchorRow } from './AnchorRow';
import s from './App.module.css';
import { blendRow } from './BlendField';
import { docOf } from './docs';
import { useDraft } from './drafting';
import { hintsConfig, hintsGroup, writtenHints } from './HintsFields';
import { marksConfig, marksNodes, writtenMarks } from './MarksFields';
import { ownerRow } from './OwnerField';
import {
  deleteRow,
  exprRow,
  faultsRow,
  looseErrorsRow,
  noted,
  optional,
  optionalNumber,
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

/** What the panel's conditional rows turn on. */
interface Is {
  /** Under a span, which places it. */
  spanned: boolean;
  hasPass: boolean;
  /** Its patch has a `step`, so its own interval and catch-up apply. */
  stepped: boolean;
  /** It has a role, which may be blended. */
  role: boolean;
  /** Its role is a blend, whose signal stands in for its weight. */
  blended: boolean;
}
const is = (test: (i: Is) => boolean) => when<{ is: Is }>((c) => test(c.is));

const doc = (member: string) => docOf(`VoiceSpec.${member}`);
const d = (member: string) => doc(member) ?? '';
const shared = sharedNodes(doc);
/** Errors on fields that have no row of their own, shown in a list at the top. */
/** Errors on fields with a plain row, by the row's path; the rest are listed loose. */
const ROWED = { name: 'name', start: 'start', loop: 'repeat', role: 'role', from: 'fromCurrent' };
const ELSEWHERE = new Set([
  'target',
  'stagger',
  'weight',
  'owner',
  'blend',
  'patch',
  'stops',
  'writes',
  'opts',
  'at',
  'state',
  'step',
]);
const claimed = (field: string) =>
  Object.hasOwn(ROWED, field) ||
  ELSEWHERE.has(field) ||
  field.startsWith('wave.') ||
  field.startsWith('opts.');

function FromCurrentNote({ row }: { row: LeafContext }) {
  const { refusal } = useSpec();
  const why = useMemo(() => refusal('fromCurrent', true) ?? undefined, [refusal]);
  return noted(undefined, why)(row);
}

function passNote(off: string): LeafRenderer {
  return (row) => <PassNote row={row} off={off} />;
}

function PassNote({ row, off }: { row: LeafContext; off: string }) {
  return noted(
    undefined,
    passOf(useSpec().x) === undefined ? 'this patch has no pass to repeat' : off,
  )(row);
}

const schemaOf = (spanned: boolean) =>
  specSchema({
    name: shared.name,
    errors: f.label('voice errors').render(looseErrorsRow(claimed)),
    start: shared.start
      .section('timing')
      .enableIf(
        when<{ is: Is; anchored: boolean; start: number }>((c) =>
          c.is.spanned ? c.start !== 0 : !c.anchored,
        ),
      ),
    // A voice plays backward below 0.
    rate: f
      .number(1)
      .range(spanned ? 0 : -4, 4)
      .step(0.05)
      .describe(d('rate'))
      .section('timing'),
    // Under a span, offered only to clear: a span fits a voice that ends.
    repeat: f
      .boolean(true)
      .describe(d('loop'))
      .section('timing')
      .enableIf(
        when<{ is: Is; repeat: boolean }>((c) => c.is.hasPass && (!c.is.spanned || c.repeat)),
      )
      .render(passNote('a span needs it to end')),
    passes: f
      .number(1)
      .step(1)
      .describe(d('loop'))
      .section('timing')
      .enableIf(when<{ is: Is; repeat: boolean }>((c) => c.is.hasPass && !c.repeat))
      .render(passNote('it repeats for good; this count comes back with repeat off')),
    seek: shared.seek.section('timing').render(
      optionalNumber({
        placeholder: ({ x }) => (x.rate < 0 ? 'its end' : '0'),
        hint: ({ x }) => `voice ms it starts at${x.rate < 0 ? ', playing back to 0' : ''}`,
        step: 10,
      }),
    ),
    stepMs: optional()
      .label('stepMs')
      .describe(d('stepMs'))
      .section('timing')
      .showIf(is((i) => i.stepped))
      .render(
        optionalNumber({
          placeholder: "the mix's",
          hint: 'its own step interval; 0 steps by the frame',
          min: 0,
          step: 1,
        }),
      ),
    catchUp: f
      .enum('exact', [
        { value: 'exact', label: 'exact (default)' },
        { value: 'fresh', label: 'fresh' },
      ])
      .label('catchUp')
      .describe(d('catchUp'))
      .section('timing')
      .showIf(is((i) => i.stepped))
      .render(noted('from its origin, or from first sight')),
    fadeIn: shared.fadeIn.section('fade'),
    fadeOut: shared.fadeOut.section('fade'),
    fadeEase: shared.fadeEase.section('fade'),
    freeze: shared.freeze.section('blending'),
    role: f.string('').describe(d('role')).section('blending'),
    // Offered only to clear on another patch, which blits refuses it on.
    fromCurrent: f
      .boolean(false)
      .label("from: 'current'")
      .describe(d('from'))
      .section('blending')
      .enableIf(when<{ fromFault: string | null }>((c) => c.fromFault === null))
      .render((row) => <FromCurrentNote row={row} />),
    blend: f
      .custom<Expr | undefined>('blend', undefined)
      .label('blend')
      .describe(docOf('Mix.blend') ?? '')
      .section('blending')
      .showIf(is((i) => i.role))
      .render(blendRow),
    weight: f
      .custom<number | Expr>('weight', 1)
      .label('weight')
      .describe(d('weight'))
      .section('blending')
      .showIf(is((i) => !i.blended))
      .render(weightRow),
    stagger: f
      .string('')
      .describe(d('stagger'))
      .section('subjects')
      .render(exprRow('(s) => s.col * 80')),
    target: f
      .string('')
      .describe(d('target'))
      .section('subjects')
      .render(exprRow('(s) => s.row === 0')),
    faults: f.label('faults').section('subjects').render(faultsRow),
    owner: f.string('').describe(d('owner')).section('placement').render(ownerRow),
    anchor: f
      .custom<Placement | undefined>('anchor', undefined)
      .label('anchor')
      .describe(d('anchor'))
      .section('placement')
      .render(anchorRow),
    hints: hintsGroup(is((i) => i.spanned)).section('placement'),
    ...Object.fromEntries(
      Object.entries(marksNodes(true, doc)).map(([k, n]) => [k, n.section('tags and marks')]),
    ),
    delete: f
      .action(() => {})
      .label('delete voice')
      .section('tags and marks')
      .render(deleteRow('delete voice')),
  });

export const SCHEMA = schemaOf(false);
const SPANNED_SCHEMA = schemaOf(true);

/** Each voice's last pass count by id, which Repeat on overwrites and Repeat off brings back. */
type Kept = ReadonlyMap<string, number>;

/** The panel's values for `v`; while it repeats, its passes are the count it had before. */
export function configOf(v: Voice, comp: Composition, spanned: boolean, kept: Kept) {
  return {
    ...sharedConfig(v),
    repeat: v.loop === true,
    passes: typeof v.loop === 'number' ? v.loop : (kept.get(v.id) ?? 1),
    stepMs: v.stepMs,
    catchUp: v.catchUp ?? 'exact',
    role: v.role ?? '',
    fromCurrent: v.from === 'current',
    fromFault: v.from === 'current' ? null : tryVoice(comp, { ...v, from: 'current' }).refused,
    weight: v.weight,
    stagger: v.stagger?.code ?? '',
    target: v.target?.code ?? '',
    owner: v.owner ?? '',
    anchor: v.anchor,
    hints: hintsConfig(v.hints),
    ...marksConfig(v),
    is: {
      spanned,
      hasPass: passOf(v) !== undefined,
      stepped: isStepped(v.patch),
      role: v.role !== undefined,
      blended: blendOf(comp, v) !== undefined,
    } satisfies Is,
  };
}

const code = (text: unknown): Expr | undefined =>
  typeof text === 'string' && text.trim() !== '' ? { code: text } : undefined;

/** Remembers `v`'s pass count in `kept` before Repeat on overwrites it. */
export function keep(kept: Map<string, number>, v: Voice, path: string, value: unknown): void {
  if (path === 'repeat' && value && typeof v.loop === 'number') kept.set(v.id, v.loop);
}

/** One edited row, written back into the voice it came from. */
export function written(v: Voice, path: string, value: unknown, kept: Kept): Voice {
  const shared = writtenShared(v, path, value) ?? writtenMarks(v, path, value);
  if (shared) return shared;
  if (path.startsWith('hints.'))
    return withKey(v, 'hints', writtenHints(v.hints, path.slice('hints.'.length), value));
  switch (path) {
    case 'repeat':
      if (value) return { ...v, loop: true };
      return { ...v, loop: typeof v.loop === 'number' ? v.loop : (kept.get(v.id) ?? 1) };
    case 'passes':
      return Number.isFinite(value) ? { ...v, loop: Math.max(1, Math.round(value as number)) } : v;
    case 'stepMs': {
      const ms = value as number | undefined;
      return withKey(v, 'stepMs', ms !== undefined && ms >= 0 ? ms : undefined);
    }
    case 'catchUp':
      return withKey(v, 'catchUp', value === 'fresh' ? ('fresh' as const) : undefined);
    case 'role':
      return withKey(v, 'role', (value as string) || undefined);
    case 'fromCurrent':
      return withKey(v, 'from', value ? ('current' as const) : undefined);
    case 'weight':
      return { ...v, weight: value as number | Expr };
    case 'stagger':
      return withKey(v, 'stagger', code(value));
    case 'target':
      return withKey(v, 'target', code(value));
    case 'anchor':
      return withKey(v, 'anchor', value as Placement | undefined);
    default:
      return v;
  }
}

export interface VoicePanelProps {
  voice: Voice;
  keptPasses: Map<string, number>;
  comp: Composition;
  /** Under a span, which places it: no start of its own, and hints for the span's fit. */
  spanned: boolean;
  /** The build of `comp` that places the score. */
  placed: Built;
  onJoin(owner: string | null): void;
  /** Blends the voice's role by a signal, or unblends it. */
  onBlend(by: Expr | undefined): void;
  errors: FieldError[];
  faults: Faults | undefined;
  blendMembers: ReadonlyMap<string, readonly string[]>;
  blendFaults: ReadonlyMap<string, Faults>;
  onChange(v: Voice): void;
  onDelete(): void;
}

export function VoicePanel(p: VoicePanelProps) {
  const { voice: v, comp, spanned } = p;
  const kept = p.keptPasses;
  const write = (path: string, value: unknown) => {
    if (path === 'owner') p.onJoin((value as string) || null);
    else if (path === 'blend') p.onBlend(value as Expr | undefined);
    else {
      keep(kept, v, path, value);
      const next =
        spanned && path === 'start'
          ? 0
          : spanned && path === 'rate'
            ? Math.max(0, value as number)
            : value;
      p.onChange(written(v, path, next, kept));
    }
  };
  const refusal = useCallback(
    (path: string, value: unknown) =>
      path === 'blend'
        ? v.role === undefined
          ? null
          : tryBlend(comp, v.role, value as Expr | undefined).refused
        : tryVoice(comp, written(v, path, value, kept)).refused,
    [comp, v, kept],
  );
  const draft = useDraft(write);
  const config = useMemo(() => configOf(v, comp, spanned, kept), [v, comp, spanned, kept]);
  return (
    <section className={s.panel} aria-label={`voice ${v.name}`}>
      <SpecProvider
        value={{
          x: v,
          comp,
          spanned,
          placed: p.placed,
          refusal,
          errors: p.errors,
          faultsOf: (key) => (key === v.id ? p.faults : undefined),
          blendMembers: p.blendMembers,
          blendFaults: p.blendFaults,
          onDelete: p.onDelete,
        }}
      >
        <ControlPanel
          title={`voice · ${v.name}`}
          schema={spanned ? SPANNED_SCHEMA : SCHEMA}
          config={config}
          setConfig={write}
          draftConfig={draft}
          errors={rowErrors(p.errors, v.id, ROWED)}
        />
      </SpecProvider>
    </section>
  );
}
