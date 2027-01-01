/** Event types that make an element answer clicks itself. */
const CLICKS = new Set(['click', 'dblclick', 'pointerdown', 'pointerup', 'mousedown', 'mouseup']);

/** Controls a click already means something to. */
const OWNS_CLICK =
  '[data-clicks], input, textarea, select, button, a[href], label, summary, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"], [role="button"], [role="slider"], [role="checkbox"], [role="switch"], [role="menuitem"], [role="tab"], [role="link"]';

/** How far a press may travel and still count as a click rather than a drag, px. */
const SLOP = 5;

const claims = new WeakMap<HTMLElement, number>();

/**
 * Marks `target` as answering a `type` of its own with `data-clicks`, so a click there never
 * pauses the demo. Markup with a click handler of its own carries the attribute itself.
 */
export function claimClicks(target: EventTarget, type: string): () => void {
  if (!(target instanceof HTMLElement) || !CLICKS.has(type)) return () => {};
  const count = claims.get(target);
  if (count === undefined && target.hasAttribute('data-clicks')) return () => {};
  if (count === undefined) target.dataset.clicks = '';
  claims.set(target, (count ?? 0) + 1);
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    const remaining = (claims.get(target) ?? 1) - 1;
    if (remaining === 0) {
      claims.delete(target);
      delete target.dataset.clicks;
    } else claims.set(target, remaining);
  };
}

/** Whether a click at `at`, inside `stage`, belongs to something other than the demo's pause. */
function taken(at: Element, stage: Element): boolean {
  if (at.closest(OWNS_CLICK)) return true;
  // The stage wears the pointer for its pause, so a cursor of any other kind belongs to something on it.
  return getComputedStyle(at).cursor !== getComputedStyle(stage).cursor;
}

/**
 * Lets a click anywhere on `stage` that nothing else answers pause and resume its demo, and
 * leaves a drag or a text selection alone. Returns a function that lets go.
 */
export function toggleOnClick(stage: HTMLElement, toggle: () => void): () => void {
  let down: { id: number; x: number; y: number; blocked: boolean; released: boolean } | null =
    null;
  const press = (e: PointerEvent) => {
    if (e.button !== 0 || (down && !down.released && down.id !== e.pointerId)) return;
    down = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      blocked: e.target instanceof Element && taken(e.target, stage),
      released: false,
    };
  };
  const move = (e: PointerEvent) => {
    if (down?.id !== e.pointerId || down.released || down.blocked) return;
    down.blocked = Math.hypot(e.clientX - down.x, e.clientY - down.y) > SLOP;
  };
  const up = (e: PointerEvent) => {
    if (down?.id !== e.pointerId || e.button !== 0) return;
    move(e);
    down.released = true;
  };
  const cancel = (e: PointerEvent) => {
    if (down?.id === e.pointerId) down = null;
  };
  const click = (e: MouseEvent) => {
    if (e instanceof PointerEvent && e.pointerId >= 0 && down && down.id !== e.pointerId)
      return;
    const from = e instanceof PointerEvent && e.pointerId < 0 ? null : down;
    if (from) down = null;
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (from && (from.blocked || Math.hypot(e.clientX - from.x, e.clientY - from.y) > SLOP))
      return;
    const selection = document.getSelection();
    if (selection !== null && !selection.isCollapsed) return;
    const at = e.target;
    if (!(at instanceof Element) || !stage.contains(at) || taken(at, stage)) return;
    toggle();
  };
  stage.addEventListener('pointerdown', press);
  window.addEventListener('pointermove', move, true);
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', cancel, true);
  stage.addEventListener('click', click);
  stage.dataset.clickToggles = '';
  return () => {
    delete stage.dataset.clickToggles;
    stage.removeEventListener('pointerdown', press);
    window.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointerup', up, true);
    window.removeEventListener('pointercancel', cancel, true);
    stage.removeEventListener('click', click);
  };
}
