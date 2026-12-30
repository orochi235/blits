/** A demo the space bar can pause and resume: the element it fills, and what toggles it. */
export interface Toggleable {
  el: Element;
  toggle(): void;
}

const demos = new Set<Toggleable>();
let ownsPress = false;

/** Space types, presses or moves these, so a demo never takes it from them. */
const OWNS_SPACE =
  'input, textarea, select, button, a[href], summary, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"], [role="button"], [role="slider"], [role="checkbox"], [role="spinbutton"], [role="textbox"], [role="switch"], [role="menuitem"]';

/** How much of `el` shows in the viewport, in square px. */
function shown(el: Element): number {
  const r = el.getBoundingClientRect();
  const viewport = window.visualViewport;
  const left = viewport?.offsetLeft ?? 0;
  const top = viewport?.offsetTop ?? 0;
  const right = left + (viewport?.width ?? window.innerWidth);
  const bottom = top + (viewport?.height ?? window.innerHeight);
  const w = Math.min(r.right, right) - Math.max(r.left, left);
  const h = Math.min(r.bottom, bottom) - Math.max(r.top, top);
  return w > 0 && h > 0 ? w * h : 0;
}

function ownsSpace(at: EventTarget): boolean {
  if (!(at instanceof Element)) return false;
  if (at.matches(OWNS_SPACE) || (at instanceof HTMLElement && at.isContentEditable)) return true;
  if (at === document.body || at === document.scrollingElement) return false;
  if (at.scrollHeight <= at.clientHeight) return false;
  const { overflowY } = getComputedStyle(at);
  return overflowY === 'auto' || overflowY === 'scroll';
}

function onKey(event: KeyboardEvent): void {
  if (event.key !== ' ') return;
  if (!event.repeat) ownsPress = false;
  if (event.defaultPrevented) return;
  if (event.repeat) {
    if (ownsPress) event.preventDefault();
    return;
  }
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  if (event.composedPath().some(ownsSpace)) return;
  let best: Toggleable | null = null;
  let most = 0;
  for (const d of demos) {
    const area = shown(d.el);
    if (area > most) {
      most = area;
      best = d;
    }
  }
  if (best === null) return;
  event.preventDefault();
  ownsPress = true;
  best.toggle();
}

/**
 * Lets the space bar pause and resume this demo, when it is the one with the most of itself on
 * screen. Returns a function that lets go.
 */
export function onSpace(demo: Toggleable): () => void {
  if (demos.size === 0) window.addEventListener('keydown', onKey);
  const registration = { el: demo.el, toggle: () => demo.toggle() };
  demos.add(registration);
  return () => {
    demos.delete(registration);
    if (demos.size === 0) {
      ownsPress = false;
      window.removeEventListener('keydown', onKey);
    }
  };
}
