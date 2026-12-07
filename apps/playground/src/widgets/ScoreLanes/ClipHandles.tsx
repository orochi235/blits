import { GLYPH_PX, Glyph } from '@pg/widgets/Glyph';
import type { ClipLaneProps } from './ClipLane';
import { endLoop, endRange, fadeRoom } from './drag';
import { bodyStart, cutOf, shownEnd, WIDTH } from './geometry';
import { activates, seconds } from './keys';
import s from './ScoreLanes.module.css';

type Props = Pick<
  ClipLaneProps,
  'raw' | 'clip' | 'scale' | 'duration' | 'onBegin' | 'onKeyEdit' | 'onEdit'
> & { top: number; height: number };

const RADIUS = 4;

export function ClipHandles({ raw, clip: c, scale, duration, top, height, ...actions }: Props) {
  const end = shownEnd(c);
  const start = bodyStart(c);
  if (start > duration || end < Math.max(0, start)) return null;

  const cut = cutOf(c);
  const open = !Number.isFinite(end);
  const range = c.pass > 0 && c.stops?.length !== 0 ? endRange(c) : undefined;
  const outVisible = !open && !cut && end <= duration;
  const fadeInX = scale.x(Math.min(duration, start + c.fadeIn));
  const endX = scale.x(Math.min(end, duration));
  const apart =
    outVisible && Math.abs(endX - fadeInX) < 2 * RADIUS
      ? Math.max(2 * RADIUS + 2, height - RADIUS)
      : 0;
  const fade = (handle: 'fadeIn' | 'fadeOut', x: number, y: number) => {
    const room = fadeRoom(raw, handle);
    const bounded = Number.isFinite(room);
    const value = Math.round(c[handle]);
    return (
      // biome-ignore lint/a11y/noStaticElementInteractions: both dynamic roles are interactive
      // biome-ignore lint/a11y/useAriaPropsSupportedByRole: both roles support the numeric value
      <circle
        className={s.handle}
        cx={x}
        cy={y}
        r={RADIUS}
        role={bounded ? 'slider' : 'spinbutton'}
        tabIndex={0}
        aria-label={`${c.label} fade ${handle === 'fadeIn' ? 'in' : 'out'}`}
        aria-valuemin={0}
        aria-valuemax={bounded ? Math.round(room) : undefined}
        aria-valuenow={Math.min(value, Math.round(room))}
        aria-valuetext={`${value} ms`}
        onPointerDown={(e) => actions.onBegin(e, raw, handle)}
        onKeyDown={(e) => actions.onKeyEdit(e, raw, handle)}
      />
    );
  };

  return (
    <>
      {!open && range && (
        <rect
          className={s.edge}
          x={endX - 3}
          y={top}
          width={6}
          height={height}
          role="slider"
          tabIndex={0}
          aria-label={`${c.label} passes`}
          aria-valuemin={range.min}
          aria-valuemax={range.max}
          aria-valuenow={range.value}
          aria-valuetext={
            cut
              ? `cut at ${seconds(cut.at)} by its group`
              : `${c.passes} ${c.passes === 1 ? 'pass' : 'passes'}`
          }
          onPointerDown={(e) => actions.onBegin(e, raw, 'end')}
          onKeyDown={(e) => actions.onKeyEdit(e, raw, 'end')}
        />
      )}
      {fade('fadeIn', fadeInX, top + apart)}
      {outVisible && fade('fadeOut', endX, top)}
      {open && range && (
        // biome-ignore lint/a11y/useSemanticElements: an SVG group cannot be a <button>
        <g
          className={s.arrow}
          transform={`translate(${WIDTH - 18} ${top + height / 2 - GLYPH_PX / 2})`}
          role="button"
          tabIndex={0}
          aria-label={`end ${c.label}'s loop`}
          onPointerDown={(e) => actions.onBegin(e, raw, 'end')}
          onKeyDown={(e) => {
            if (!activates(e)) return;
            e.preventDefault();
            const edit = endLoop(raw);
            if (edit) actions.onEdit(edit);
          }}
        >
          <rect className={s.hit} width={GLYPH_PX} height={GLYPH_PX} />
          <Glyph name="ui:arrowRight" />
        </g>
      )}
      {open && c.pass <= 0 && (
        <g
          className={s.arrowStill}
          transform={`translate(${WIDTH - 18} ${top + height / 2 - GLYPH_PX / 2})`}
          aria-hidden
        >
          <Glyph name="ui:arrowRight" />
        </g>
      )}
    </>
  );
}
