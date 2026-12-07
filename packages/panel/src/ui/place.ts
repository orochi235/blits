import { type PointerEvent as ReactPointerEvent, useState } from 'react';

const PLACE = 'blits-panel:place';

export interface Place {
  x: number;
  y: number;
  open: boolean;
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

/** Keeps at least the panel's corner on screen, so a place kept from a larger window stays reachable. */
function onScreen(x: number, y: number): { x: number; y: number } {
  const w = typeof innerWidth === 'number' ? innerWidth : 1024;
  const h = typeof innerHeight === 'number' ? innerHeight : 768;
  return {
    x: Math.min(Math.max(0, x), Math.max(0, w - 120)),
    y: Math.min(Math.max(0, y), Math.max(0, h - 40)),
  };
}

/**
 * Where the floating panel sits and whether it is open, kept across reloads: `move` puts it
 * somewhere, and `drag` is the pointer-down handler of the surface that moves it.
 */
export function usePlace() {
  const [place, setPlace] = useState(() => {
    const p = placed();
    return { ...p, ...onScreen(p.x, p.y) };
  });

  const move = (open: boolean, x = place.x, y = place.y) => {
    const next = { ...onScreen(x, y), open };
    setPlace(next);
    keep(next);
  };

  const drag = (ev: ReactPointerEvent) => {
    if ((ev.target as Element).closest('button, select, input')) return;
    const from = { x: ev.clientX - place.x, y: ev.clientY - place.y };
    const target = ev.currentTarget as HTMLElement;
    target.setPointerCapture(ev.pointerId);
    const open = place.open;
    const onMove = (e: PointerEvent) => move(open, e.clientX - from.x, e.clientY - from.y);
    const onUp = () => {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onUp);
      target.removeEventListener('lostpointercapture', onUp);
    };
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
    target.addEventListener('pointercancel', onUp);
    target.addEventListener('lostpointercapture', onUp);
  };

  return { place, move, drag };
}
