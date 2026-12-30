import { hueColor } from '@msb235/blits-panel';
import { type KeyboardEvent, useEffect, useEffectEvent, useId, useMemo, useRef } from 'react';
import { ClipLane } from './ClipLane';
import { dragEdit, type Handle, limitEdit, stepEnd } from './drag';
import {
  blockEnd,
  bracketStep,
  clampScoreTime,
  groupBrackets,
  labelWidthOf,
  laneCount,
  RULER,
  scaleOf,
  WIDTH,
} from './geometry';
import { useAltHeld, useGesture } from './gesture';
import { HeaderLane } from './HeaderLane';
import type { Clip, Edge, ScoreLanesProps, ScoreMark } from './index';
import { activates, nudge, scoreKey } from './keys';
import { linkKey, linkTime } from './link';
import { MarkLines, useRulerMarks } from './Marks';
import { Ruler } from './Ruler';
import s from './ScoreLanes.module.css';
import { Strips } from './Strips';

const NO_MARKS: readonly ScoreMark[] = [];

/** The score, a lane per clip and header; closed, a thin strip per lane that scrubs. */
export function ScoreLanes(props: ScoreLanesProps) {
  const collapsed = props.open === false;
  const scrubbing = useRef(false);
  const onScrubbing = (active: boolean) => {
    if (active === scrubbing.current) return;
    scrubbing.current = active;
    props.onScrubbing?.(active);
  };
  const endScrub = useEffectEvent(() => onScrubbing(false));
  // biome-ignore lint/correctness/useExhaustiveDependencies: Replacing the score view releases its pointer.
  useEffect(() => () => endScrub(), [collapsed]);

  const playhead = clampScoreTime(props.playhead, props.duration);
  const shared = { ...props, playhead, onScrubbing };
  return collapsed ? <Strips {...shared} /> : <Lanes {...shared} />;
}

function Lanes(props: ScoreLanesProps) {
  const { clips, duration, playhead, selected, onSelect, onEdit, onScrub, previewEdit } = props;
  const laneH = props.laneHeight ?? 36;
  const labelW = labelWidthOf(props.labelWidth);
  const headers = props.headers ?? [];
  const lanes = laneCount(clips, headers);
  const height = RULER + lanes * laneH;
  const scale = useMemo(() => scaleOf(duration, WIDTH, labelW), [duration, labelW]);
  const marks = props.marks ?? NO_MARKS;
  const { labels: markLabels, probe } = useRulerMarks(marks, scale, duration);
  const svg = useRef<SVGSVGElement>(null);
  const uid = useId().replace(/[^\w-]/g, '');
  const g = useGesture({
    svg,
    revision: props.revision,
    clips,
    headers,
    scale,
    duration,
    height,
    labelW,
    laneH,
    onSelect,
    onEdit,
    onScrub,
    onScrubbing: props.onScrubbing,
  });
  const { drag, preview } = g;
  const linking = useAltHeld();

  const edited = useMemo(() => preview && previewEdit(preview), [preview, previewEdit]);
  /** The rows as drawn: a drag's preview while it makes an edit. Presses and keys act on `clips`. */
  const shown = edited ?? props;
  const given = useMemo(() => new Map(clips.map((c) => [c.id, c])), [clips]);

  const keyEdit = (e: KeyboardEvent, clip: Clip, handle: Handle) => {
    if (clip.skipped || !scoreKey(e)) return;
    const dt = nudge(e);
    const limit = e.key === 'Home' || e.key === 'End';
    if (dt === null && !limit) return;
    const edit =
      dt === null
        ? limitEdit(clip, handle, e.key === 'End')
        : handle === 'end'
          ? stepEnd(clip, dt > 0 ? 1 : -1)
          : dragEdit(clip, handle, dt);
    // A slider takes its keys at its bounds too; the body is a button, which leaves unused ones.
    if (edit || handle !== 'body') e.preventDefault();
    if (edit) onEdit(edit);
  };
  const keyBody = (e: KeyboardEvent, clip: Clip) => {
    if (activates(e)) {
      e.preventDefault();
      onSelect(clip.id);
    } else keyEdit(e, clip, 'body');
  };
  const edgeAt = (id: string, edge: Edge, mark?: string) => {
    const lane = shown.clips.find((x) => x.id === id) ?? shown.headers?.find((x) => x.id === id);
    if (!lane || lane.pending) return null;
    const time = linkTime(lane, edge, mark, duration);
    if (time === undefined) return null;
    return {
      x: scale.x(time),
      y: RULER + lane.lane * laneH + laneH / 2,
    };
  };
  const linkDrag = drag && 'link' in drag ? drag : null;
  const linkFrom = linkDrag ? edgeAt(linkDrag.link.clip, linkDrag.link.edge) : null;
  const groupDrag = drag && 'group' in drag ? drag : null;
  const brackets = groupBrackets(clips);
  const depths = Math.max(0, ...brackets.map((b) => b.depth + 1));
  const step = bracketStep(labelW, depths);
  const menuRight = labelW - 4 - depths * step;
  const hatchMask = `url(#${uid}-hatch)`;
  const played = `url(#${uid}-played)`;
  const ahead = `url(#${uid}-ahead)`;
  const playedWidth = scale.x(playhead);
  const dropLane = g.dropLane;

  return (
    // biome-ignore lint/a11y/useSemanticElements: an <svg> cannot be a <fieldset>
    <svg
      ref={svg}
      className={s.score}
      data-linking={linking || undefined}
      viewBox={`0 0 ${WIDTH} ${height}`}
      role="group"
      aria-label="score"
      onPointerMove={g.onMove}
      onPointerUp={g.onUp}
      onPointerCancel={g.reset}
      onLostPointerCapture={g.reset}
      onPointerDown={(e) => g.select(e, null)}
    >
      <defs>
        <pattern
          id={`${uid}-stripes`}
          width={7}
          height={7}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width={3} height={7} fill="#fff" />
        </pattern>
        <mask
          id={`${uid}-hatch`}
          maskUnits="userSpaceOnUse"
          x={0}
          y={0}
          width={WIDTH}
          height={height}
        >
          <rect width={WIDTH} height={height} fill={`url(#${uid}-stripes)`} />
        </mask>
        <clipPath id={`${uid}-played`}>
          <rect x={labelW} width={Math.max(0, playedWidth - labelW)} height={height} />
        </clipPath>
        <clipPath id={`${uid}-ahead`}>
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
        onBeginScrub={g.beginScrub}
        onScrub={onScrub}
      />
      {Array.from({ length: lanes }, (_, i) => (
        <line
          // biome-ignore lint/suspicious/noArrayIndexKey: lanes are positions
          key={i}
          className={s.laneLine}
          x1={0}
          x2={WIDTH}
          y1={RULER + (i + 1) * laneH}
          y2={RULER + (i + 1) * laneH}
        />
      ))}
      {dropLane !== null && (
        <rect className={s.drop} x={0} y={RULER + dropLane * laneH} width={labelW} height={laneH} />
      )}
      {brackets.map((b) => {
        const x = labelW - 4 - b.depth * step;
        const y0 = RULER + b.from * laneH + 6;
        const y1 = RULER + (b.to + 1) * laneH - 6;
        return (
          <path
            key={b.group}
            className={s.bracket}
            stroke={hueColor(b.hue)}
            d={`M${x - 4} ${y0} H${x} V${y1} H${x - 4}`}
          />
        );
      })}
      {shown.clips.map((c) => (
        <ClipLane
          key={c.id}
          raw={given.get(c.id) ?? c}
          clip={c}
          clips={clips}
          scale={scale}
          laneTop={RULER + c.lane * laneH}
          laneH={laneH}
          labelW={labelW}
          menuRight={menuRight}
          duration={duration}
          selected={c.id === selected}
          hatchMask={hatchMask}
          track={props.tracks?.get(c.id)}
          played={played}
          ahead={ahead}
          onSelect={onSelect}
          onClick={g.click}
          onBegin={g.begin}
          onBeginGroup={g.beginGroup}
          onKeyEdit={keyEdit}
          onKeyBody={keyBody}
          onEdit={onEdit}
        />
      ))}
      {shown.headers?.map((h) => (
        <HeaderLane
          key={h.id}
          header={h}
          scale={scale}
          laneTop={RULER + h.lane * laneH}
          laneH={laneH}
          blockBottom={RULER + (blockEnd(h, clips, headers) + 1) * laneH}
          labelW={labelW}
          duration={duration}
          selected={h.id === selected}
          hatchMask={hatchMask}
          track={props.tracks?.get(h.id)}
          played={played}
          ahead={ahead}
          onSelect={onSelect}
          onPress={g.select}
          onFold={props.onFold}
          onLink={g.beginHeaderLink}
        />
      ))}
      {shown.links.map((l) => {
        const a = edgeAt(l.from.clip, l.from.edge, l.from.mark);
        const b = edgeAt(l.to.clip, l.to.edge, l.to.mark);
        if (!a || !b) return null;
        const midY = (a.y + b.y) / 2;
        return (
          <path
            key={linkKey(l)}
            className={l.join ? `${s.link} ${l.join === 'all' ? s.linkAll : s.linkAny}` : s.link}
            d={`M${b.x} ${b.y} C ${b.x} ${midY}, ${a.x} ${midY}, ${a.x} ${a.y}`}
          />
        );
      })}
      {linkDrag && linkFrom && (
        <line className={s.link} x1={linkFrom.x} y1={linkFrom.y} x2={linkDrag.x} y2={linkDrag.y} />
      )}
      {groupDrag && (
        <text className={s.ghost} x={groupDrag.x + 8} y={groupDrag.y + 4}>
          {groupDrag.label}
        </text>
      )}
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
