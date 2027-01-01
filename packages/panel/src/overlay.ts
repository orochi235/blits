/** The page's overlays shown now, those drawn first underneath. */
let shown: readonly Overlay[] = [];

/**
 * Puts a `popover` element in the top layer, where nothing around it moves, scales or covers it.
 * Answers whether it had to, and undefined in a browser without popovers or for an element off the page.
 */
export function enterTopLayer(el: HTMLElement): boolean | undefined {
  if (typeof el.showPopover !== 'function' || !el.isConnected) return undefined;
  if (el.matches(':popover-open')) return false;
  el.showPopover();
  return true;
}

/** Puts an existing panel above the page, with its overlays above it. */
export function restackPanel(el: HTMLElement): void {
  if (typeof el.showPopover !== 'function' || !el.isConnected) return;
  if (el.matches(':popover-open')) el.hidePopover();
  el.showPopover();
  raiseOverlays();
}

/** Puts the overlays shown back over everything else in the top layer. */
export function raiseOverlays(): void {
  for (const overlay of shown) overlay.raise();
}

let backdrop: HTMLStyleElement | null = null;
let stopWatching: (() => void) | null = null;

/**
 * Something drawn over the page in client coordinates. It is a popover, so it sits in the top layer:
 * over dialogs and popovers, and placed by the viewport whatever the page's root is transformed,
 * filtered or contained by. A browser without popovers has it as a fixed element of the root.
 */
export class Overlay {
  el: HTMLDivElement | null = null;

  /** Overlays with a higher `level` are drawn over those with a lower one. */
  constructor(
    private readonly name: string,
    private readonly level: number,
    private readonly style?: Partial<CSSStyleDeclaration>,
  ) {}

  /** Its element, unless opening it closed or replaced it from a popover listener. */
  open(): HTMLDivElement | null {
    const existing = this.el;
    if (existing !== null) {
      if (backdrop !== null && !backdrop.isConnected)
        document.documentElement.appendChild(backdrop);
      if (existing.isConnected) return existing;
      document.documentElement.appendChild(existing);
      return this.opened(existing);
    }
    const el = document.createElement('div');
    el.setAttribute('data-blits-panel', this.name);
    // First `all`, which clears what the browser and the page give a popover.
    Object.assign(el.style, {
      all: 'initial',
      display: 'block',
      position: 'fixed',
      pointerEvents: 'none',
      zIndex: String(2147483646 + this.level),
    });
    Object.assign(el.style, this.style);
    el.setAttribute('popover', 'manual');
    document.documentElement.appendChild(el);
    this.el = el;
    shown = [...shown, this].sort((a, b) => a.level - b.level);
    stopWatching ??= watch();
    return this.opened(el);
  }

  private opened(el: HTMLDivElement): HTMLDivElement | null {
    for (const over of shown) {
      if (this.el !== el || !el.isConnected) return null;
      if (over.level >= this.level) over.raise();
    }
    return this.el === el && el.isConnected ? el : null;
  }

  close(): void {
    if (this.el === null) return;
    this.el.remove();
    this.el = null;
    shown = shown.filter((o) => o !== this);
    if (shown.length > 0) return;
    stopWatching?.();
    stopWatching = null;
  }

  /** Puts it over everything in the top layer, which is stacked in the order things enter it. */
  raise(): void {
    const { el } = this;
    if (el === null || typeof el.showPopover !== 'function' || !el.isConnected) return;
    // Not open the first time, or after the page took it out and put it back.
    if (el.matches(':popover-open')) {
      el.hidePopover();
      if (this.el !== el || !el.isConnected || el.matches(':popover-open')) return;
    }
    el.showPopover();
  }
}

/**
 * Raises the overlays each time the page puts something else in the top layer. A dialog is told by
 * its `open` attribute, as not every browser has it send `toggle`. Neither sign leaves a shadow
 * root, so what opens inside one covers an overlay until that is next raised.
 */
function watch(): () => void {
  const styles = document.createElement('style');
  backdrop = styles;
  styles.textContent =
    '[data-blits-panel="outline"]::backdrop, [data-blits-panel="circles"]::backdrop { display: none !important; }';
  document.documentElement.appendChild(styles);
  const onToggle = (ev: Event) => {
    const { target } = ev;
    // Raising an overlay sends one too, another copy of the panel's among them.
    if (target instanceof Element && target.hasAttribute('data-blits-panel')) {
      if ((ev as ToggleEvent).newState === 'closed' && shown.some(({ el }) => el === target))
        raiseOverlays();
      return;
    }
    if ((ev as ToggleEvent).newState === 'open') raiseOverlays();
  };
  const dialogs = new MutationObserver((records) => {
    if (
      records.some(
        ({ target }) => target.nodeName === 'DIALOG' && (target as Element).hasAttribute('open'),
      )
    )
      raiseOverlays();
  });
  document.addEventListener('toggle', onToggle, true);
  document.addEventListener('fullscreenchange', raiseOverlays);
  dialogs.observe(document, { subtree: true, attributes: true, attributeFilter: ['open'] });
  return () => {
    document.removeEventListener('toggle', onToggle, true);
    document.removeEventListener('fullscreenchange', raiseOverlays);
    dialogs.disconnect();
    styles.remove();
    backdrop = null;
  };
}

/** Watches native modal state in the document and its open shadow roots. Closed roots are opaque. */
export function watchModal(changed: (blocked: boolean) => void): () => void {
  const selector = 'dialog:modal';
  try {
    document.querySelector(selector);
  } catch {
    // This browser has no :modal selector.
    changed(false);
    return () => {};
  }
  type Root = Document | ShadowRoot;
  const roots = new Map<Root, MutationObserver>();
  let top: Element | null = null;
  const modal = (): Element | null => {
    for (const root of roots.keys()) {
      const found = root.querySelector(selector);
      if (found !== null) return found;
    }
    return null;
  };
  const update = (raise: boolean) => {
    const was = top !== null;
    top = modal();
    if (was !== (top !== null) || (raise && top !== null)) changed(top !== null);
  };
  const scan = (node: Element | Root): boolean => {
    let found = false;
    const visit = (el: Element) => {
      if (el.matches(selector)) found = true;
      const root = el.shadowRoot;
      if (root !== null && !roots.has(root)) {
        observe(root);
        if (scan(root)) found = true;
      }
    };
    if (node instanceof Element) visit(node);
    for (const el of node.querySelectorAll('*')) visit(el);
    return found;
  };
  const observe = (root: Root) => {
    const watcher = new MutationObserver((records) => {
      let check = top !== null && (!top.isConnected || !top.matches(selector));
      let raise = false;
      let removed = false;
      for (const record of records) {
        if (record.type === 'attributes' && record.target.nodeName === 'DIALOG') {
          check = true;
          if ((record.target as Element).matches(selector)) raise = true;
        } else if (record.type === 'childList') {
          for (const node of record.addedNodes)
            if (node instanceof Element && node.isConnected && scan(node)) raise = true;
          if (record.removedNodes.length > 0) removed = true;
        }
      }
      if (removed)
        for (const [tree, observer] of roots) {
          if (tree === document || tree.isConnected) continue;
          observer.disconnect();
          roots.delete(tree);
        }
      if (check || raise) update(raise);
    });
    roots.set(root, watcher);
    watcher.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open'],
    });
  };
  const onFocus = (event: FocusEvent) => {
    // Creating a shadow root on an existing element leaves no mutation record.
    let discovered = false;
    for (const node of event.composedPath()) {
      if (!(node instanceof ShadowRoot) || node.mode !== 'open' || roots.has(node)) continue;
      observe(node);
      scan(node);
      discovered = true;
    }
    if (discovered) update(true);
  };
  observe(document);
  scan(document);
  top = modal();
  changed(top !== null);
  document.addEventListener('focusin', onFocus, true);
  return () => {
    document.removeEventListener('focusin', onFocus, true);
    for (const observer of roots.values()) observer.disconnect();
    roots.clear();
  };
}
