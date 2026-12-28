import { hexOf } from '@pg/blits/color';
import type { Ease } from '@pg/blits/easing';
import type { ChannelName } from '@pg/blits/kit';
import { type KeyEditorCtx, PropertyControl, PropertyRow } from '@weasel-js/ui';
import { useBurst } from './drafting';
import { EaseField } from './EaseField';
import m from './PatchLive.module.css';

/** The selected key's value as inputs shaped to its channel, and the curve into it. */
export function KeyEditor({
  editor: { key: k, track, commit },
  curve,
}: {
  editor: KeyEditorCtx;
  curve?: {
    value: Ease | undefined;
    inherit: string;
    description: string;
    onChange(value: Ease | undefined): void;
  };
}) {
  const ch = track.label as ChannelName;
  const set = (value: unknown) => commit({ ...k, value });
  const num = (value: number, on: (n: number) => void, name: string) => (
    <KeyNumber key={name} value={value} on={on} name={name} />
  );
  return (
    <div className={m.key}>
      <PropertyRow group label={`${ch} at ${Math.round(k.t)} ms`}>
        <div className={m.values}>
          {ch === 'color' ? (
            <PropertyControl
              kind="color"
              name="color"
              value={hexOf(k.value as number)}
              onChange={(hex) => set(Number.parseInt(hex.slice(1, 7), 16))}
            />
          ) : Array.isArray(k.value) ? (
            (k.value as number[]).map((x, i) =>
              num(
                x,
                (n) => set((k.value as number[]).map((y, j) => (j === i ? n : y))),
                `${ch} ${i}`,
              ),
            )
          ) : (
            num(k.value as number, set, ch)
          )}
        </div>
      </PropertyRow>
      {curve && <EaseField label="curve in" {...curve} />}
    </div>
  );
}

function KeyNumber({ value, on, name }: { value: number; on: (n: number) => void; name: string }) {
  const burst = useBurst();
  return (
    <PropertyControl
      kind="number"
      name={name}
      value={value}
      onChange={burst((n: number) => {
        if (Number.isFinite(n)) on(n);
      })}
    />
  );
}
