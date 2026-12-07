import { hueColor } from '@msb235/blits-panel';
import { GLYPH_PX, Glyph } from '@pg/widgets/Glyph';
import { MenuButton, type MenuButtonItem } from '@weasel-js/ui';
import type { KeyboardEvent, PointerEvent } from 'react';
import { endLoop, fadeRoom, type Handle, hatchOf } from './drag';
import {
  bodyStart,
  clipPolygon,
  cutOf,
  factorText,
  INDENT,
  MAX_PASSES,
  passLines,
  type Scale,
  shownEnd,
  WIDTH,
} from './geometry';
import type { Clip, ClipEdit, Hatch, Track } from './index';
import { activates, seconds } from './keys';
import { ClipTicks, InnerMarks } from './Marks';
import s from './ScoreLanes.module.css';
import { TrackLayers } from './TrackLayers';

const MENU_W = 28;
const fadeMax = (room: number, length: number) => Math.round(Math.min(room, length));

const HATCHES: [Hatch, string][] = [
  ['before', 'Hatch before'],
  ['after', 'Hatch after'],
  ['both', 'Hatch both'],
  [null, 'No hatch'],
];

function menuItems(c: Clip, clips: readonly Clip[]): MenuButtonItem[] {
  const now = hatchOf(c);
  const items: MenuButtonItem[] = HATCHES.map(([h, text]) => ({
    value: `hatch:${h ?? 'none'}`,
    label: h === now ? `✓ ${text}${c.inheritedHatch ? ' (inherited from group)' : ''}` : text,
    disabled: h === null && c.inheritedHatch,
  }));
  for (const o of clips) {
    if (o.id === c.id || o.lane === c.lane || (c.group !== undefined && o.group === c.group))
      continue;
    items.push({ value: `group:${o.id}`, label: `Group with ${o.label}` });
  }
  items.push({ value: 'leave', label: 'Leave group', disabled: c.group === undefined });
  return items;
}

function menuEdit(c: Clip, value: string): ClipEdit | null {
  if (value === 'leave') return { clip: c.id, kind: 'group', with: null };
  if (value.startsWith('group:')) return { clip: c.id, kind: 'group', with: value.slice(6) };
  if (value.startsWith('hatch:')) {
    const h = value.slice(6);
    return { clip: c.id, kind: 'hatch', hatch: h === 'none' ? null : (h as Hatch) };
  }
  return null;
}

export interface ClipLaneProps {
  /** The clip as given. */
  raw: Clip;
  /** The clip as shown, a drag's preview applied. */
  clip: Clip;
  clips: readonly Clip[];
  scale: Scale;
  laneTop: number;
  laneH: number;
  labelW: number;
  /** Where the clip menu's button sits, left of the brackets. */
  menuRight: number;
  duration: number;
  selected: boolean;
  hatchMask: string;
  track?: Track;
  /** The clip path that shows only what the playhead has passed. */
  played: string;
  onBegin(e: PointerEvent, clip: Clip, handle: Handle): void;
  onBeginGroup(e: PointerEvent, clip: Clip): void;
  onKeyEdit(e: KeyboardEvent, clip: Clip, handle: Handle): void;
  onKeyBody(e: KeyboardEvent, clip: Clip): void;
  onEdit(edit: ClipEdit): void;
}

/** How far a pass's tick reaches down a clip that has a track. */
const PASS_TICK = 5;

/** One clip and its handles, on its lane. */
export function ClipLane(p: ClipLaneProps) {
  const { raw, clip: c, scale, duration, labelW, hatchMask } = p;
  const top = p.laneTop + 4;
  const h = p.laneH - 12;
  if (c.pending)
    return (
      <text className={s.label} x={6 + INDENT * (c.depth ?? 0)} y={top + h / 2 + 4}>
        {c.label} · waiting for placement
      </text>
    );
  const cut = cutOf(c);
  const open = !Number.isFinite(shownEnd(c));
  const end = Math.min(shownEnd(c), duration);
  const length = open ? duration : end - bodyStart(c);
  const fill = hueColor(c.hue);
  const factor = factorText(c.factor);
  const points = clipPolygon(c, scale, top, h, duration);
  // Over its own track the body's outline only repeats the track's edges: it shows on hover,
  // focus or selection, and the passes shrink to ticks along the top.
  const tracked = p.track !== undefined && !c.skipped;
  const classes = [s.clip, p.selected && s.selected, c.locked && s.locked, tracked && s.tracked];
  return (
    <g className={classes.filter(Boolean).join(' ')}>
      {/* The label drags onto another lane's label to group; the clip menu is its keyboard path. */}
      <text
        className={s.label}
        x={6 + INDENT * (c.depth ?? 0)}
        y={top + h / 2 + 4}
        aria-hidden
        onPointerDown={(e) => p.onBeginGroup(e, raw)}
      >
        {c.label}
        {factor && <tspan className={s.factor}> {factor}</tspan>}
        {p.track?.channel && <tspan className={s.channel}> {p.track.channel}</tspan>}
      </text>
      <TrackLayers
        track={p.track}
        color={fill}
        x={labelW}
        w={WIDTH - labelW}
        band={{ y: p.laneTop + 1, h: p.laneH - 2 }}
        box={{ y: top, h }}
        fallback={c.skipped ? undefined : points}
        played={p.played}
      />
      {c.freezeBefore && bodyStart(c) > 0 && (
        <rect
          className={s.hatch}
          x={labelW}
          y={top}
          width={scale.x(bodyStart(c)) - labelW}
          height={h}
          fill={fill}
          mask={hatchMask}
        />
      )}
      {/* biome-ignore lint/a11y/useSemanticElements: an SVG shape cannot be a <button> */}
      <polygon
        className={c.skipped ? `${s.body} ${s.skipped}` : s.body}
        points={points}
        fill={c.skipped ? undefined : fill}
        stroke={fill}
        role="button"
        tabIndex={0}
        aria-current={p.selected ? 'true' : undefined}
        aria-label={`${c.label}${factor && ` at ${factor}`}, starts ${seconds(c.start)}${c.skipped ? ', skipped' : c.locked ? ', anchored' : ''}`}
        onPointerDown={(e) => p.onBegin(e, raw, 'body')}
        onKeyDown={(e) => p.onKeyBody(e, raw)}
      />
      {p.selected && (
        <foreignObject x={p.menuRight - MENU_W} y={top - 2} width={MENU_W - 2} height={h + 4}>
          {/* Menu presses, portaled or not, must not reach the score's deselect. */}
          <div className={s.menu} onPointerDown={(e) => e.stopPropagation()}>
            <MenuButton
              label={<Glyph name="ui:more" />}
              aria-label={`${c.label} menu`}
              items={menuItems(raw, p.clips)}
              onAction={(v) => {
                const edit = menuEdit(raw, v);
                if (edit) p.onEdit(edit);
              }}
            />
          </div>
        </foreignObject>
      )}
      {!c.skipped &&
        passLines(c, duration).map((t) => (
          <line
            key={t}
            className={s.pass}
            x1={scale.x(t)}
            x2={scale.x(t)}
            y1={top}
            y2={tracked ? top + PASS_TICK : top + h}
          />
        ))}
      {!c.skipped && <ClipTicks clip={c} scale={scale} top={top} duration={duration} />}
      {!c.skipped && c.inner && (
        <InnerMarks marks={c.inner} scale={scale} top={top} h={h} duration={duration} />
      )}
      {c.spread > 0 && (
        <rect
          className={s.spread}
          x={scale.x(c.start + (c.spreadAt ?? 0))}
          y={top + h + 2}
          width={scale.x(c.start + c.spread) - scale.x(c.start)}
          height={3}
          fill={fill}
        />
      )}
      {c.freezeAfter && !open && !cut && end < duration && (
        <rect
          className={s.hatch}
          x={scale.x(end)}
          y={top}
          width={WIDTH - scale.x(end)}
          height={h}
          fill={fill}
          mask={hatchMask}
        />
      )}
      <circle
        className={s.handle}
        cx={scale.x(bodyStart(c) + c.fadeIn)}
        cy={top}
        r={4}
        role="slider"
        tabIndex={0}
        aria-label={`${c.label} fade in`}
        aria-valuemin={0}
        aria-valuemax={fadeMax(fadeRoom(c, 'fadeIn'), length)}
        aria-valuenow={Math.round(c.fadeIn)}
        aria-valuetext={`${Math.round(c.fadeIn)} ms`}
        onPointerDown={(e) => p.onBegin(e, raw, 'fadeIn')}
        onKeyDown={(e) => p.onKeyEdit(e, raw, 'fadeIn')}
      />
      {!open && !cut && shownEnd(c) <= duration && (
        <circle
          className={s.handle}
          cx={scale.x(shownEnd(c))}
          cy={top}
          r={4}
          role="slider"
          tabIndex={0}
          aria-label={`${c.label} fade out`}
          aria-valuemin={0}
          aria-valuemax={fadeMax(fadeRoom(c, 'fadeOut'), length)}
          aria-valuenow={Math.round(c.fadeOut)}
          aria-valuetext={`${Math.round(c.fadeOut)} ms`}
          onPointerDown={(e) => p.onBegin(e, raw, 'fadeOut')}
          onKeyDown={(e) => p.onKeyEdit(e, raw, 'fadeOut')}
        />
      )}
      {!open && c.pass > 0 && (
        <rect
          className={s.edge}
          x={scale.x(end) - 3}
          y={top}
          width={6}
          height={h}
          role="slider"
          tabIndex={0}
          aria-label={`${c.label} passes`}
          aria-valuemin={1}
          aria-valuemax={MAX_PASSES}
          aria-valuenow={Number.isFinite(c.passes) ? c.passes : undefined}
          aria-valuetext={
            cut
              ? `cut at ${seconds(cut.at)} by its group`
              : `${c.passes} ${c.passes === 1 ? 'pass' : 'passes'}`
          }
          onPointerDown={(e) => p.onBegin(e, raw, 'end')}
          onKeyDown={(e) => p.onKeyEdit(e, raw, 'end')}
        />
      )}
      {open && c.pass > 0 && (
        // biome-ignore lint/a11y/useSemanticElements: an SVG group cannot be a <button>
        <g
          className={s.arrow}
          transform={`translate(${WIDTH - 18} ${top + h / 2 - GLYPH_PX / 2})`}
          role="button"
          tabIndex={0}
          aria-label={`end ${c.label}'s loop`}
          onPointerDown={(e) => p.onBegin(e, raw, 'end')}
          onKeyDown={(e) => {
            if (!activates(e)) return;
            e.preventDefault();
            const edit = endLoop(raw);
            if (edit) p.onEdit(edit);
          }}
        >
          <rect className={s.hit} width={GLYPH_PX} height={GLYPH_PX} />
          <Glyph name="ui:arrowRight" />
        </g>
      )}
      {open && c.pass <= 0 && (
        <g
          className={s.arrowStill}
          transform={`translate(${WIDTH - 18} ${top + h / 2 - GLYPH_PX / 2})`}
          aria-hidden
        >
          <Glyph name="ui:arrowRight" />
        </g>
      )}
    </g>
  );
}
