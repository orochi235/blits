import type { ReactNode } from 'react';
import { tint } from './ink';
import { rows, type Switch } from './ledger-rows';
import type { Frame } from './scene';

export function Ledger<I, O>({
  frame,
  channels,
  focus,
  format,
  toggles,
}: {
  frame: Frame<I, O>;
  channels: readonly string[];
  focus: number;
  format?: Partial<Record<string, (v: unknown) => ReactNode>>;
  toggles?: readonly Switch[];
}) {
  const show = (key: string, value: Record<string, unknown>): ReactNode => {
    const v = Object.hasOwn(value, key) ? value[key] : undefined;
    if (v === undefined) return fmt(v);
    const f = format && Object.hasOwn(format, key) ? format[key] : undefined;
    if (f) return f(v);
    return fmt(v);
  };
  const pose = (frame.poses[focus] ?? {}) as Record<string, unknown>;
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: makes the scroll container keyboard-accessible even without row controls.
    <section className="ledger-scroll" aria-label="Voice ledger" tabIndex={0}>
      <table className="ledger">
        <thead>
          <tr>
            <th scope="col">Voice</th>
            <th scope="col" className="num">
              Weight
            </th>
            {channels.map((c) => (
              <th key={c} scope="col" className="num">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows(frame.voices, toggles).map(({ key, i, name, color, toggle }) => {
            const v = i < 0 ? undefined : frame.voices[i];
            const h = i < 0 ? undefined : frame.handles[i];
            const alone = (i < 0 ? {} : (frame.alone[i] ?? {})) as Record<string, unknown>;
            const off = toggle !== undefined && !toggle.on;
            return (
              <tr key={key} className={off || h?.state === 'done' ? 'gone' : undefined}>
                <th scope="row">
                  {toggle ? (
                    <label className="ledger-toggle">
                      <input
                        type="checkbox"
                        checked={toggle.on}
                        onChange={(e) => toggle.set(e.target.checked)}
                      />
                      <span className="swatch" style={tint('--swatch', color)} />
                      {name}
                    </label>
                  ) : (
                    <>
                      <span className="swatch" style={tint('--swatch', color)} />
                      {name}
                    </>
                  )}
                </th>
                <td className="num">
                  {frame.weights[i] === undefined ? '' : fmt(frame.weights[i] * (frame.fade ?? 1))}
                </td>
                {channels.map((c) => (
                  <td key={c} className="num">
                    {v ? show(c, alone) : ''}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Folded</th>
            <td className="num" />
            {channels.map((c) => (
              <td key={c} className="num">
                {show(c, pose)}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </section>
  );
}

export function fmt(v: unknown): string {
  if (typeof v === 'number') return v.toFixed(3);
  if (Array.isArray(v)) return v.map((x) => fmt(x)).join(', ');
  if (v === undefined) return '—';
  return String(v);
}
