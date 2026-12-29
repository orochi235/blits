import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const pixels = { tick: 9, lane: 10 } as const;
type Style = keyof typeof pixels;

export const labelSegments = (text: string) =>
  Array.from(graphemes.segment(text), ({ segment }) => segment);

const estimate = (text: string, style: Style) => labelSegments(text).length * pixels[style];

/** Read SVG advances after the probe is committed, reusing the result across live frames. */
export function usePlanWidths() {
  const tick = useRef<SVGTextElement>(null);
  const lane = useRef<SVGTextElement>(null);
  const cache = useRef({ tick: new Map<string, number>(), lane: new Map<string, number>() });
  const [, redraw] = useState(0);
  const wanted = { tick: new Set<string>(), lane: new Set<string>() };
  const width = (style: Style, text: string) => {
    if (text.length === 0) return 0;
    const measured = cache.current[style].get(text);
    if (measured !== undefined) return measured;
    wanted[style].add(text);
    return estimate(text, style);
  };

  useLayoutEffect(() => {
    let changed = false;
    for (const [style, probe] of [
      ['tick', tick.current],
      ['lane', lane.current],
    ] as const) {
      if (!probe?.getComputedTextLength || wanted[style].size === 0) continue;
      for (const text of wanted[style]) {
        probe.textContent = text;
        const measured = probe.getComputedTextLength();
        if (measured > 0) {
          cache.current[style].set(text, measured);
          if (measured !== estimate(text, style)) changed = true;
        }
      }
      probe.textContent = '';
    }
    if (changed) redraw((value) => value + 1);
  });

  useEffect(() => {
    const fonts = tick.current?.ownerDocument.fonts;
    const reload = () => {
      cache.current.tick.clear();
      cache.current.lane.clear();
      redraw((value) => value + 1);
    };
    fonts?.addEventListener('loadingdone', reload);
    return () => fonts?.removeEventListener('loadingdone', reload);
  }, []);
  return { tick, lane, width };
}
