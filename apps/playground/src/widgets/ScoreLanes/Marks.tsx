import { type RefObject, useMemo, useRef } from 'react';
import {
  bodyStart,
  ELLIPSIS,
  JOIN,
  labelPrefixes,
  type MarkLabel,
  markKey,
  markLabels,
  marksIn,
  passEnd,
  rulerMarkLabels,
  type Scale,
  shownEnd,
  WIDTH,
} from './geometry';
import type { Clip, ScoreMark } from './index';
import s from './ScoreLanes.module.css';
import { useWidths } from './widths';

function visibleMarks(marks: readonly ScoreMark[], duration: number): Map<string, ScoreMark> {
  return new Map(marksIn(marks, duration).map((m) => [markKey(m), m]));
}

function MarkLabels(p: { labels: readonly MarkLabel[]; y: number }) {
  return p.labels.map((l) => (
    <text key={`${l.anchor} ${l.x}`} x={l.x} y={p.y} textAnchor={l.anchor} xmlSpace="preserve">
      {l.text}
    </text>
  ));
}

/** The labels of the score's own marks on its ruler, sized by the `probe` that `MarkLines` holds. */
export function useRulerMarks(marks: readonly ScoreMark[], scale: Scale, duration: number) {
  const probe = useRef<SVGTextElement>(null);
  const names = useMemo(
    () => [JOIN, ELLIPSIS, ...marks.flatMap((m) => labelPrefixes(m.label))],
    [marks],
  );
  const widthOf = useWidths(probe, names);
  const labels = useMemo(
    () => rulerMarkLabels(marks, scale, duration, widthOf),
    [marks, scale, duration, widthOf],
  );
  return { labels, probe };
}

/** Named times down the whole score, with their labels on the ruler. */
export function MarkLines(p: {
  probe: RefObject<SVGTextElement | null>;
  marks: readonly ScoreMark[];
  labels: readonly MarkLabel[];
  scale: Scale;
  duration: number;
  height: number;
}) {
  return (
    <g className={s.mark} aria-hidden>
      {[...visibleMarks(p.marks, p.duration)].map(([key, m]) => (
        <line key={key} x1={p.scale.x(m.at)} x2={p.scale.x(m.at)} y1={0} y2={p.height} />
      ))}
      <MarkLabels labels={p.labels} y={15} />
      <text ref={p.probe} xmlSpace="preserve" />
    </g>
  );
}

/** Half a notch's width: the least score units apart that two still show as two. */
const NOTCH_ROOM = 3;

/**
 * When each of a clip's ticks falls, every pass, up to `viewEnd`; where passes are less than `apart`
 * ms long, only in as many of them as start that far apart.
 */
export function tickTimes(c: Clip, viewEnd: number, apart = 0): number[] {
  const ticks = c.ticks ?? [];
  const end =
    c.tickPasses === undefined ? Math.min(shownEnd(c), passEnd(c)) : (c.cut?.at ?? Infinity);

  const out: number[] = [];
  const body = bodyStart(c);
  const first = c.tickStart === undefined ? body - (c.into ?? 0) : c.start + c.tickStart;
  const visibleFrom = Math.max(0, c.tickStart === undefined ? body : (c.tickFrom ?? c.start));
  const firstPass = c.pass > 0 ? Math.max(0, Math.floor((visibleFrom - first) / c.pass)) : 0;
  const passes =
    c.pass <= 0 ? 1 : c.tickStart === undefined ? c.passes + 1 : (c.tickPasses ?? Infinity);
  const every = c.pass > 0 ? Math.max(1, Math.ceil(apart / c.pass - 1e-9)) : 1;
  for (let i = firstPass; i < passes && first + i * c.pass <= Math.min(end, viewEnd); i += every)
    for (const at of ticks) {
      const t = first + i * c.pass + at;
      if (t >= visibleFrom - 1e-9 && t < end - 1e-9 && t <= viewEnd) out.push(t);
    }
  return out;
}

/** A clip's ticks: a notch on its top edge wherever one falls. */
export function ClipTicks(p: { clip: Clip; scale: Scale; top: number; duration: number }) {
  const apart = p.scale.t(NOTCH_ROOM) - p.scale.t(0);
  return <Notches times={tickTimes(p.clip, p.duration, apart)} scale={p.scale} top={p.top} />;
}

/** A notch hanging from `top` at each of `times`, score ms. */
export function Notches(p: { times: readonly number[]; scale: Scale; top: number }) {
  return (
    <>
      {[...new Set(p.times)].map((t) => {
        const x = p.scale.x(t);
        return (
          <path
            key={t}
            className={s.tick}
            d={`M${x - 3} ${p.top} L${x} ${p.top + 6} L${x + 3} ${p.top} Z`}
          />
        );
      })}
    </>
  );
}

/** Named times inside a clip or a header's bar: a line across it from `top`, `h` tall, labeled. */
export function InnerMarks(p: {
  marks: readonly ScoreMark[];
  scale: Scale;
  top: number;
  h: number;
  duration: number;
}) {
  const { marks, scale, duration } = p;
  const visible = useMemo(() => visibleMarks(marks, duration), [marks, duration]);
  const probe = useRef<SVGTextElement>(null);
  const names = useMemo(
    () => [JOIN, ELLIPSIS, ...marks.flatMap((m) => labelPrefixes(m.label))],
    [marks],
  );
  const widthOf = useWidths(probe, names);
  const labels = useMemo(() => {
    const room = { from: scale.x(0), to: WIDTH };
    return markLabels([...visible.values()], scale, 'after', 2, room, widthOf);
  }, [visible, scale, widthOf]);
  return (
    <g className={s.inner} aria-hidden>
      {[...visible].map(([key, m]) => (
        <line key={key} x1={scale.x(m.at)} x2={scale.x(m.at)} y1={p.top} y2={p.top + p.h} />
      ))}
      <MarkLabels labels={labels} y={p.top + p.h - 2} />
      <text ref={probe} xmlSpace="preserve" />
    </g>
  );
}
