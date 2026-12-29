import { useId, useMemo } from 'react';
import type { Track } from './index';
import s from './ScoreLanes.module.css';
import { area, curve, spread, stops } from './track';

export interface TrackLayersProps {
  track: Track | undefined;
  color: string;
  /** The time axis's left edge and width. */
  x: number;
  w: number;
  /** The time shown by the score, in ms. */
  duration: number;
  /** The lane's band. */
  band: { y: number; h: number };
  /** Where the weight fills, full at weight 1. */
  box: { y: number; h: number };
  /** Drawn as the weight where there is no track: the clip's own outline. */
  fallback?: string;
  /** Let fixed-width strokes extend vertically past a thin strip. */
  thin?: boolean;
  /** A clip path showing only what the playhead has passed. */
  played: string;
  /** A clip path showing only what the playhead has not passed. */
  ahead: string;
}

/**
 * A lane's band in its color, its weight as an area, and the channel it moves most as a line, or a
 * color-only voice's colors as a gradient; fainter ahead of the playhead than behind it.
 */
export function TrackLayers(p: TrackLayersProps) {
  const { track, color } = p;
  const grad = useId().replace(/[^\w-]/g, '');
  const paths = useMemo(
    () =>
      track && {
        area: area(track.weights, track.at, track.length),
        colors: track.colors && stops(track.colors, track.at, track.length),
        line: track.values ? curve(spread(track.values), track.at, track.length) : '',
      },
    [track],
  );
  const viewWidth =
    track && track.length > 0 ? (p.duration > 0 ? p.duration : 1) / track.length : 1;
  const layers = (
    <>
      {track?.colors && (
        <rect className={s.trackColors} width={1} height={1} fill={`url(#${grad})`} />
      )}
      {paths && <path className={s.trackArea} d={paths.area} fill={color} />}
      {paths?.line && (
        <path className={s.trackCurve} d={paths.line} stroke={color} strokeLinecap="round" />
      )}
    </>
  );
  const box = (className: string | undefined) => (
    <svg
      className={className}
      x={p.x}
      y={p.box.y}
      width={p.w}
      height={Math.max(0, p.box.h)}
      viewBox={`0 0 ${viewWidth} 1`}
      overflow={p.thin ? "visible" : "hidden"}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {layers}
    </svg>
  );
  const outline = !track && p.fallback !== undefined;
  return (
    <g className={s.track} aria-hidden>
      <rect
        className={s.trackBand}
        x={p.x}
        y={p.band.y}
        width={p.w}
        height={p.band.h}
        fill={color}
      />
      {track?.colors && (
        <defs>
          <linearGradient id={grad}>
            {paths?.colors?.map((x, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: stops are positional, and two can share a time
              <stop key={i} offset={x.at} stopColor={x.color} stopOpacity={x.opacity} />
            ))}
          </linearGradient>
        </defs>
      )}
      <g clipPath={p.ahead}>
        {box(s.ahead)}
        {outline && <polygon className={s.trackArea} points={p.fallback} fill={color} />}
      </g>
      <g clipPath={p.played} className={s.played}>
        {box(undefined)}
        {outline && <polygon className={s.trackArea} points={p.fallback} fill={color} />}
      </g>
    </g>
  );
}
