import { FIT_PRESETS, type FitStep } from '@pg/blits/composition';
import { sameFit } from '@pg/blits/fit';
import { CodePane } from '@pg/widgets/CodePane';
import { Glyph } from '@pg/widgets/Glyph';
import type { LeafRenderer } from '@weasel-js/labkit';
import {
  Button,
  CLOSE_BUTTON_PROPS,
  type LeafContext,
  MenuButton,
  PropertyControl,
} from '@weasel-js/ui';
import { useLayoutEffect, useRef, useState } from 'react';
import { useBurst } from './drafting';
import g from './Group.module.css';
import { errorOf, FaultLine, Row, useSpec } from './SpecFields';

type Kind = FitStep['kind'];
const KINDS: readonly Kind[] = ['condense', 'shed', 'overrun', 'conclude', 'code'];
const PRESETS = Object.keys(FIT_PRESETS) as (keyof typeof FIT_PRESETS)[];
/** The preset menu's entry for an unset fit, which plays blits' own default. */
const BLITS = 'blits default';
/** The preset menu's entry for steps no preset matches; never chosen. */
const CUSTOM = 'custom';
const PRESET_OPTIONS = [
  { value: CUSTOM, label: CUSTOM, disabled: true },
  { value: BLITS, label: BLITS },
  ...PRESETS.map((p) => ({
    value: p,
    label: `${p}: ${FIT_PRESETS[p].map((x) => x.kind).join(', ')}`,
  })),
];
const ADDS = KINDS.map((k) => ({ value: k, label: k }));

const fresh = (kind: Kind): FitStep =>
  kind === 'code' ? { kind, code: '(span, kids, plan) => plan' } : { kind };

/** `keys`, one for each of `n` steps: those past the end dropped, and any step past them given one of its own. */
function keysFor(keys: readonly number[], n: number): number[] {
  const out = keys.slice(0, n);
  for (let next = Math.max(-1, ...keys) + 1; out.length < n; next++) out.push(next);
  return out;
}

/** A span's fit as a list of blits' fit steps, run in order: `pipe(...)`. Undefined plays blits' default. */
export const fitRow: LeafRenderer = (row) => <FitRow row={row} />;

function FitRow({ row }: { row: LeafContext }) {
  const spec = useSpec();
  const burst = useBurst();
  const steps = row.value as FitStep[] | undefined;
  const onChange = (next: FitStep[] | undefined) => row.setValue(next);
  // Adding to an unset fit starts from the default it was playing.
  const list: FitStep[] = steps ?? [...FIT_PRESETS.default];
  const preset =
    steps === undefined ? BLITS : (PRESETS.find((p) => sameFit(FIT_PRESETS[p], steps)) ?? CUSTOM);
  // Steps may repeat and hold no id, so each is known by a key kept here, which moves with it. A list from
  // elsewhere, such as an undo, keeps the keys by place.
  const [kept, setKeys] = useState<readonly number[]>([]);
  const keys = keysFor(kept, list.length);
  const drawn = useRef<HTMLOListElement>(null);
  const moved = useRef<{ to: number; by: 'up' | 'down' } | null>(null);
  // At either end the button that moved a step there turns off, and focus goes to the step's other one.
  useLayoutEffect(() => {
    if (!moved.current) return;
    const { to, by } = moved.current;
    moved.current = null;
    const button = (name: string) =>
      drawn.current?.children[to]?.querySelector<HTMLButtonElement>(`[aria-label="move ${name}"]`);
    const pressed = button(by);
    (pressed?.disabled ? button(by === 'up' ? 'down' : 'up') : pressed)?.focus();
  });
  const put = (i: number, step: FitStep) => onChange(list.map((x, j) => (j === i ? step : x)));
  const move = (i: number, by: -1 | 1) => {
    const next = [...list];
    [next[i], next[i + by]] = [next[i + by] as FitStep, next[i] as FitStep];
    const order = [...keys];
    [order[i], order[i + by]] = [order[i + by] as number, order[i] as number];
    moved.current = { to: i + by, by: by < 0 ? 'up' : 'down' };
    setKeys(order);
    onChange(next);
  };
  const remove = (i: number) => {
    setKeys(keys.filter((_, j) => j !== i));
    onChange(list.filter((_, j) => j !== i));
  };
  return (
    <Row row={row} wide hint={steps === undefined ? 'condense, then shed' : undefined}>
      <div className={g.actions}>
        <span className={g.fill}>
          <PropertyControl
            kind="enum"
            name="fit preset"
            value={preset}
            options={PRESET_OPTIONS}
            onChange={(p) =>
              onChange(p === BLITS ? undefined : [...FIT_PRESETS[p as keyof typeof FIT_PRESETS]])
            }
          />
        </span>
        <MenuButton
          label="add step…"
          aria-label="add a fit step"
          items={ADDS}
          onAction={(k) => onChange([...list, fresh(k)])}
        />
      </div>
      {steps !== undefined && (
        <ol ref={drawn} className={g.steps}>
          {list.map((step, i) => {
            const error = errorOf(spec, `span.fit.${i}`);
            return (
              <li key={keys[i]} className={g.step}>
                <div className={g.actions}>
                  <span className={g.kind}>{step.kind}</span>
                  {step.kind === 'overrun' && (
                    <span
                      className={g.cap}
                      title="up to this many times its budget; empty for no limit"
                    >
                      cap
                      <PropertyControl
                        kind="number"
                        name="cap"
                        min={1}
                        step={0.1}
                        placeholder="none"
                        value={step.cap}
                        onChange={burst((n: number) =>
                          put(i, n > 0 ? { kind: 'overrun', cap: n } : { kind: 'overrun' }),
                        )}
                        onClear={() => put(i, { kind: 'overrun' })}
                      />
                    </span>
                  )}
                  <span className={g.end}>
                    <Button
                      size="sm"
                      variant="ghost"
                      iconOnly
                      aria-label="move up"
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                    >
                      <Glyph name="ui:arrowUp" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      iconOnly
                      aria-label="move down"
                      disabled={i === list.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      <Glyph name="ui:arrowDown" />
                    </Button>
                    <Button
                      {...CLOSE_BUTTON_PROPS}
                      aria-label={`remove ${step.kind}`}
                      onClick={() => remove(i)}
                    />
                  </span>
                </div>
                {step.kind === 'code' && (
                  <>
                    <CodePane
                      label="(span, kids, plan) => plan"
                      rows={3}
                      value={step.code}
                      error={error?.error ?? null}
                      errorLine={error?.line ?? null}
                      onCommit={(code) => put(i, { kind: 'code', code })}
                    />
                    <FaultLine faults={spec.fitFaults?.get(i)} />
                  </>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </Row>
  );
}
