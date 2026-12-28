import { type RefObject, useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { estimatedWidth } from './geometry';

const NONE: ReadonlyMap<string, number> = new Map();

/**
 * How wide each of `texts` is in score units as `probe`, an empty `<text>` in their style, renders
 * it: measured once that is on the page, and again as fonts load. Any other text, and all of them
 * until then or where the browser gives no measure, is estimated.
 */
export function useWidths(
  probe: RefObject<SVGTextElement | null>,
  texts: readonly string[],
): (text: string) => number {
  const [widths, setWidths] = useState(NONE);
  const key = useMemo(() => JSON.stringify(texts), [texts]);
  useLayoutEffect(() => {
    const el = probe.current;
    const wanted = JSON.parse(key) as string[];
    if (!el?.getComputedTextLength || wanted.length === 0) return;
    const measure = () => {
      const next = new Map<string, number>();
      for (const text of wanted) {
        el.textContent = text;
        const width = el.getComputedTextLength();
        if (width > 0) next.set(text, width);
      }
      el.textContent = '';
      setWidths(next.size > 0 ? next : NONE);
    };
    measure();
    const fonts = document.fonts;
    fonts?.addEventListener('loadingdone', measure);
    return () => fonts?.removeEventListener('loadingdone', measure);
  }, [probe, key]);
  return useCallback((text) => widths.get(text) ?? estimatedWidth(text), [widths]);
}
