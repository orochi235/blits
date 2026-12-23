import { sameSubject } from './ids.js';
import { offered } from './offer.js';
import { Outline } from './outline.js';

interface Hooks {
  /** The mix that lists a subject, by id. */
  owner(subject: unknown): number | undefined;
  arming(on: boolean): void;
  picked(subject: unknown, mix: number): void;
  /** What `following` answers may have changed. */
  follow(): void;
  /** Wraps a handler so nothing it reports is heard before it is done. */
  unit<A>(fn: (arg: A) => void): (arg: A) => void;
}

/** Where the pointer last was, in client coordinates. */
interface Point {
  readonly x: number;
  readonly y: number;
}

/** `el` and what holds it, out through each open shadow root to its host, as an event's path goes. */
function* outward(el: Element | null): Generator<Element> {
  for (let n: Node | null = el; n !== null; )
    if (n instanceof ShadowRoot) n = n.host;
    else {
      if (n instanceof Element) yield n;
      n = (n instanceof Element ? n.assignedSlot : null) ?? n.parentNode;
    }
}

const stackAt = ({ x, y }: Point): Element[] =>
  typeof document.elementsFromPoint === 'function'
    ? document.elementsFromPoint(x, y)
    : [document.elementFromPoint(x, y)].filter((el): el is Element => el !== null);

/** The path an event at a point would have: a finished event's own is empty. */
function pathAt(p: Point): Element[] {
  let el = stackAt(p)[0] ?? null;
  for (;;) {
    // Hit testing the document returns a shadow root's host.
    const inner: Element | null = el?.shadowRoot?.elementFromPoint?.(p.x, p.y) ?? null;
    if (inner === null || inner === el) return [...outward(el)];
    el = inner;
  }
}

/** Picking a subject by clicking it on the page, and the outline drawn over it. */
export function picking(
  opts: {
    pick?: (x: number, y: number) => unknown;
    outline?: (subject: unknown) => DOMRect | undefined;
    ignore?: Element;
  },
  hooks: Hooks,
) {
  const box = new Outline();
  let row: { subject: unknown } | null = null;
  let page: { subject: unknown } | null = null;
  /** Where the page's hover is found again as the page moves under a still pointer. */
  let pointer: Point | null = null;
  const redraw = () => {
    let rect: DOMRect | undefined;
    const selected = row ?? page;
    if (selected !== null) {
      const { subject } = selected;
      try {
        rect =
          (opts.outline ?? offered().outline)?.(subject) ??
          (subject instanceof Element ? subject.getBoundingClientRect() : undefined);
      } catch (err) {
        if ((row ?? page) === selected) box.show(undefined);
        throw err;
      }
      // The app's `outline` changed the selection, which drew the new one, or cleared it by disposing.
      if ((row ?? page) !== selected) return;
    }
    box.show(rect);
  };
  const outline = (next: { subject: unknown } | null) => {
    row = next;
    hooks.follow();
    redraw();
  };
  const hoveredPage = (next: { subject: unknown } | null) => {
    if (next === null || page === null || !sameSubject(next.subject, page.subject)) page = next;
    redraw();
  };

  const inPanel = (path: readonly EventTarget[]) =>
    path.some(
      (el) => el === opts.ignore || (el instanceof Element && el.hasAttribute('data-blits-panel')),
    );

  /** The subject under a point, and the mix that lists it. */
  const at = ({ x, y }: Point, path: readonly EventTarget[]): [unknown, number] | undefined => {
    const custom = (opts.pick ?? offered().pick)?.(x, y);
    if (custom !== undefined) {
      const e = hooks.owner(custom);
      if (e !== undefined) return [custom, e];
    }
    // The event path reaches inside an open shadow root even when document hit testing
    // returns its host.
    for (const el of path) {
      if (!(el instanceof Element)) continue;
      const e = hooks.owner(el);
      if (e !== undefined) return [el, e];
    }
    for (const el of stackAt({ x, y })) {
      if (el === box.el || opts.ignore?.contains(el)) continue;
      for (let n: Element | null = el; n !== null; n = n.parentElement) {
        const e = hooks.owner(n);
        if (e !== undefined) return [n, e];
      }
    }
    return undefined;
  };

  /** Hovers what is under the pointer, unless the app's `pick` disarms or disposes meanwhile. */
  const hover = (p: Point, path: readonly EventTarget[]) => {
    let hit: ReturnType<typeof at>;
    try {
      hit = inPanel(path) ? undefined : at(p, path);
    } catch (err) {
      if (pointer === p) hoveredPage(null);
      throw err;
    }
    if (pointer === p) hoveredPage(hit === undefined ? null : { subject: hit[0] });
  };
  const leave = () => {
    pointer = null;
    hooks.follow();
    hoveredPage(null);
  };
  const onMove = (ev: PointerEvent) => {
    const path = ev.composedPath();
    if (inPanel(path)) return leave();
    pointer = { x: ev.clientX, y: ev.clientY };
    hooks.follow();
    hover(pointer, path);
  };
  const onExit = (ev: PointerEvent) => {
    if (ev.relatedTarget === null) leave();
  };
  const onClick = hooks.unit((ev: MouseEvent) => {
    const path = ev.composedPath();
    if (inPanel(path)) return;
    let hit: ReturnType<typeof at>;
    try {
      hit = at({ x: ev.clientX, y: ev.clientY }, path);
    } catch {
      arm(false);
      return;
    }
    ev.preventDefault();
    ev.stopPropagation();
    arm(false);
    if (hit !== undefined) hooks.picked(hit[0], hit[1]);
  });
  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') arm(false);
  };
  let armed = false;
  const arm = hooks.unit((on: boolean) => {
    if (on === armed) return;
    armed = on;
    if (on) {
      document.addEventListener('pointermove', onMove, true);
      document.addEventListener('pointerout', onExit, true);
      document.addEventListener('click', onClick, true);
      document.addEventListener('keydown', onKey, true);
    } else {
      document.removeEventListener('pointermove', onMove, true);
      document.removeEventListener('pointerout', onExit, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKey, true);
      leave();
    }
    hooks.arming(on);
  });

  return {
    arm,
    outline,
    armed: () => armed,
    /** Whether what is outlined can move with nothing to tell of it. */
    following: () => row !== null || pointer !== null,
    /** Finds the hover again and draws the outline where its subject is now. */
    refresh: () => (pointer === null ? redraw() : hover(pointer, pathAt(pointer))),
  };
}
