import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const pixels = { tick: 9, lane: 10 } as const;
type Style = keyof typeof pixels;

export const labelSegments = (text: string) =>
  Array.from(graphemes.segment(text), ({ segment }) => segment);

const estimate = (text: string, style: Style) => labelSegments(text).length * pixels[style];

function measure(probe: SVGTextElement, cache: Map<string, number>, text: string) {
  const cached = cache.get(text);
  if (cached !== undefined) return cached;
  probe.textContent = text;
  const width = probe.getComputedTextLength();
  if (width > 0) cache.set(text, width);
  return width;
}

interface Fit {
  text: string;
  room: number;
  label: string;
  segments: readonly string[];
}

/** Read SVG advances after the probe is committed, reusing the result across live frames. */
export function usePlanWidths() {
  const tick = useRef<SVGTextElement>(null);
  const lane = useRef<SVGTextElement>(null);
  const widths = useRef({ tick: new Map<string, number>(), lane: new Map<string, number>() });
  const fits = useRef(new Map<string, Fit>());
  const [, redraw] = useState(0);
  const ticks = new Map<string, number>();
  const lanes = new Map<string, Fit>();

  const tickWidth = (text: string) => {
    if (text.length === 0) return 0;
    const cached = widths.current.tick.get(text);
    if (cached !== undefined) return cached;
    const width = estimate(text, 'tick');
    ticks.set(text, width);
    return width;
  };

  const laneLabel = (key: string, text: string, segments: readonly string[], room: number) => {
    const cached = fits.current.get(key);
    if (cached?.text === text && cached.room === room) return cached.label;
    const count = Math.floor(room / pixels.lane);
    const label =
      segments.length <= count
        ? text
        : count > 0
          ? `${segments.slice(0, count - 1).join('')}…`
          : '';
    lanes.set(key, { text, room, label, segments });
    return label;
  };

  useLayoutEffect(() => {
    let changed = false;
    const tickProbe = tick.current;
    if (tickProbe?.getComputedTextLength && ticks.size > 0) {
      for (const [text, fallback] of ticks) {
        const width = measure(tickProbe, widths.current.tick, text);
        if (width > 0 && width !== fallback) changed = true;
      }
      tickProbe.textContent = '';
    }
    const laneProbe = lane.current;
    if (laneProbe?.getComputedTextLength && lanes.size > 0) {
      const widthOf = (text: string) => measure(laneProbe, widths.current.lane, text);
      for (const [key, { text, room, label, segments }] of lanes) {
        const full = widthOf(text);
        if (full <= 0) continue;
        let fitted = text;
        if (full > room) {
          fitted = '';
          for (let end = segments.length - 1; end >= 0; end--) {
            const prefix = `${segments.slice(0, end).join('')}…`;
            if (widthOf(prefix) <= room) {
              fitted = prefix;
              break;
            }
          }
        }
        fits.current.set(key, { text, room, label: fitted, segments });
        if (fitted !== label) changed = true;
      }
      laneProbe.textContent = '';
    }
    if (changed) redraw((value) => value + 1);
  });

  useEffect(() => {
    const fonts = tick.current?.ownerDocument.fonts;
    const reload = () => {
      widths.current.tick.clear();
      widths.current.lane.clear();
      fits.current.clear();
      redraw((value) => value + 1);
    };
    fonts?.addEventListener('loadingdone', reload);
    return () => fonts?.removeEventListener('loadingdone', reload);
  }, []);
  return { tick, lane, tickWidth, laneLabel };
}
