import { hueColor } from '@msb235/blits-panel';
import { type ComponentProps, type KeyboardEvent, useLayoutEffect, useRef } from 'react';
import { BUS_LABEL, bracketText, clipped, layoutOf, METER, RULE_BOX, STRIP_LABEL } from './layout';
import s from './MixerDesk.module.css';
import type { Desk } from './types';

export interface MixerDeskProps {
  desk: Desk;
  /** The room across; a desk whose strips do not fit grows wider. */
  width: number;
  /** The selected strip's or group's id. */
  selected?: string | null;
  onSelect?: (id: string | null) => void;
}

const TAP = 5;
const unit = (v: number) => Math.min(1, Math.max(0, v));
/** A strip's or group's name, with its fault in words, since color and dashes alone do not reach everyone. */
const named = (name: string, faulted: boolean | undefined) => (faulted ? `${name}, faulted` : name);
const colorOf = (hue: number | undefined) =>
  hue === undefined ? 'var(--wzl-fg-muted)' : hueColor(hue);

/** How long `label` runs unsqueezed; 0 where it cannot be measured, as in a hidden desk. */
function lengthOf(label: SVGTextElement): number {
  try {
    return label.getComputedTextLength?.() ?? 0;
  } catch {
    return 0;
  }
}

function fit(label: SVGTextElement, room: number) {
  label.removeAttribute('textLength');
  if (lengthOf(label) > room) label.setAttribute('textLength', String(room));
}

/** Text squeezed to `room` px where it is wider. Every visible label on the desk is one, so none runs
 *  into its neighbor; a name may be clipped first, a number or a rule never. */
function FittedText({
  text,
  room,
  title,
  ...props
}: ComponentProps<'text'> & { text: string; room: number; title?: string }) {
  const ref = useRef<SVGTextElement>(null);
  const roomNow = useRef(room);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `text` is measured off the element
  useLayoutEffect(() => {
    roomNow.current = room;
    if (ref.current) fit(ref.current, room);
  }, [text, room]);
  // Apart from the fit above, so a live number's new text does not subscribe again.
  useLayoutEffect(() => {
    const label = ref.current;
    if (!label) return;
    const refit = () => fit(label, roomNow.current);
    const fonts = document.fonts;
    fonts?.addEventListener('loadingdone', refit);
    // A hidden desk measures nothing; its svg gains a size as it is shown.
    const shown = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(refit);
    if (label.ownerSVGElement) shown?.observe(label.ownerSVGElement);
    return () => {
      fonts?.removeEventListener('loadingdone', refit);
      shown?.disconnect();
    };
  }, []);
  return (
    <text {...props} ref={ref} lengthAdjust="spacingAndGlyphs">
      {title !== undefined && <title>{title}</title>}
      {text}
    </text>
  );
}

export function MixerDesk({ desk, width, selected, onSelect }: MixerDeskProps) {
  const at = layoutOf(desk, width);
  const pick = (id: string | null) => onSelect?.(id);
  /** The strip or group Space went down on, picked as it comes up, as a native button is. */
  const pressed = useRef<string | null>(null);
  const button = (id: string, label: string) =>
    onSelect
      ? {
          role: 'button',
          tabIndex: 0,
          'aria-label': label,
          'aria-pressed': selected === id,
          onClick: () => pick(id),
          onKeyDown: (e: KeyboardEvent) => {
            if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Escape') return;
            e.preventDefault();
            pressed.current = e.key === ' ' ? id : null;
            if (e.key === 'Escape') pick(null);
            if (e.key === 'Enter' && !e.repeat) pick(id);
          },
          onKeyUp: (e: KeyboardEvent) => {
            if (e.key !== ' ' || pressed.current !== id) return;
            pressed.current = null;
            pick(id);
          },
          onBlur: () => {
            pressed.current = null;
          },
        }
      : { 'aria-label': label };
  const meterTop = at.busBottom + 2;
  const meterHeight = METER - 6;
  const ruleLeft = at.ruleX + 6;
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the strips and brackets take keys; this only clears
    <svg
      className={s.desk}
      width={at.width}
      height={at.height}
      aria-label="mixer desk"
      onClick={onSelect && ((e) => e.target === e.currentTarget && pick(null))}
    >
      {desk.strips.map((st) => {
        const x = at.x.get(st.id) ?? 0;
        return (
          <g
            key={st.id}
            className={selected === st.id ? `${s.strip} ${s.picked}` : s.strip}
            data-strip={st.id}
            {...button(st.id, named(`voice ${st.label}`, st.faulted))}
          >
            <title>{named(st.detail ? `${st.label} · ${st.detail}` : st.label, st.faulted)}</title>
            <rect
              className={s.hit}
              x={x - at.pitch / 2 + 1}
              y={at.stripTop - STRIP_LABEL}
              width={at.pitch - 2}
              height={at.height - at.stripTop + STRIP_LABEL - 4}
              rx={3}
            />
          </g>
        );
      })}
      {desk.buses.map((b) => {
        const y = at.y.get(b.id) ?? 0;
        return (
          <g key={b.id} data-bus={b.id}>
            <FittedText
              className={s.busLabel}
              x={BUS_LABEL - 6}
              y={y + 4}
              room={BUS_LABEL - 6}
              title={b.label}
              text={clipped(b.label, 8)}
            />
            <line
              className={s.bus}
              x1={BUS_LABEL - 2}
              x2={ruleLeft}
              y1={y}
              y2={y}
              pointerEvents="none"
            />
            <path
              className={s.busEnd}
              pointerEvents="none"
              d={`M ${ruleLeft - 5} ${y - 4} L ${ruleLeft} ${y} L ${ruleLeft - 5} ${y + 4}`}
            />
            <rect
              className={s.rule}
              x={ruleLeft}
              y={y - 14}
              width={RULE_BOX - 10}
              height={28}
              rx={3}
            />
            <FittedText
              className={s.ruleText}
              x={ruleLeft + 5}
              y={y - 3}
              room={RULE_BOX - 20}
              title={b.rule}
              text={b.rule}
            />
            {b.swatch && (
              <rect
                className={s.swatch}
                x={ruleLeft + 5}
                y={y + 2}
                width={9}
                height={9}
                fill={b.swatch}
              />
            )}
            {b.value !== undefined && (
              <FittedText
                className={s.value}
                x={ruleLeft + RULE_BOX - 15}
                y={y + 10}
                room={RULE_BOX - (b.swatch ? 33 : 20)}
                title={b.value}
                text={b.value}
              />
            )}
          </g>
        );
      })}
      {(desk.groups ?? []).map((g) => {
        const k = at.brackets.get(g.id);
        if (!k) return null;
        const level = g.level === undefined ? '' : ` ${g.level.toFixed(2)}`;
        const title = named(`${g.label}${level}`, g.faulted);
        const text = bracketText(g.label, g.level, k.x1 - k.x0);
        return (
          <g
            key={g.id}
            className={selected === g.id ? `${s.bracket} ${s.picked}` : s.bracket}
            data-group={g.id}
            {...button(g.id, `group ${title}`)}
          >
            <title>{title}</title>
            <rect className={s.hit} x={k.x0} y={k.y - 14} width={k.x1 - k.x0} height={18} />
            <path
              className={g.faulted ? `${s.bracketLine} ${s.faulted}` : s.bracketLine}
              d={`M ${k.x0} ${k.y + 4} V ${k.y} H ${k.x1} V ${k.y + 4}`}
              stroke={colorOf(g.hue)}
            />
            <FittedText
              className={g.faulted ? `${s.bracketText} ${s.faulted}` : s.bracketText}
              x={(k.x0 + k.x1) / 2}
              y={k.y - 3}
              room={k.x1 - k.x0}
              text={text}
            />
          </g>
        );
      })}
      {desk.strips.map((st) => {
        const x = at.x.get(st.id) ?? 0;
        const stroke = st.faulted ? 'var(--wzl-danger)' : colorOf(st.hue);
        const lit = st.level === undefined ? 1 : unit(st.level);
        const fill = st.level === undefined ? 0 : meterHeight * unit(st.level);
        return (
          <g key={st.id} pointerEvents="none">
            <FittedText
              className={st.faulted ? `${s.stripLabel} ${s.faulted}` : s.stripLabel}
              transform={`translate(${x + 4} ${at.stripTop - 6}) rotate(-90)`}
              room={STRIP_LABEL - 6}
              text={clipped(st.label, 13)}
            />
            <line
              className={st.faulted ? `${s.stripLine} ${s.faulted}` : s.stripLine}
              x1={x}
              x2={x}
              y1={at.stripTop - 2}
              y2={meterTop}
              stroke={stroke}
            />
            {[...new Set(st.taps)].map((bus) => {
              const y = at.y.get(bus);
              return y === undefined ? null : (
                <circle
                  key={bus}
                  className={s.tap}
                  cx={x}
                  cy={y}
                  r={TAP}
                  stroke={stroke}
                  fill={stroke}
                  fillOpacity={lit}
                />
              );
            })}
            <rect
              className={s.well}
              x={x - 5}
              y={meterTop}
              width={10}
              height={meterHeight}
              rx={2}
            />
            {fill > 0 && (
              <rect
                x={x - 5}
                y={meterTop + meterHeight - fill}
                width={10}
                height={fill}
                rx={2}
                fill={stroke}
              />
            )}
            <FittedText
              className={s.readout}
              x={x}
              y={meterTop + meterHeight + 13}
              room={at.pitch - 2}
              text={st.level === undefined ? '' : st.level.toFixed(2)}
            />
          </g>
        );
      })}
    </svg>
  );
}
