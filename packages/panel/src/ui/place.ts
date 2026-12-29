import {
  createElement,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { enterTopLayer, raiseOverlays, restackPanel } from '../overlay.js';

const PLACE = 'blits-panel:place';
const ATTACHMENT = 'blits-panel-attachment';

/** Custom element reactions also fire for same-task moves and across shadow roots. */
export function PanelAttachment() {
  return createElement(ATTACHMENT, { hidden: true });
}

function defineAttachment(doc: Document) {
  const view = doc.defaultView;
  if (!view?.customElements || view.customElements.get(ATTACHMENT)) return;
  view.customElements.define(
    ATTACHMENT,
    class extends view.HTMLElement {
      connectedCallback() {
        this.dispatchEvent(new view.Event('blits-panel-connect'));
      }
      disconnectedCallback() {
        this.dispatchEvent(new view.Event('blits-panel-disconnect'));
      }
    },
  );
}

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

type View = Point & Size;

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

/** The part of the page's viewport that shows: all of it, until a pinch zooms in on some. */
function viewport(): View {
  const v = globalThis.visualViewport;
  if (v) return { x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height };
  return {
    x: 0,
    y: 0,
    w: typeof innerWidth === 'number' ? innerWidth : 1024,
    h: typeof innerHeight === 'number' ? innerHeight : 768,
  };
}

/** The layout viewport, which fixed boxes sit in. It excludes classic scrollbars and stays full-size under pinch zoom. */
function layoutViewport(): Size {
  const doc = globalThis.document;
  // In quirks mode the body has the viewport's size, and the root the page's.
  const root = doc?.scrollingElement ?? doc?.documentElement;
  return {
    w: root?.clientWidth || (typeof innerWidth === 'number' ? innerWidth : 1024),
    h: root?.clientHeight || (typeof innerHeight === 'number' ? innerHeight : 768),
  };
}

/** `v` held between two bounds, given in either order. */
function within(v: number, a: number, b: number): number {
  return Math.min(Math.max(v, Math.min(a, b)), Math.max(a, b));
}

/**
 * Where a `size` box at (x, y) goes so all of it is in `view`, or so it covers the view where it is
 * larger, which leaves a zoomed-in reader free to pan across it.
 */
export function onScreen(x: number, y: number, size: Size, view: View): Point {
  return {
    x: within(x, view.x, view.x + view.w - size.w),
    y: within(y, view.y, view.y + view.h - size.h),
  };
}

/**
 * How high the part of the page that shows is with no zoom. An on-screen keyboard takes from it, in most
 * browsers without the layout viewport changing.
 */
function visibleHeight(): number {
  const v = globalThis.visualViewport;
  return v ? Math.round(v.height * (v.scale || 1)) : viewport().h;
}

/**
 * Where a `size` box left at (x, y) shows: on the page's `layout` viewport first, so one that has grown
 * since stays put as a zoomed-in reader pans across it, then on the `view` of it that shows.
 */
export function shownAt(x: number, y: number, size: Size, layout: Size, view: View): Point {
  const on = onScreen(x, y, size, { x: 0, y: 0, ...layout });
  return onScreen(on.x, on.y, size, view);
}

/**
 * Where the block that `el`'s `left` and `top` count from sits in the viewport, in a browser without
 * popovers: its corner, unless an ancestor's transform, filter or containment makes that ancestor the
 * block. A scale is not undone.
 */
function originOf(el: HTMLElement, r: DOMRect): Point {
  const applied = (v: string) => Number.parseFloat(v) || 0;
  return { x: r.left - applied(el.style.left), y: r.top - applied(el.style.top) };
}

/**
 * Where the floating panel sits and whether it is open, kept across reloads: `move` puts it
 * somewhere, `drag` is the pointer-down handler of the surface that moves it, and `ref` and
 * `style` go on the pill or window, whose size keeps all of it on screen as it and the viewport
 * change. The element with `ref` is a manual popover, shown here: in the top layer the viewport places
 * it, whatever its host does. `place` is in viewport coordinates, and `style` in those of the block it
 * is fixed to, which without popovers can be an ancestor.
 */
export function usePlace(modal: number) {
  const [kept, setKept] = useState(placed);
  const openNow = useRef(kept.open);
  const [el, ref] = useState<HTMLElement | null>(null);
  // Until it is measured, enough of a corner to grab.
  const [size, setSize] = useState<Size>({ w: 120, h: 40 });
  const [view, setView] = useState(viewport);
  const [layout, setLayout] = useState(layoutViewport);
  const [visible, setVisible] = useState(visibleHeight);
  const [origin, setOrigin] = useState<Point>({ x: 0, y: 0 });

  /** Whether it is in the top layer. */
  const top = useRef(false);

  /** Reads where the panel is, and answers its size. */
  const measure = useCallback((el: HTMLElement): Size => {
    const r = el.getBoundingClientRect();
    const now = { w: r.width, h: r.height };
    setSize((s) => (s.w === now.w && s.h === now.h ? s : now));
    const o = top.current ? { x: 0, y: 0 } : originOf(el, r);
    // A box's rounding to device pixels is no move.
    setOrigin((was) => (Math.abs(was.x - o.x) < 0.5 && Math.abs(was.y - o.y) < 0.5 ? was : o));
    return now;
  }, []);

  // The pointer moving the panel: another pressed meanwhile neither moves it nor ends the drag.
  const dragging = useRef<{ target: HTMLElement; stop(): void } | null>(null);

  useLayoutEffect(() => {
    if (el === null) return;
    const again = () => {
      // Each time, since a page that takes its host out and puts it back closes it.
      const entered = enterTopLayer(el);
      top.current = entered !== undefined;
      // Its own event of this stays in a shadow root, where the overlays do not hear it.
      if (entered) raiseOverlays();
      measure(el);
    };
    const doc = el.ownerDocument;
    const restack = () => restackPanel(el);
    doc.addEventListener('fullscreenchange', restack);
    again();
    // The block it is fixed to can scroll, or move as the page is laid out again.
    addEventListener('resize', again);
    addEventListener('scroll', again, { capture: true, passive: true });
    defineAttachment(doc);
    const attachment = el.querySelector(ATTACHMENT);
    const detach = () => dragging.current?.stop();
    attachment?.addEventListener('blits-panel-connect', again);
    attachment?.addEventListener('blits-panel-disconnect', detach);
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(again);
    watch?.observe(el);
    return () => {
      doc.removeEventListener('fullscreenchange', restack);
      removeEventListener('resize', again);
      removeEventListener('scroll', again, { capture: true });
      attachment?.removeEventListener('blits-panel-connect', again);
      attachment?.removeEventListener('blits-panel-disconnect', detach);
      watch?.disconnect();
    };
  }, [el, measure]);

  const previousModal = useRef(modal);
  useLayoutEffect(() => {
    if (previousModal.current === modal) return;
    previousModal.current = modal;
    if (el !== null) restackPanel(el);
  }, [el, modal]);

  useEffect(() => {
    const resized = () => {
      setView(viewport());
      setLayout(layoutViewport());
      setVisible(visibleHeight());
    };
    const visual = globalThis.visualViewport;
    addEventListener('resize', resized);
    visual?.addEventListener('resize', resized);
    visual?.addEventListener('scroll', resized);
    return () => {
      removeEventListener('resize', resized);
      visual?.removeEventListener('resize', resized);
      visual?.removeEventListener('scroll', resized);
    };
  }, []);

  const place = { ...kept, ...shownAt(kept.x, kept.y, size, layout, view) };
  const style = {
    left: place.x - origin.x,
    top: place.y - origin.y,
    '--bp-viewport-width': `${layout.w}px`,
    '--bp-visible-height': `${visible}px`,
  };

  const save = (open: boolean, x: number, y: number, box: Size, view: View) => {
    const next = { ...shownAt(x, y, box, layoutViewport(), view), open };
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

  useLayoutEffect(() => {
    const active = dragging.current;
    if (active !== null && !el?.contains(active.target)) active.stop();
  });
  useLayoutEffect(() => () => dragging.current?.stop(), []);
  const drag = (ev: ReactPointerEvent) => {
    if (ev.button !== 0 || dragging.current !== null) return;
    const target = ev.currentTarget as HTMLElement;
    // React bubbles a press in a host's portal up to here, though it was not on this surface.
    if (!target.contains(ev.target as Node)) return;
    const control =
      ev.target instanceof Element
        ? ev.target.closest(
            '.bp-host-bar, a[href], button, input, label, select, summary, textarea, [role="button"], [role="link"], [tabindex], [contenteditable]:not([contenteditable="false"])',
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
