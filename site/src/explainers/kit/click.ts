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

interface Press {
  id: number;
  x: number;
  y: number;
  owner: Element | null;
  dragged: boolean;
  released: boolean;
}

/** The press each click came from, or null for a pointer that joined while another was held. */
const presses = new WeakMap<MouseEvent, Press | null>();

/** A click with normal modifiers, no drag, and a press belonging to this consumer. */
export function isStageClick(e: MouseEvent, owner: Element | null = null): boolean {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey)
    return false;
  const press = presses.get(e);
  if (press === null || (press && (press.dragged || press.owner !== owner))) return false;
  const selection = document.getSelection();
  return selection === null || selection.isCollapsed;
}

/**
 * Lets a click anywhere on `stage` that nothing else answers pause and resume its demo, and
 * leaves a drag or a text selection alone. Returns a function that lets go.
 */
export function toggleOnClick(stage: HTMLElement, toggle: () => void): () => void {
  let down: Press | null = null;
  const press = (e: PointerEvent) => {
    if (down && !down.released && down.id !== e.pointerId) return;
    if (down) forget();
    const at = e.target;
    if (e.button !== 0 || !(at instanceof Element) || !stage.contains(at)) return;
    down = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      owner: at.closest(OWNS_CLICK) ?? (taken(at, stage) ? at : null),
      dragged: false,
      released: false,
    };
    window.addEventListener('pointermove', moved, true);
    window.addEventListener('pointerup', released, true);
    window.addEventListener('pointercancel', canceled, true);
    window.addEventListener('click', remember, true);
  };
  const moved = (e: PointerEvent) => {
    if (down && e.pointerId === down.id && !down.dragged)
      down.dragged = Math.hypot(e.clientX - down.x, e.clientY - down.y) > SLOP;
  };
  const released = (e: PointerEvent) => {
    if (e.pointerId !== down?.id) return;
    moved(e);
    down.released = true;
    stopMoving();
  };
  const canceled = (e: PointerEvent) => {
    if (down && e.pointerId === down.id) {
      down.dragged = true;
      down.released = true;
      stopMoving();
    }
  };
  const stopMoving = () => {
    window.removeEventListener('pointermove', moved, true);
    window.removeEventListener('pointerup', released, true);
    window.removeEventListener('pointercancel', canceled, true);
  };
  const forget = () => {
    stopMoving();
    window.removeEventListener('click', remember, true);
    down = null;
  };
  const remember = (e: MouseEvent) => {
    // A click from the keyboard or a script came from no press, so it leaves the held one alone.
    if (down === null || e.detail === 0) return;
    if (e instanceof PointerEvent) {
      if (e.pointerId < 0) return;
      if (e.pointerId !== down.id) {
        presses.set(e, null);
        return;
      }
    }
    down.dragged ||= Math.hypot(e.clientX - down.x, e.clientY - down.y) > SLOP;
    presses.set(e, down);
    forget();
  };
  const click = (e: MouseEvent) => {
    const at = e.target;
    if (isStageClick(e) && at instanceof Element && stage.contains(at) && !taken(at, stage))
      toggle();
  };
  window.addEventListener('pointerdown', press, true);
  stage.addEventListener('click', click);
  stage.dataset.clickToggles = '';
  return () => {
    delete stage.dataset.clickToggles;
    window.removeEventListener('pointerdown', press, true);
    forget();
    stage.removeEventListener('click', click);
  };
}
