import {
  type PointerEvent as ReactPointerEvent,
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
 * Where the floating panel sits and whether it is open, kept across reloads: `move` puts it
 * somewhere, `drag` is the pointer-down handler of the surface that moves it, and `ref` goes on
 * the pill or window, whose size keeps all of it on screen as it and the viewport change.
 */
export function usePlace() {
  const [kept, setKept] = useState(placed);
  const openNow = useRef(kept.open);
  const [el, ref] = useState<HTMLElement | null>(null);
  // Until it is measured, enough of a corner to grab.
  const [size, setSize] = useState<Size>({ w: 120, h: 40 });
  const [view, setView] = useState(viewport);

  useLayoutEffect(() => {
    if (el === null) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setSize((s) => (s.w === r.width && s.h === r.height ? s : { w: r.width, h: r.height }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [el]);

  useEffect(() => {
    const resized = () => setView(viewport());
    addEventListener('resize', resized);
    return () => removeEventListener('resize', resized);
  }, []);

  const place = { ...kept, ...onScreen(kept.x, kept.y, size, view) };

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
      const measured = el?.getBoundingClientRect();
      const box = measured ? { w: measured.width, h: measured.height } : size;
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

  return { place, move, drag, ref };
}
