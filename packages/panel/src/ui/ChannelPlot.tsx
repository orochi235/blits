import { modelToPlot, Plot2D } from '@weasel-js/ui';
import { type PointerEvent, useCallback, useId, useLayoutEffect, useRef, useState } from 'react';
import { hueColor } from './hue.js';
import { hugeTick, inSpan, insetRange, pathOf, rangeOf, type Series, timeSpan } from './path.js';

export interface ChannelPlotProps {
  label: string;
  times: readonly number[];
  series: readonly Series[];
  playhead: number;
  /** The span of time drawn; the samples' own span otherwise. */
  range?: readonly [number, number];
  width?: number;
  height?: number;
}

const LABEL_ROOM = 8; // px kept clear above and below the data so edge tick labels fit

// Carried with the component, so it draws the same in a page, a shadow root, or an app's tree.
const CSS = `
.bp-plot { margin: 0; display: grid; gap: 2px; font-variant-numeric: tabular-nums; }
.bp-plot .bp-plot-surface { touch-action: pan-y; margin-block-end: calc(var(--wzl-font-size-xs) + 6px); }
.bp-plot-label { font-family: var(--wzl-font-ui); font-size: var(--wzl-font-size-xs); color: var(--wzl-fg-muted); }
.bp-plot-thin, .bp-plot-thick { fill: none; stroke-linejoin: round; stroke-linecap: round; }
.bp-plot-thin { stroke-width: 1; opacity: 0.65; }
.bp-plot-thick { stroke-width: 2.5; }
.bp-plot-playhead { stroke: var(--wzl-danger); stroke-width: 1; pointer-events: none; }
`;

/**
 * Values over time, one line per series, with a playhead: the plot the playground's inspector
 * and the panel both draw.
 */
export function ChannelPlot({
  label,
  times,
  series,
  playhead,
  range: span,
  width = 320,
  height = 90,
}: ChannelPlotProps) {
  const clip = `bp-clip${useId().replace(/[^\w-]/g, '')}`;
  const [xMin, xMax] = timeSpan(times, span);
  const { range: values, unit } = rangeOf(series, { times, span: [xMin, xMax] });
  const [yMin, yMax] = insetRange(values, LABEL_ROOM, height);
  const range = { xMin, xMax, yMin, yMax };
  const size = { width, height };
  const x = (t: number) => modelToPlot({ x: t, y: yMin }, range, size).x;
  const y = (v: number) => modelToPlot({ x: xMin, y: v / unit }, range, size).y;
  const px = inSpan(playhead, [xMin, xMax]) ? x(playhead) : null;
  // The series whose strokes are under the pointer. The browser shows the title of the topmost alone,
  // so each of them is titled with all their names.
  const [under, setUnder] = useState<readonly string[]>([]);
  const group = useRef<SVGGElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const hitTest = useCallback(() => {
    const el = group.current;
    const at = pointer.current;
    if (el === null || at === null) return;
    const root = el.getRootNode() as Document | ShadowRoot;
    const hit = root.elementsFromPoint(at.x, at.y);
    const ids = series
      .filter((_, i) => hit.includes(el.children[i] as Element))
      .map((ser) => ser.id);
    setUnder((was) =>
      was.length === ids.length && was.every((id, i) => id === ids[i]) ? was : ids,
    );
  }, [series]);
  const point = (e: PointerEvent<SVGGElement>) => {
    pointer.current = { x: e.clientX, y: e.clientY };
    hitTest();
  };
  const leave = () => {
    pointer.current = null;
    setUnder([]);
  };
  // The browser can hit-test the new strokes only after their geometry reaches the DOM.
  // biome-ignore lint/correctness/useExhaustiveDependencies: all inputs that can redraw the strokes
  useLayoutEffect(hitTest, [hitTest, times, width, height, xMin, xMax, yMin, yMax, unit]);
  const nameOf = (ser: Series) => ser.label ?? ser.id;
  const together = series
    .filter((ser) => under.includes(ser.id))
    .map(nameOf)
    .join('\n');
  return (
    <figure className="bp-plot">
      <style>{CSS}</style>
      <figcaption className="bp-plot-label">{label}</figcaption>
      <Plot2D
        width={width}
        height={height}
        xRange={[xMin, xMax]}
        yRange={[yMin, yMax]}
        className="bp-plot-surface"
        axes={false}
        xTicks={{ labels: 'outside' }}
        yTicks={unit === 1 ? { labels: 'inside' } : { labels: 'inside', format: hugeTick }}
        aria-label={label}
      >
        <defs>
          <clipPath id={clip}>
            <rect width={width} height={height} />
          </clipPath>
        </defs>
        {/* The surface lets ticks and labels overflow it; samples outside `range` must not. */}
        <g
          clipPath={`url(#${clip})`}
          onPointerEnter={point}
          onPointerMove={point}
          onPointerLeave={leave}
        >
          <rect width={width} height={height} fill="transparent" pointerEvents="all" />
          <g ref={group}>
            {series.map((ser) => (
              <path
                key={ser.id}
                className={ser.thick ? 'bp-plot-thick' : 'bp-plot-thin'}
                d={pathOf(times, ser.values, x, y)}
                stroke={ser.color ?? hueColor(ser.hue)}
              >
                <title>{under.includes(ser.id) ? together : nameOf(ser)}</title>
              </path>
            ))}
          </g>
        </g>
        {px !== null && <line className="bp-plot-playhead" x1={px} x2={px} y1={0} y2={height} />}
      </Plot2D>
    </figure>
  );
}
