import type { Ease } from '@pg/blits/easing';
import { toBlits, toWeasel } from '@pg/blits/easing';
import { EasingPicker, PropertyControl, PropertyRow } from '@weasel-js/ui';
import { useBurst } from './drafting';
import m from './PatchLive.module.css';

type Steps = Extract<Ease, { steps: number }>;
type Jump = NonNullable<Steps['jump']>;

const JUMPS: { value: Jump; label: string }[] = [
  { value: 'end', label: 'jump at end' },
  { value: 'start', label: 'jump at start' },
  { value: 'none', label: 'no endpoint jumps' },
  { value: 'both', label: 'jump at both ends' },
];

const isSteps = (e: Ease | undefined): e is Steps =>
  typeof e === 'object' && e !== null && e.steps !== undefined;

/** A blits ease in a word or two, for a cell too small for the curve. */
export function easeName(e: Ease | undefined): string {
  if (e === undefined) return 'linear';
  if (typeof e === 'string') return e;
  return isSteps(e) ? `${e.steps} steps` : e.bezier !== undefined ? 'bezier' : 'linear points';
}

export interface EaseFieldProps {
  label: string;
  /** Undefined leaves blits' default for the field. */
  value: Ease | undefined;
  onChange(e: Ease | undefined): void;
  /** What an unset value follows instead, offered as a toggle rather than shown as linear. */
  inherit?: string;
  /** The row's help text, such as the blits doc comment of the field it writes. */
  description?: string;
  /** The runtime curve an unset value uses when there is no inheritance toggle. */
  defaultEase?: Ease;
}

/** Any blits ease as data, on one property row: a curve through weasel's picker, or a count of steps. */
export function EaseField({
  label,
  value,
  onChange,
  inherit,
  description,
  defaultEase,
}: EaseFieldProps) {
  const burst = useBurst();
  const steps = isSteps(value) ? value : undefined;
  const minimumSteps = steps?.jump === 'none' ? 2 : 1;
  const inherited = inherit !== undefined && value === undefined;
  return (
    <PropertyRow group span label={label} description={description}>
      <div className={m.ease}>
        {inherit !== undefined && (
          <PropertyControl
            kind="boolean"
            control="toggle"
            name={`same as ${inherit}`}
            value={inherited}
            onChange={(on) => onChange(on ? undefined : 'linear')}
          />
        )}
        {!inherited && (
          <PropertyControl
            kind="boolean"
            control="toggle"
            name="steps"
            value={steps !== undefined}
            onChange={(on) => onChange(on ? { steps: 4, jump: 'end' } : 'linear')}
          />
        )}
        {!inherited &&
          (steps ? (
            <>
              <PropertyControl
                kind="number"
                name={`${label} steps`}
                className={m.count}
                min={minimumSteps}
                step={1}
                value={steps.steps}
                onChange={burst((n: number) => {
                  if (Number.isInteger(n) && n >= minimumSteps) onChange({ ...steps, steps: n });
                })}
              />
              <PropertyControl
                kind="enum"
                name={`${label} jump`}
                value={steps.jump ?? 'end'}
                options={JUMPS}
                onChange={(jump) =>
                  onChange({
                    steps: jump === 'none' ? Math.max(2, steps.steps) : steps.steps,
                    jump,
                  })
                }
              />
            </>
          ) : (
            <span className={m.curve}>
              <EasingPicker
                value={toWeasel(value ?? defaultEase)}
                onChange={(next) => {
                  const e = toBlits(next);
                  // null: a curve with no bezier form, which blits cannot hold as data.
                  if (e !== null) onChange(e ?? 'linear');
                }}
              />
            </span>
          ))}
      </div>
    </PropertyRow>
  );
}
