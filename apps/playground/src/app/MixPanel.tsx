import { type Composition, MIN_STEP_MS, type MixSettings } from '@pg/blits/composition';
import { FRAME } from '@pg/blits/frame';
import { withKey } from '@pg/blits/keyed';
import { ControlPanel, f, resolveConfigSchema } from '@weasel-js/labkit';
import { useEffect, useRef, useState } from 'react';
import s from './App.module.css';
import { docOf } from './docs';
import { useDraft } from './drafting';

/** What maxDt turns on at, having no value of its own until one is typed. */
const MAX_DT = 50;
const FRAME_MS = Math.round(FRAME * 100) / 100;

const SCHEMA = resolveConfigSchema(
  f.schema({
    step: f
      .boolean(true)

      .label('fixed step')
      .describe(docOf('MixOptions.stepMs') ?? ''),
    stepMs: f
      .number(FRAME_MS)
      .label('step every')
      .input()
      .suffix('ms')
      .describe(docOf('MixOptions.stepMs') ?? '')
      .enableIf((c) => c.step === true),
    capped: f
      .boolean(false)

      .label('cap dt')
      .describe(docOf('MixOptions.maxDt') ?? ''),
    maxDt: f
      .number(MAX_DT)
      .label('maxDt')
      .suffix('ms')
      .describe(docOf('MixOptions.maxDt') ?? '')
      .enableIf((c) => c.capped === true),
    reduce: f
      .boolean(false)

      .label('reduced motion')
      .describe(docOf('MixOptions.reduce') ?? ''),
    lanes: f
      .boolean(true)

      .label('lanes')
      .describe(docOf('MixOptions.lanes') ?? ''),
  }),
);

/** The `MixOptions` a composition sets for every mix it plays in. */
export function MixPanel({
  comp,
  onChange,
}: {
  comp: Composition;
  onChange(c: Composition): void;
}) {
  const [stepError, setStepError] = useState(false);
  const m = comp.mix ?? {};
  const stepMs = useRef<number | undefined>(undefined);
  const maxDt = useRef(MAX_DT);
  useEffect(() => {
    if (typeof m.stepMs === 'number' && m.stepMs > 0) stepMs.current = m.stepMs;
    if (m.maxDt !== undefined && m.maxDt > 0) maxDt.current = m.maxDt;
  }, [m.stepMs, m.maxDt]);
  const set = <K extends keyof MixSettings>(key: K, value: MixSettings[K] | undefined) => {
    const next = withKey(m, key, value);
    onChange(withKey(comp, 'mix', Object.keys(next).length > 0 ? next : undefined));
  };
  const positive = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v > 0;
  const config = {
    step: m.stepMs !== 'off',
    stepMs: typeof m.stepMs === 'number' ? m.stepMs : (stepMs.current ?? FRAME_MS),
    capped: m.maxDt !== undefined,
    maxDt: m.maxDt ?? maxDt.current,
    reduce: m.reduce === true,
    lanes: m.lanes !== false,
  };
  const write = (path: string, value: unknown) => {
    switch (path) {
      case 'step':
        return set('stepMs', value ? stepMs.current : 'off');
      case 'stepMs':
        if (typeof value !== 'number' || !Number.isFinite(value) || value < MIN_STEP_MS) {
          setStepError(true);
          return;
        }
        setStepError(false);
        return set('stepMs', value);
      case 'capped':
        return set('maxDt', value ? maxDt.current : undefined);
      case 'maxDt':
        return positive(value) && set('maxDt', value as number);
      case 'reduce':
        return set('reduce', value === true || undefined);
      case 'lanes':
        return set('lanes', value ? undefined : false);
    }
  };
  const draft = useDraft(write);
  return (
    <section className={s.panel} aria-label="mix">
      <ControlPanel
        title="mix"
        collapsible
        schema={SCHEMA}
        config={config}
        setConfig={write}
        draftConfig={draft}
      />
      {stepError && config.step && (
        <p role="alert">Fixed steps must be at least {MIN_STEP_MS} ms.</p>
      )}
    </section>
  );
}
