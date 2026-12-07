import { hueColor } from '@msb235/blits-panel';
import { type PointerEvent, useId, useMemo, useRef } from 'react';
import { clipPolygon, labelWidthOf, laneCount, RULER, scaleOf, timeAt, WIDTH } from './geometry';
import { primary } from './gesture';
import type { ScoreLanesProps } from './index';
import { Ruler } from './Ruler';
import s from './ScoreLanes.module.css';
import { TrackLayers } from './TrackLayers';

const STRIP = 5;
const PITCH = STRIP + 2;

/** The score with its lanes closed: a thin strip per lane, in its track's look, that scrubs. */
export function Strips(props: ScoreLanesProps) {
  const { clips, duration, playhead, onScrub, onScrubbing } = props;
  const headers = props.headers ?? [];
  const labelW = labelWidthOf(props.labelWidth);
  const height = RULER + laneCount(clips, headers) * PITCH;
  const scale = useMemo(() => scaleOf(duration, WIDTH, labelW), [duration, labelW]);
  const svg = useRef<SVGSVGElement>(null);
  /** The pointer scrubbing, if one is. */
  const held = useRef<number | null>(null);
  const uid = useId().replace(/[^\w-]/g, '');
  const played = `${uid}-played`;
  const ahead = `${uid}-ahead`;
  const playedWidth = scale.x(Math.max(0, Math.min(playhead, duration)));
  const scrub = (e: PointerEvent) => {
    const box = svg.current?.getBoundingClientRect();
    if (!box) return;
    onScrub(timeAt(scale, ((e.clientX - box.left) / box.width) * WIDTH, duration));
  };
  const release = (e: PointerEvent) => {
    if (held.current !== e.pointerId) return;
    held.current = null;
    onScrubbing?.(false);
  };
  const rows = [
    ...clips.map((c) => ({ id: c.id, lane: c.lane, hue: c.hue, clip: c })),
    ...headers.map((h) => ({ id: h.id, lane: h.lane, hue: h.hue, clip: undefined })),
  ];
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
      onPointerMove={(e) => held.current === e.pointerId && scrub(e)}
      onPointerUp={(e) => {
        if (held.current === e.pointerId) scrub(e);
        release(e);
      }}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <defs>
        <clipPath id={played}>
          <rect width={playedWidth} height={height} />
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
        marks={[]}
        onBeginScrub={() => {}}
        onScrub={onScrub}
      />
      {rows.map((r) => {
        const y = RULER + r.lane * PITCH;
        return (
          <TrackLayers
            key={r.id}
            track={props.tracks?.get(r.id)}
            color={hueColor(r.hue)}
            x={labelW}
            w={WIDTH - labelW}
            band={{ y, h: STRIP }}
            box={{ y, h: STRIP }}
            fallback={r.clip && clipPolygon(r.clip, scale, y, STRIP, duration)}
            played={`url(#${played})`}
            ahead={`url(#${ahead})`}
            duration={duration}
          />
        );
      })}
      <line
        className={s.playhead}
        x1={scale.x(playhead)}
        x2={scale.x(playhead)}
        y1={0}
        y2={height}
      />
    </svg>
  );
}
