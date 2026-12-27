import { GLYPH_PX, Glyph } from '@pg/widgets/Glyph';
import type { ClipLaneProps } from './ClipLane';
import { endLoop, endRange, fadeRoom } from './drag';
import { bodyStart, cutOf, fadeStart, outOf, shownEnd, WIDTH } from './geometry';
import { activates, seconds } from './keys';
import s from './ScoreLanes.module.css';

type Props = Pick<
  ClipLaneProps,
  'raw' | 'clip' | 'scale' | 'duration' | 'onBegin' | 'onClick' | 'onKeyEdit' | 'onEdit'
> & { top: number; height: number };

const RADIUS = 4;

export function ClipHandles({ raw, clip: c, scale, duration, top, height, ...actions }: Props) {
  const end = shownEnd(c);
  const start = bodyStart(c);
  if (start > duration || end < Math.max(0, start)) return null;

  const cut = cutOf(c);
  const open = !Number.isFinite(end);
  const range = c.pass > 0 && c.stops?.length !== 0 ? endRange(c) : undefined;
  const out = outOf(c);
  const outVisible = !open && !cut && out >= 0 && out <= duration;
  const left = scale.x(0);
  const inView = (time: number) => Math.min(WIDTH - RADIUS, Math.max(left + RADIUS, scale.x(time)));
  const fadeInAt = Math.min(
    end,
    Math.max(start, fadeStart(c) + Math.min(c.fadeIn, fadeRoom(c, 'fadeIn'))),
  );
  const fadeOutX = inView(out);
  const naturalFadeInX = Math.min(scale.x(end), inView(fadeInAt));
  const overlap = outVisible && Math.abs(fadeOutX - naturalFadeInX) < 2 * RADIUS;
  const side = 2 * RADIUS + 1;
  const fadeInX =
    overlap && height < 12
      ? fadeOutX - side >= left + RADIUS
        ? fadeOutX - side
        : fadeOutX + side
      : naturalFadeInX;
  const fadeInY = overlap && height >= 12 ? top + 9 : top;
  const passX = Math.min(WIDTH - 3, Math.max(left + 3, scale.x(end)));
  const arrowSize = Math.min(GLYPH_PX, height + 8);
  const arrowRight = WIDTH - arrowSize - 2;
  const arrowX =
    fadeInX + RADIUS > arrowRight && fadeInX - RADIUS < arrowRight + arrowSize
      ? fadeInX - RADIUS - arrowSize - 2
      : arrowRight;
  const arrowAt = `translate(${arrowX} ${top + (height - arrowSize) / 2}) scale(${arrowSize / GLYPH_PX})`;
  const finish = () => {
    const edit = endLoop(raw);
    if (edit) actions.onEdit(edit);
  };
  const fade = (handle: 'fadeIn' | 'fadeOut', x: number, y: number) => {
    const room = fadeRoom(raw, handle);
    const bounded = Number.isFinite(room);
    const value = Math.round(Math.min(c[handle], room));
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
        aria-valuenow={value}
        aria-valuetext={`${value} ms`}
        onPointerDown={(e) => actions.onBegin(e, raw, handle)}
        onKeyDown={(e) => actions.onKeyEdit(e, raw, handle)}
      />
    );
  };

  const mark = open ? (
    <g transform={arrowAt}>
      <rect className={s.hit} width={GLYPH_PX} height={GLYPH_PX} />
      <Glyph name="ui:arrowRight" />
    </g>
  ) : (
    <rect
      className={range ? s.edge : s.hit}
      x={passX - 3}
      y={top + RADIUS + 1}
      width={6}
      height={Math.max(6, height + 6 - RADIUS - 1)}
    />
  );

  return (
    <>
      {range && (
        // biome-ignore lint/a11y/noStaticElementInteractions: both dynamic roles are interactive
        // biome-ignore lint/a11y/useAriaPropsSupportedByRole: only the slider has numeric attributes
        <g
          className={open ? s.arrow : s.passControl}
          role={open ? 'button' : 'slider'}
          tabIndex={0}
          aria-label={open ? `end ${c.label}'s loop` : `${c.label} passes`}
          aria-valuemin={open ? undefined : range.min}
          aria-valuemax={open ? undefined : range.max}
          aria-valuenow={open ? undefined : range.value}
          aria-valuetext={
            open
              ? undefined
              : cut
                ? `cut at ${seconds(cut.at)}`
                : `${c.passes} ${c.passes === 1 ? 'pass' : 'passes'}`
          }
          onPointerDown={(e) => actions.onBegin(e, raw, 'end')}
          onClick={open ? (e) => actions.onClick(e, finish) : undefined}
          onKeyDown={(e) => {
            if (!open) actions.onKeyEdit(e, raw, 'end');
            else if (activates(e)) {
              e.preventDefault();
              finish();
            }
          }}
        >
          {mark}
        </g>
      )}
      {!range && (
        // With no passes to edit it is part of the body, but for an Alt-press, which links the end.
        <g
          className={s.stillEnd}
          aria-hidden
          onPointerDown={(e) => actions.onBegin(e, raw, e.altKey ? 'end' : 'body')}
        >
          {mark}
        </g>
      )}
      {fade('fadeIn', fadeInX, fadeInY)}
      {outVisible && fade('fadeOut', fadeOutX, top)}
    </>
  );
}
