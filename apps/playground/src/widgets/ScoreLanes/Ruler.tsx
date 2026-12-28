import numeric from '@weasel-js/theme/numeric.module.css';
import type { KeyboardEvent, PointerEvent } from 'react';
import {
  clearTicks,
  marksIn,
  rulerLabel,
  rulerTicks,
  type Scale,
  tickText,
  WIDTH,
} from './geometry';
import type { ScoreMark } from './index';
import { nudge, seconds } from './keys';
import s from './ScoreLanes.module.css';

export interface RulerProps {
  duration: number;
  playhead: number;
  scale: Scale;
  labelW: number;
  height: number;
  /** The score's marks, whose labels the seconds make way for. */
  marks: readonly ScoreMark[];
  onBeginScrub(e: PointerEvent): void;
  onScrub(t: number): void;
}

/** The seconds above the lanes, which scrub the playhead by pointer or by key. */
export function Ruler(p: RulerProps) {
  const { duration, playhead, onScrub } = p;
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      onScrub(e.key === 'Home' ? 0 : duration);
      return;
    }
    const dt = nudge(e);
    if (dt === null) return;
    e.preventDefault();
    onScrub(Math.min(duration, Math.max(0, playhead + dt)));
  };
  const ticks = clearTicks(
    rulerTicks(duration, WIDTH - p.labelW),
    marksIn(p.marks, duration),
    p.scale,
  );
  return (
    <g
      className={s.ruler}
      role="slider"
      tabIndex={0}
      aria-label="playhead"
      aria-valuemin={0}
      aria-valuemax={duration}
      aria-valuenow={playhead}
      aria-valuetext={seconds(playhead)}
      onPointerDown={p.onBeginScrub}
      onKeyDown={key}
    >
      <rect x={p.labelW} y={0} width={WIDTH - p.labelW} height={p.height - 2} />
      {ticks.map((t) => {
        const label = rulerLabel(t, p.scale);
        return (
          <text key={t} className={numeric.numeric} x={label.x} y={15} textAnchor={label.anchor}>
            {tickText(t)}
          </text>
        );
      })}
    </g>
  );
}
