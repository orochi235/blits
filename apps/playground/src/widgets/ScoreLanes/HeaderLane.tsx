import { hueColor } from '@msb235/blits-panel';
import { GLYPH_PX, Glyph } from '@pg/widgets/Glyph';
import { type KeyboardEvent, type MouseEvent, type PointerEvent, useId } from 'react';
import { barBand, barOf, headerExtent, INDENT, rowPolygon, type Scale, WIDTH } from './geometry';
import type { Header, Track } from './index';
import { activates, seconds } from './keys';
import { InnerMarks, Notches } from './Marks';
import s from './ScoreLanes.module.css';
import { TrackLayers } from './TrackLayers';

const FOLD_W = 14;
/** Room a fallen span's status takes at the label column's right edge. */
const FELL_W = 40;

export interface HeaderLaneProps {
  header: Header;
  scale: Scale;
  laneTop: number;
  laneH: number;
  /** The bottom of the last lane its block holds. */
  blockBottom: number;
  labelW: number;
  duration: number;
  selected: boolean;
  hatchMask: string;
  track?: Track;
  /** The clip path that shows only what the playhead has passed. */
  played: string;
  ahead: string;
  onSelect(id: string): void;
  /** A click that selects it, unlike a key, only while no gesture is held. */
  onPress(e: MouseEvent, id: string): void;
  onFold?(id: string, folded: boolean): void;
  /** An Alt-press on its bar, which starts a link from the group's edge. */
  onLink?(e: PointerEvent, header: Header): void;
}

/** A group's lane: its fold button and label, a bar over its extent with its fades, and a span's budget. */
export function HeaderLane(p: HeaderLaneProps) {
  const { header: hd, scale, laneTop, laneH, duration } = p;
  const mid = laneTop + laneH / 2;
  const { top, h } = barBand(hd, laneTop, laneH);
  const foldX = 6 + INDENT * hd.depth;
  const labelClip = `score-heading-${useId().replace(/[^\w-]/g, '')}`;
  const bar = headerExtent(hd, scale);
  const visible = barOf(hd, scale, duration) !== undefined;
  const label = hd.pending
    ? `${hd.label}, waiting`
    : `${hd.label}, starts ${seconds(bar.start)}${hd.fell ? ', fell' : ''}`;
  const selected = p.selected ? 'true' : undefined;
  // A click selects, whether a pointer or assistive technology made it: a press must only not reach
  // the score, which would deselect.
  const press = (e: PointerEvent) => e.stopPropagation();
  const click = (e: MouseEvent) => p.onPress(e, hd.id);
  const key = (e: KeyboardEvent, act: () => void) => {
    if (!activates(e)) return;
    e.preventDefault();
    act();
  };
  const fold = () => p.onFold?.(hd.id, !hd.folded);
  const budget = hd.budget !== undefined && hd.budget <= duration ? scale.x(hd.budget) : null;
  const over =
    hd.budget !== undefined && hd.over !== undefined && hd.over > 0
      ? { x: scale.x(hd.budget), w: scale.x(Math.min(hd.budget + hd.over, duration)) }
      : null;
  return (
    <g className={p.selected ? `${s.header} ${s.selected}` : s.header}>
      <defs>
        <clipPath id={labelClip}>
          <rect
            x={0}
            y={laneTop}
            width={Math.max(0, p.labelW - (hd.fell ? FELL_W : 0))}
            height={laneH}
          />
        </clipPath>
      </defs>
      <title>{label}</title>
      <rect className={s.headerBand} x={0} y={laneTop} width={WIDTH} height={laneH} />
      {p.track && (
        <TrackLayers
          track={p.track}
          color={hueColor(hd.hue)}
          x={p.labelW}
          w={WIDTH - p.labelW}
          band={{ y: laneTop + 1, h: laneH - 2 }}
          box={{ y: laneTop + 4, h: laneH - 12 }}
          played={p.played}
          ahead={p.ahead}
          duration={duration}
        />
      )}
      {p.onFold && (
        // biome-ignore lint/a11y/useSemanticElements: an SVG group cannot be a <button>
        <g
          className={s.fold}
          transform={`translate(${foldX - 2} ${mid - GLYPH_PX / 2})${hd.folded ? ` rotate(-90 ${GLYPH_PX / 2} ${GLYPH_PX / 2})` : ''}`}
          role="button"
          tabIndex={0}
          aria-label={`${hd.folded ? 'unfold' : 'fold'} ${hd.label}`}
          aria-expanded={!hd.folded}
          onPointerDown={press}
          onClick={fold}
          onKeyDown={(e) => key(e, fold)}
        >
          <rect className={s.hit} width={GLYPH_PX} height={GLYPH_PX} />
          <Glyph name="ui:chevron" />
        </g>
      )}
      <text
        className={s.headerLabel}
        clipPath={`url(#${labelClip})`}
        x={foldX + FOLD_W}
        y={mid + 4}
        aria-hidden={visible || undefined}
        role={visible ? undefined : 'button'}
        tabIndex={visible ? undefined : 0}
        aria-current={visible ? undefined : selected}
        aria-label={visible ? undefined : label}
        onPointerDown={press}
        onClick={click}
        onKeyDown={visible ? undefined : (e) => key(e, () => p.onSelect(hd.id))}
      >
        {hd.label}
      </text>
      {hd.fell && (
        <text className={s.fell} x={p.labelW - 8} y={mid + 4} textAnchor="end">
          fell
        </text>
      )}
      {over && over.w > over.x && (
        <rect
          className={s.over}
          x={over.x}
          y={laneTop + 3}
          width={over.w - over.x}
          height={laneH - 6}
          mask={p.hatchMask}
        />
      )}
      {visible && (
        // biome-ignore lint/a11y/useSemanticElements: an SVG shape cannot be a <button>
        <polygon
          className={s.headerBar}
          points={rowPolygon(hd, scale, laneTop, laneH, duration)}
          fill={hueColor(hd.hue)}
          role="button"
          tabIndex={0}
          aria-current={selected}
          aria-label={label}
          onPointerDown={(e) => (e.altKey && p.onLink ? p.onLink(e, hd) : press(e))}
          onClick={click}
          onKeyDown={(e) => key(e, () => p.onSelect(hd.id))}
        />
      )}
      {visible && hd.ticks && (
        <Notches
          times={hd.ticks.filter((t) => t >= 0 && t <= duration)}
          scale={scale}
          top={top}
        />
      )}
      {visible && hd.inner && (
        <InnerMarks
          marks={hd.inner}
          scale={scale}
          top={top}
          h={h}
          duration={duration}
        />
      )}
      {budget !== null && (
        <line
          className={s.budget}
          x1={budget}
          x2={budget}
          y1={laneTop + 2}
          y2={p.blockBottom - 2}
        />
      )}
    </g>
  );
}
