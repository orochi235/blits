import { type RefObject, useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { Size } from './Explainer';

/** Whether media query `query` matches, as it changes. */
export function useMedia(query: string): boolean {
  const subscribe = useCallback(
    (changed: () => void) => {
      if (typeof matchMedia === 'undefined') return () => undefined;
      const list = matchMedia(query);
      list.addEventListener('change', changed);
      return () => list.removeEventListener('change', changed);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => typeof matchMedia !== 'undefined' && matchMedia(query).matches,
    () => false,
  );
}

export const useReducedMotion = (): boolean => useMedia('(prefers-reduced-motion: reduce)');

/** Whether the page is dark, which a canvas reading the site's colors redraws for. */
export const useDark = (): boolean => useMedia('(prefers-color-scheme: dark)');

const pixelRatio = () => (typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);

export function usePixelRatio(): number {
  const ratio = useSyncExternalStore(subscribeToPixelRatio, pixelRatio, () => 1);
  return ratio;
}

function subscribeToPixelRatio(changed: () => void): () => void {
  if (typeof matchMedia === 'undefined') return () => undefined;
  let query = matchMedia(`(resolution: ${pixelRatio()}dppx)`);
  const update = () => {
    query.removeEventListener('change', update);
    query = matchMedia(`(resolution: ${pixelRatio()}dppx)`);
    query.addEventListener('change', update);
    changed();
  };
  query.addEventListener('change', update);
  return () => query.removeEventListener('change', update);
}

/** A stage, its controls, and its caption fit a window about 800 px tall together. */
const MAX_STAGE_H = 400;

export function useWidth(ref: RefObject<HTMLElement | null>, aspect: number, minHeight = 0): Size {
  const [size, setSize] = useState<Size>({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current?.parentElement;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.floor(entry?.contentRect.width ?? 0);
      setSize({ w, h: Math.min(MAX_STAGE_H, Math.max(minHeight, Math.round(w * aspect))) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, aspect, minHeight]);
  return size;
}

/** Whether the window has focus: a page behind another app stops playing, as one scrolled away does. */
export function useFocused(): boolean {
  const [on, setOn] = useState(() => typeof document === 'undefined' || document.hasFocus());
  useEffect(() => {
    const focus = () => setOn(true);
    const blur = () => setOn(false);
    window.addEventListener('focus', focus);
    window.addEventListener('blur', blur);
    setOn(document.hasFocus());
    return () => {
      window.removeEventListener('focus', focus);
      window.removeEventListener('blur', blur);
    };
  }, []);
  return on;
}

export function useVisible(ref: RefObject<HTMLElement | null>): boolean {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      const latest = entries.at(-1);
      if (latest) setOn(latest.isIntersecting);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return on;
}
