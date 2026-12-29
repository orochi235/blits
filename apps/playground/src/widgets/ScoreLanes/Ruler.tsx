import numeric from '@weasel-js/theme/numeric.module.css';
import { type KeyboardEvent, type PointerEvent, useMemo, useRef } from 'react';
import {
  clearTicks,
  type MarkLabel,
  rulerLabel,
  rulerTicks,
  type Scale,
  tickText,
  WIDTH,
} from './geometry';
import { nudge, scoreKey, seconds } from './keys';
import s from './ScoreLanes.module.css';
import { useWidths } from './widths';

export interface RulerProps {
  duration: number;
  playhead: number;
  scale: Scale;
  labelW: number;
  height: number;
  /** The labels of the score's marks, which the seconds make way for. */
  marks: readonly MarkLabel[];
  onBeginScrub(e: PointerEvent): void;
  onScrub(t: number): void;
}

/** The seconds above the lanes, which scrub the playhead by pointer or by key. */
export function Ruler(p: RulerProps) {
  const { duration, playhead, onScrub } = p;
  const key = (e: KeyboardEvent) => {
    if (!scoreKey(e)) return;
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
  const all = useMemo(() => rulerTicks(duration, WIDTH - p.labelW), [duration, p.labelW]);
  const probe = useRef<SVGTextElement>(null);
  const widthOf = useWidths(
    probe,
    useMemo(() => all.map(tickText), [all]),
  );
  const ticks = clearTicks(all, p.marks, p.scale, widthOf);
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
        const label = rulerLabel(t, p.scale, widthOf);
        return (
          <text key={t} className={numeric.numeric} x={label.x} y={15} textAnchor={label.anchor}>
            {tickText(t)}
          </text>
        );
      })}
      <text ref={probe} className={numeric.numeric} />
    </g>
  );
}
