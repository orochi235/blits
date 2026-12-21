import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

const PLACE = 'blits-panel:place';

export interface Place {
  x: number;
  y: number;
  open: boolean;
}

interface Point {
  x: number;
  y: number;
}

interface Size {
  w: number;
  h: number;
}

/** Where the window was left, kept per viewer; the corner when nothing was kept. */
function placed(): Place {
  try {
    const kept = JSON.parse(localStorage.getItem(PLACE) ?? 'null');
    if (kept && typeof kept.x === 'number' && typeof kept.y === 'number') return kept;
  } catch {}
  return { x: 16, y: 16, open: false };
}
function keep(p: Place) {
  try {
    localStorage.setItem(PLACE, JSON.stringify(p));
  } catch {}
}

function viewport(): Size {
  return {
    w: typeof innerWidth === 'number' ? innerWidth : 1024,
    h: typeof innerHeight === 'number' ? innerHeight : 768,
  };
}

/**
 * Where a `size` box at (x, y) goes so all of it is in `view`, or its top left corner where it is
 * larger than the view.
 */
export function onScreen(x: number, y: number, size: Size, view: Size): { x: number; y: number } {
  return {
    x: Math.min(Math.max(0, x), Math.max(0, view.w - size.w)),
    y: Math.min(Math.max(0, y), Math.max(0, view.h - size.h)),
  };
}

/**
 * Where the block that `el`'s `left` and `top` count from sits in the viewport: its corner, unless
 * an ancestor's transform, filter or containment makes that ancestor the block.
 */
function originOf(el: HTMLElement, r: DOMRect): Point {
  const applied = (v: string) => Number.parseFloat(v) || 0;
  return { x: r.left - applied(el.style.left), y: r.top - applied(el.style.top) };
}

/**
 * Where the floating panel sits and whether it is open, kept across reloads: `move` puts it
 * somewhere, `drag` is the pointer-down handler of the surface that moves it, and `ref` and
 * `style` go on the pill or window, whose size keeps all of it on screen as it and the viewport
 * change. `place` is in viewport coordinates, and `style` in those of the block it is fixed to.
 */
export function usePlace() {
  const [kept, setKept] = useState(placed);
  const openNow = useRef(kept.open);
  const [el, ref] = useState<HTMLElement | null>(null);
  // Until it is measured, enough of a corner to grab.
  const [size, setSize] = useState<Size>({ w: 120, h: 40 });
  const [view, setView] = useState(viewport);
  const [origin, setOrigin] = useState<Point>({ x: 0, y: 0 });

  /** Reads where the panel is, and answers its size. */
  const measure = useCallback((el: HTMLElement): Size => {
    const r = el.getBoundingClientRect();
    const now = { w: r.width, h: r.height };
    setSize((s) => (s.w === now.w && s.h === now.h ? s : now));
    const o = originOf(el, r);
    // A box's rounding to device pixels is no move.
    setOrigin((was) => (Math.abs(was.x - o.x) < 0.5 && Math.abs(was.y - o.y) < 0.5 ? was : o));
    return now;
  }, []);

  useLayoutEffect(() => {
    if (el === null) return;
    const again = () => {
      measure(el);
    };
    again();
    // The block it is fixed to can scroll, or move as the page is laid out again.
    addEventListener('resize', again);
    addEventListener('scroll', again, { capture: true, passive: true });
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(again);
    watch?.observe(el);
    return () => {
      removeEventListener('resize', again);
      removeEventListener('scroll', again, { capture: true });
      watch?.disconnect();
    };
  }, [el, measure]);

  useEffect(() => {
    const resized = () => setView(viewport());
    addEventListener('resize', resized);
    return () => removeEventListener('resize', resized);
  }, []);

  const place = { ...kept, ...onScreen(kept.x, kept.y, size, view) };
  const style = { left: place.x - origin.x, top: place.y - origin.y };

  const save = (open: boolean, x: number, y: number, box: Size, view: Size) => {
    const next = { ...onScreen(x, y, box, view), open };
    openNow.current = open;
    setKept(next);
    keep(next);
  };
  const move = (open: boolean) => {
    const next = { ...kept, open };
    openNow.current = open;
    setKept(next);
    keep(next);
  };

  // The pointer moving the panel: another pressed meanwhile neither moves it nor ends the drag.
  const dragging = useRef<{ target: HTMLElement; stop(): void } | null>(null);
  useLayoutEffect(() => {
    const active = dragging.current;
    if (active !== null && !el?.contains(active.target)) active.stop();
  });
  useLayoutEffect(() => () => dragging.current?.stop(), []);
  const drag = (ev: ReactPointerEvent) => {
    if (ev.button !== 0 || dragging.current !== null) return;
    const target = ev.currentTarget as HTMLElement;
    const control =
      ev.target instanceof Element
        ? ev.target.closest(
            'a[href], button, input, label, select, summary, textarea, [role="button"], [role="link"], [tabindex], [contenteditable]:not([contenteditable="false"])',
          )
        : null;
    // Only one inside the surface: what the host wraps the panel in takes no press from it.
    if (control !== null && control !== target && target.contains(control)) return;
    const id = ev.pointerId;
    const from = { x: ev.clientX - place.x, y: ev.clientY - place.y };
    target.setPointerCapture?.(id);
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      // Letting go of the button that began the drag is a move while another is still down.
      if ((e.buttons & 1) === 0) return stop();
      const box = el === null ? size : measure(el);
      save(openNow.current, e.clientX - from.x, e.clientY - from.y, box, viewport());
    };
    const stop = () => {
      dragging.current = null;
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onUp);
      target.removeEventListener('lostpointercapture', onUp);
      if (target.hasPointerCapture?.(id)) target.releasePointerCapture(id);
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId === id) stop();
    };
    dragging.current = { target, stop };
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
    target.addEventListener('pointercancel', onUp);
    target.addEventListener('lostpointercapture', onUp);
  };

  return { place, style, move, drag, ref };
}
