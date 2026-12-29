import { useMemo } from 'react';
import type { MarkInfo, VoiceInfo } from '../protocol.js';
import type { Samples } from '../store.js';
import { ChannelPlot } from './ChannelPlot.js';
import { ColorStrip } from './ColorStrip.js';
import { voiceHue } from './hue.js';
import { aheadOf, axisOf } from './lanes.js';
import { Plan } from './Plan.js';
import type { Series } from './path.js';

/** A line for each voice's weight on the picked subject, keyed by the voice's id and labeled by its name. */
export function weightSeriesFor(
  weights: ReadonlyMap<number, readonly number[]>,
  voices: readonly VoiceInfo[],
  marks: readonly MarkInfo[] = [],
): Series[] {
  const names = new Map<number, string>();
  for (const m of marks)
    if (m.voice !== null && m.name !== null && !names.has(m.voice)) names.set(m.voice, m.name);
  for (const v of voices) if (v.name !== null) names.set(v.id, v.name);
  return [...weights].map(([id, w]) => ({
    id: String(id),
    label: names.get(id) ?? `#${id}`,
    hue: voiceHue(id),
    values: w,
  }));
}

/** The plan, then the picked subject's channels and the voices' weights on it, on one time axis. */
export function Plots({
  samples,
  drawn,
  voices,
  marks,
  playhead,
  now,
  backward,
  picked,
  mix,
}: {
  samples: Samples;
  drawn: number;
  voices: VoiceInfo[];
  marks: MarkInfo[];
  playhead: number;
  now?: number;
  backward?: true | undefined;
  picked: boolean;
  mix: boolean;
}) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: `drawn` says the samples changed
  const series = useMemo(() => samples.series(), [samples, drawn]);
  const { times, values, colors, weights, panelRead } = series;
  const head = Number.isFinite(playhead) ? playhead : (times[times.length - 1] ?? Number.NaN);
  const range = axisOf(head, picked ? times : [], marks, now, backward);
  const ahead = aheadOf(range, now !== undefined && Number.isFinite(now) ? now : head, backward);
  const plan = mix && (
    <Plan marks={marks} voices={voices} range={range} playhead={head} ahead={ahead} />
  );
  if (!picked)
    return (
      <div className="bp-plots">
        {plan}
        <p className="bp-muted">Pick a subject to plot its channels.</p>
      </div>
    );
  const labelOf = (key: string) => (panelRead.has(key) ? `${key} · read, not shown` : key);
  const weighed = weightSeriesFor(weights, voices, marks);
  return (
    <div className="bp-plots">
      {plan}
      {[...colors].map(([key, c]) => (
        <ColorStrip
          key={key}
          label={labelOf(key)}
          times={times}
          colors={c}
          range={range}
          playhead={head}
        />
      ))}
      {[...values].map(([key, v]) => (
        <ChannelPlot
          key={key}
          label={labelOf(key)}
          times={times}
          range={range}
          playhead={head}
          series={[{ id: key, hue: 0, color: 'var(--wzl-fg)', values: v, thick: true }]}
        />
      ))}
      {weighed.length > 0 && (
        <ChannelPlot
          label="weightOf"
          times={times}
          range={range}
          playhead={head}
          series={weighed}
        />
      )}
    </div>
  );
}
