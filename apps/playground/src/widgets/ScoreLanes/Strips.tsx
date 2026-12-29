import { hueColor } from '@msb235/blits-panel';
import { type PointerEvent, useId, useMemo, useRef } from 'react';
import {
  clipPolygon,
  headerExtent,
  labelWidthOf,
  laneCount,
  RULER,
  scaleOf,
  slopePolygon,
  timeAt,
  WIDTH,
} from './geometry';
import { holding, primary } from './gesture';
import type { ScoreLanesProps, ScoreMark } from './index';
import { MarkLines, useRulerMarks } from './Marks';
import { Ruler } from './Ruler';
import s from './ScoreLanes.module.css';
import { TrackLayers } from './TrackLayers';

const NO_MARKS: readonly ScoreMark[] = [];

const STRIP = 5;
const PITCH = STRIP + 2;

/** The score with its lanes closed: a thin strip per lane, in its track's look, that scrubs. */
export function Strips(props: ScoreLanesProps) {
  const { clips, duration, playhead, onScrub, onScrubbing } = props;
  const headers = props.headers ?? [];
  const labelW = labelWidthOf(props.labelWidth);
  const height = RULER + laneCount(clips, headers) * PITCH;
  const scale = useMemo(() => scaleOf(duration, WIDTH, labelW), [duration, labelW]);
  const marks = props.marks ?? NO_MARKS;
  const { labels: markLabels, probe } = useRulerMarks(marks, scale, duration);
  const svg = useRef<SVGSVGElement>(null);
  /** The pointer scrubbing, if one is. */
  const held = useRef<number | null>(null);
  const uid = useId().replace(/[^\w-]/g, '');
  const played = `${uid}-played`;
  const ahead = `${uid}-ahead`;
  const playedWidth = scale.x(playhead);
  const scrub = (e: PointerEvent) => {
    const box = svg.current?.getBoundingClientRect();
    if (!box) return;
    onScrub(timeAt(scale, ((e.clientX - box.left) / box.width) * WIDTH, duration));
  };
  const release = (e: PointerEvent) => {
    if (held.current !== e.pointerId) return;
    held.current = null;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    onScrubbing?.(false);
  };
  const rows = [...clips, ...headers];
  return (
    // biome-ignore lint/a11y/useSemanticElements: an <svg> cannot be a <fieldset>
    <svg
      ref={svg}
      className={`${s.score} ${s.strips}`}
      viewBox={`0 0 ${WIDTH} ${height}`}
      role="group"
      aria-label="score"
      onPointerDown={(e) => {
        if (!primary(e) || held.current !== null) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        held.current = e.pointerId;
        onScrubbing?.(true);
        scrub(e);
      }}
      onPointerMove={(e) => {
        if (held.current !== e.pointerId) return;
        scrub(e);
        if (!holding(e)) release(e);
      }}
      onPointerUp={(e) => {
        if (held.current === e.pointerId) scrub(e);
        release(e);
      }}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <defs>
        <clipPath id={played}>
          <rect x={labelW} width={Math.max(0, playedWidth - labelW)} height={height} />
        </clipPath>
        <clipPath id={ahead}>
          <rect x={playedWidth} width={Math.max(0, WIDTH - playedWidth)} height={height} />
        </clipPath>
      </defs>
      <Ruler
        duration={duration}
        playhead={playhead}
        scale={scale}
        labelW={labelW}
        height={RULER}
        marks={markLabels}
        onBeginScrub={() => {}}
        onScrub={onScrub}
      />
      {rows.map((r) => {
        const y = RULER + r.lane * PITCH;
        const color = hueColor(r.hue);
        if ('pass' in r && r.skipped)
          return (
            <polygon
              key={r.id}
              className={s.skipped}
              fill="none"
              stroke={color}
              points={clipPolygon(r, scale, y, STRIP, duration)}
            />
          );
        const track = props.tracks?.get(r.id);
        const fallback =
          track || r.pending
            ? undefined
            : 'pass' in r
              ? clipPolygon(r, scale, y, STRIP, duration)
              : slopePolygon(headerExtent(r, scale), scale, y, STRIP, duration);
        return (
          <TrackLayers
            key={r.id}
            track={track}
            color={color}
            x={labelW}
            w={WIDTH - labelW}
            band={{ y, h: STRIP }}
            box={{ y, h: STRIP }}
            fallback={fallback}
            thin
            played={`url(#${played})`}
            ahead={`url(#${ahead})`}
            duration={duration}
          />
        );
      })}
      <MarkLines
        probe={probe}
        marks={marks}
        labels={markLabels}
        scale={scale}
        duration={duration}
        height={height}
      />
      <line className={s.playhead} x1={playedWidth} x2={playedWidth} y1={0} y2={height} />
    </svg>
  );
}
