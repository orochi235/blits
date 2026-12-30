import { hueColor } from '@msb235/blits-panel';
import { Glyph } from '@pg/widgets/Glyph';
import { MenuButton, type MenuButtonItem } from '@weasel-js/ui';
import { type KeyboardEvent, type MouseEvent, type PointerEvent, useId, useMemo } from 'react';
import { ClipHandles } from './ClipHandles';
import { canGroup, type Handle, hatchOf } from './drag';
import {
  barHeight,
  barTop,
  bodyStart,
  clipPolygon,
  cutOf,
  factorText,
  INDENT,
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

const HATCHES: [Hatch, string][] = [
  ['before', 'Hatch before'],
  ['after', 'Hatch after'],
  ['both', 'Hatch both'],
  [null, 'No hatch'],
];

function menuItems(c: Clip, clips: readonly Clip[]): MenuButtonItem[] {
  const now = hatchOf(c);
  const items: MenuButtonItem[] = (c.canHatch === false ? [] : HATCHES).map(([h, text]) => ({
    value: `hatch:${h ?? 'none'}`,
    label:
      h === null && c.groupHatch
        ? `Group's hatch (${c.groupHatch})`
        : h === now
          ? `✓ ${text}${c.inheritedHatch ? ' (inherited from group)' : ''}`
          : text,
    disabled: h === null && c.inheritedHatch,
  }));
  for (const o of clips) {
    if (canGroup(c, o)) items.push({ value: `group:${o.id}`, label: `Group with ${o.label}` });
  }
  items.push({ value: 'leave', label: 'Leave group', disabled: c.group === undefined });
  return items;
}

function menuEdit(c: Clip, value: string): ClipEdit | null {
  if (value === 'leave') return { clip: c.id, kind: 'group', with: null };
  if (value.startsWith('group:')) return { clip: c.id, kind: 'group', with: value.slice(6) };
  if (c.canHatch !== false && value.startsWith('hatch:')) {
    const h = value.slice(6);
    return { clip: c.id, kind: 'hatch', hatch: h === 'none' ? null : (h as Hatch) };
  }
  return null;
}

export interface ClipLaneProps {
  /** The clip as given. */
  raw: Clip;
  /** The clip as shown, which a drag previews. */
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
  ahead: string;
  onSelect(id: string): void;
  /** Runs `act` for a click no pointer made, while no gesture is held. */
  onClick(e: MouseEvent, act: () => void): void;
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
  const top = barTop(c, p.laneTop, p.laneH);
  const h = barHeight(c, p.laneH);
  const labelClip = `score-label-${useId().replace(/[^\w-]/g, '')}`;
  const cut = cutOf(c);
  const open = !Number.isFinite(shownEnd(c));
  const end = Math.min(shownEnd(c), duration);
  const fill = hueColor(c.hue);
  const factor = factorText(c.factor);
  const points = useMemo(
    () => (c.pending ? undefined : clipPolygon(c, scale, top, h, duration)),
    [c, scale, top, h, duration],
  );
  // Over its own track the body's outline only repeats the track's edges: it shows on hover,
  // focus or selection, and the passes shrink to ticks along the top.
  const track = c.skipped ? undefined : p.track;
  const tracked = track !== undefined;
  const label = c.pending
    ? `${c.label}, waiting for placement`
    : `${c.label}${factor && ` at ${factor}`}, starts ${seconds(c.start)}${c.skipped ? ', skipped' : c.locked ? ', anchored' : ''}`;
  const drawable = !c.skipped && !c.pending;
  const hatched = drawable && !c.unmatched;
  const hatchEnd = Math.min(c.cut?.at ?? duration, duration);
  const classes = [s.clip, p.selected && s.selected, c.locked && s.locked, tracked && s.tracked];
  const click = (e: MouseEvent) => p.onClick(e, () => p.onSelect(c.id));
  return (
    <g className={classes.filter(Boolean).join(' ')} data-skipped={c.skipped || undefined}>
      <defs>
        <clipPath id={labelClip}>
          <rect x={0} y={p.laneTop} width={labelW} height={p.laneH} />
        </clipPath>
      </defs>
      <title>{label}</title>
      {/* The label is the keyboard selection target when the clip body is outside the viewport. */}
      <text
        className={s.label}
        clipPath={`url(#${labelClip})`}
        x={6 + INDENT * (c.depth ?? 0)}
        y={top + h / 2 + 4}
        role={points ? undefined : 'button'}
        tabIndex={points ? undefined : 0}
        aria-hidden={points ? true : undefined}
        aria-current={!points && p.selected ? 'true' : undefined}
        aria-label={points ? undefined : label}
        onPointerDown={(e) => p.onBeginGroup(e, raw)}
        onClick={points ? undefined : click}
        onKeyDown={
          points
            ? undefined
            : (e) => {
                if (activates(e)) p.onKeyBody(e, raw);
              }
        }
      >
        {c.label}
        {c.pending && ' · waiting for placement'}
        {factor && <tspan className={s.factor}> {factor}</tspan>}
        {track?.channel && <tspan className={s.channel}> {track.channel}</tspan>}
      </text>
      <TrackLayers
        track={track}
        color={fill}
        x={labelW}
        w={WIDTH - labelW}
        band={{ y: p.laneTop + 1, h: p.laneH - 2 }}
        box={{ y: top, h }}
        fallback={c.skipped ? undefined : points}
        played={p.played}
        ahead={p.ahead}
        duration={duration}
      />
      {hatched && c.freezeBefore && bodyStart(c) > 0 && (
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
      {points && (
        // biome-ignore lint/a11y/useSemanticElements: an SVG shape cannot be a <button>
        <polygon
          className={c.skipped ? `${s.body} ${s.skipped}` : s.body}
          data-clip-bar={raw.id}
          points={points}
          fill={c.skipped ? 'none' : fill}
          pointerEvents={c.skipped ? 'all' : undefined}
          stroke={fill}
          role="button"
          tabIndex={0}
          aria-current={p.selected ? 'true' : undefined}
          aria-label={label}
          onPointerDown={(e) => p.onBegin(e, raw, 'body')}
          onClick={click}
          onKeyDown={(e) => p.onKeyBody(e, raw)}
        />
      )}
      {drawable &&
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
      {drawable && <ClipTicks clip={c} scale={scale} top={top} duration={duration} />}
      {drawable && c.inner && (
        <InnerMarks marks={c.inner} scale={scale} top={top} h={h} duration={duration} />
      )}
      {drawable && c.spread > 0 && (
        <rect
          className={s.spread}
          x={scale.x(c.start + (c.spreadAt ?? 0))}
          y={top + h + 2}
          width={scale.x(c.start + c.spread) - scale.x(c.start)}
          height={3}
          fill={fill}
        />
      )}
      {hatched && c.freezeAfter && !open && !cut && end < hatchEnd && (
        <rect
          className={s.hatch}
          x={Math.max(labelW, scale.x(end))}
          y={top}
          width={scale.x(hatchEnd) - Math.max(labelW, scale.x(end))}
          height={h}
          fill={fill}
          mask={hatchMask}
        />
      )}
      {drawable && !c.empty && <ClipHandles {...p} top={top} height={h} />}
      {p.selected && drawable && (
        <foreignObject
          x={Math.max(0, p.menuRight - MENU_W)}
          y={top - 2}
          width={MENU_W - 2}
          height={h + 4}
        >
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
    </g>
  );
}
