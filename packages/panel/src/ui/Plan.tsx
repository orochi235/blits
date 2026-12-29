import { useMemo } from 'react';
import type { MarkInfo, VoiceInfo } from '../protocol.js';
import { hueColor, voiceHue } from './hue.js';
import { aheadOf, hasBar, type Lane, lanesIn, lanesOf, type Span } from './lanes.js';
import { labelSegments, usePlanWidths } from './plan-widths.js';
import { clockText } from './time.js';

const LANE = 30;
const BAR_STEP = 8;
/** An arrow's height, short of `BAR_STEP` so the arrows of neighboring rows stay apart. */
const ARROW = 7;
const MAX_LANES = 12;

const CSS = `
.bp-plan { margin: 0 0 8px; display: grid; gap: 2px; font-variant-numeric: tabular-nums; }
.bp-plan > figcaption { font-family: var(--wzl-font-ui); font-size: var(--wzl-font-size-xs); color: var(--wzl-fg-muted); }
.bp-plan svg { display: block; overflow: visible; }
.bp-plan-text { font-family: var(--wzl-font-ui); font-size: 9px; fill: var(--wzl-fg-muted); }
.bp-plan-name { font-family: var(--wzl-font-ui); font-size: 10px; fill: var(--wzl-fg); }
.bp-plan-ahead { fill: var(--wzl-fg); opacity: 0.05; }
.bp-plan-bar { opacity: 0.4; }
.bp-plan-tick { stroke-width: 1.5; }
.bp-plan-said { stroke: var(--wzl-fg-muted); stroke-dasharray: 3 3; stroke-width: 1; }
.bp-plan-playhead { stroke: var(--wzl-danger); stroke-width: 1; pointer-events: none; }
`;

export interface PlanProps {
  marks: readonly MarkInfo[];
  voices: readonly VoiceInfo[];
  range: readonly [number, number];
  playhead: number;
  ahead?: readonly [number, number] | null;
  width?: number;
}

/**
 * The plan on the plots' time axis: a lane per track, each of its voices a bar from its start to
 * its end, an arrow where no end is known, a tick at each mark, and what the host announced across
 * them all. A voice with no track has a lane of its own.
 */
export function Plan({ marks, voices, range, playhead, ahead = aheadOf(range, playhead), width = 320 }: PlanProps) {
  const [xMin, xMax] = range;
  const { lanes: all, announced: told } = lanesOf(marks, voices);
  const lanes = lanesIn(all, range);
  const announced = told.filter((m) => m.at >= xMin && m.at <= xMax);
  let bottom = 0;
  const shown = lanes.slice(0, MAX_LANES).map((lane) => {
    const ends: number[] = [];
    const bars: { span: Span; row: number }[] = [];
    for (const span of lane.spans) {
      if (!hasBar(span, xMin, xMax)) continue;
      const same = ends.findIndex((end) => end <= span.from);
      const row = same === -1 ? ends.length : same;
      ends[row] = span.to;
      bars.push({ span, row });
    }
    const y = bottom;
    const height = LANE + Math.max(0, ends.length - 1) * BAR_STEP;
    bottom += height;
    return { lane, bars, y, height };
  });
  const x = (t: number) => ((Math.min(xMax, Math.max(xMin, t)) - xMin) / (xMax - xMin)) * width;
  const widths = usePlanWidths();
  const tickWidth = (text: string) => widths.width('tick', text);
  const laneWidth = (text: string) => widths.width('lane', text);
  const said = ticksFor(announced, x, width, 6, tickWidth);
  const empty = shown.length === 0 && announced.length === 0;
  const height = Math.max(LANE, bottom + (announced.length > 0 ? LANE : 0));
  const head = Number.isFinite(playhead) ? x(playhead) : null;
  const duration = ahead === null ? 0 : ahead[1] - ahead[0];
  return (
    <figure className="bp-plan" aria-label="plan">
      <style>{CSS}</style>
      <figcaption className="bp-plot-label">
        plan{duration > 0 ? `, ${clockText(duration)} ahead` : ''}
        {lanes.length > shown.length && ` · ${lanes.length - shown.length} more lanes`}
      </figcaption>
      <svg width={width} height={height} role="img" aria-label="plan" direction="ltr">
        {ahead !== null && (
          <rect
            className="bp-plan-ahead"
            x={x(ahead[0])}
            y={0}
            width={x(ahead[1]) - x(ahead[0])}
            height={height}
          />
        )}
        {empty && (
          <text className="bp-plan-text" x={4} y={LANE / 2 + 3}>
            nothing planned
          </text>
        )}
        {said.map((g) => (
          <line key={g.at} className="bp-plan-said" x1={g.at} x2={g.at} y1={0} y2={height}>
            <title>{g.title}</title>
          </line>
        ))}
        {shown.map((row) => (
          <LaneRow
            key={row.lane.key}
            {...row}
            x={x}
            xMin={xMin}
            xMax={xMax}
            tickWidth={tickWidth}
            laneWidth={laneWidth}
          />
        ))}
        {announced.length > 0 && (
          <g transform={`translate(0 ${bottom})`}>
            <text className="bp-plan-name" x={2} y={10}>
              announced
            </text>
            {said.map((g) => (
              <g key={g.at}>
                <path d={diamondAt(g.at, width)} fill="var(--wzl-fg)" aria-label={g.title}>
                  <title>{g.title}</title>
                </path>
                {g.show && (
                  <text className="bp-plan-text" x={g.at + 6} y={LANE - 2}>
                    {g.text}
                  </text>
                )}
              </g>
            ))}
          </g>
        )}
        {head !== null && (
          <line className="bp-plan-playhead" x1={head} x2={head} y1={0} y2={height} />
        )}
        <g visibility="hidden" aria-hidden="true" pointerEvents="none">
          <text ref={widths.tick} className="bp-plan-text" />
          <text ref={widths.lane} className="bp-plan-name" />
        </g>
      </svg>
    </figure>
  );
}

function diamondAt(at: number, width: number): string {
  const radius = Math.min(4, width / 2);
  return `M${at} 12L${Math.min(width, at + radius)} 16L${at} 20L${Math.max(0, at - radius)} 16z`;
}

function LaneRow({
  lane,
  bars,
  y,
  height,
  x,
  xMin,
  xMax,
  tickWidth,
  laneWidth,
}: {
  lane: Lane;
  bars: readonly { span: Span; row: number }[];
  y: number;
  height: number;
  x: (t: number) => number;
  xMin: number;
  xMax: number;
  tickWidth: (text: string) => number;
  laneWidth: (text: string) => number;
}) {
  const x0 = x(lane.from);
  const right = x(xMax);
  const labelX = Math.max(2, Math.min(x0, right - 60)) + 2;
  const chars = useMemo(() => labelSegments(lane.label), [lane.label]);
  const room = right - labelX;
  let label = lane.label;
  if (laneWidth(label) > room) {
    label = '';
    for (let end = chars.length - 1; end >= 0; end--) {
      const prefix = `${chars.slice(0, end).join('')}…`;
      if (laneWidth(prefix) <= room) {
        label = prefix;
        break;
      }
    }
  }
  const ticks = ticksFor(
    lane.spans.flatMap((s) => s.marks.filter((m) => m.at >= xMin && m.at <= xMax)),
    x,
    right,
    2,
    tickWidth,
  );
  return (
    <g transform={`translate(0 ${y})`} aria-label={lane.label}>
      <title>{lane.label}</title>
      {label !== '' && (
        <text className="bp-plan-name" x={labelX} y={9}>
          {label}
        </text>
      )}
      {bars.map(({ span, row }) => (
        <g key={span.voice} transform={`translate(0 ${row * BAR_STEP})`}>
          <SpanBar span={span} x={x} xMax={xMax} />
        </g>
      ))}
      {ticks.map((g) => (
        <g key={g.at}>
          <line
            className="bp-plan-tick"
            x1={g.at}
            x2={g.at}
            y1={10}
            y2={height - 9}
            stroke={g.voice === null ? 'var(--wzl-fg-muted)' : hueColor(voiceHue(g.voice))}
          >
            <title>{g.title}</title>
          </line>
          {g.show && (
            <text className="bp-plan-text" x={g.at + 2} y={height - 2}>
              {g.text}
            </text>
          )}
        </g>
      ))}
    </g>
  );
}

/** A voice's visible stretch: its bar, the last few pixels of it an arrow where it runs past the axis. */
function SpanBar({ span, x, xMax }: { span: Span; x: (t: number) => number; xMax: number }) {
  const x0 = x(span.from);
  const open = span.to > xMax;
  const right = open ? x(xMax) : x(span.to);
  const arrow = open ? Math.min(6, right - x0) : 0;
  const x1 = right - arrow;
  const ends =
    span.to === Number.POSITIVE_INFINITY
      ? 'no end known: plays on'
      : `gone at ${clockText(span.to)}`;
  const title = `${span.label}: ${ends}`;
  const color = hueColor(voiceHue(span.voice));
  return (
    <g aria-label={title}>
      <title>{title}</title>
      {x1 > x0 && (
        <rect className="bp-plan-bar" x={x0} y={13} width={x1 - x0} height={5} fill={color} />
      )}
      {open && (
        <path
          d={`M${x1} ${15.5 - ARROW / 2}l${arrow} ${ARROW / 2}l${-arrow} ${ARROW / 2}z`}
          fill={color}
        />
      )}
    </g>
  );
}

/**
 * The marks as ticks, left to right: marks that land on one pixel share a tick, its label and
 * title naming them all, and a tick shows its label where there is room beside it. `voice` is the
 * one voice whose marks a tick holds, null for several or none.
 */
export function ticksFor(
  marks: readonly MarkInfo[],
  x: (t: number) => number,
  right: number,
  inset: number,
  width: (text: string) => number,
): { at: number; voice: number | null; text: string; title: string; show: boolean }[] {
  const ticks: { at: number; voice: number | null; texts: string[]; titles: string[] }[] = [];
  for (const m of [...marks].sort((a, b) => a.at - b.at)) {
    const at = Math.min(right, Math.round(x(m.at)));
    const text = (m.voice === null ? m.name : m.mark) ?? '';
    let tick = ticks.at(-1);
    if (tick?.at !== at) {
      tick = { at, voice: m.voice, texts: [], titles: [] };
      ticks.push(tick);
    }
    if (tick.voice !== m.voice) tick.voice = null;
    if (!tick.texts.includes(text)) tick.texts.push(text);
    tick.titles.push(markTitle(m));
  }
  let free = Number.NEGATIVE_INFINITY;
  return ticks.map(({ at, voice, texts, titles }) => {
    const text = texts.join('/');
    const end = at + inset + width(text);
    const show = at + inset >= free && end <= right;
    if (show) free = end + 4;
    return { at, voice, text, title: titles.join('\n'), show };
  });
}

function markTitle(m: MarkInfo): string {
  const what =
    m.voice === null ? `announced ${m.name ?? ''}` : `${m.name ?? `#${m.voice}`} ${m.mark}`;
  return `${what} at ${clockText(m.at)}`;
}
