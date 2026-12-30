import { sameSubject } from './ids.js';
import { offered } from './offer.js';
import { Outline } from './outline.js';

interface Hooks {
  /** The mix that lists a subject, by id. */
  owner(subject: unknown): number | undefined;
  /** Whether the picked mix still knows a subject. */
  lists(subject: unknown): boolean;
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

/** What is under a point, innermost first: the path an event there has with no pointer captured. */
function pathAt(p: Point): Element[] {
  let el = document.elementFromPoint(p.x, p.y);
  for (;;) {
    // Hit testing the document returns a shadow root's host.
    const inner: Element | null = el?.shadowRoot?.elementFromPoint?.(p.x, p.y) ?? null;
    if (inner === null || inner === el) return [...outward(el)];
    el = inner;
  }
}

/** An element's box on the page; undefined for one with none, as while it is hidden or detached. */
function boxOf(el: Element): DOMRect | undefined {
  const rect = el.getBoundingClientRect();
  const empty = rect.width === 0 && rect.height === 0;
  return empty && el.getClientRects().length === 0 ? undefined : rect;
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
  /** The subject each viewer's panel hovers in its list, the latest last, and the one that shows. */
  const rows = new Map<string | undefined, { subject: unknown }>();
  let row: { subject: unknown } | null = null;
  let page: { subject: unknown } | null = null;
  /** Where the page's hover is found again as the page, or the panel, moves under a still pointer. */
  const points = new Map<number, Point>();
  let pointer: Point | null = null;
  const redraw = () => {
    let rect: DOMRect | undefined;
    const selected = row ?? page;
    if (selected !== null) {
      const { subject } = selected;
      try {
        rect =
          (opts.outline ?? offered().outline)?.(subject) ??
          (subject instanceof Element ? boxOf(subject) : undefined);
      } catch (err) {
        if ((row ?? page) === selected) box.show(undefined);
        throw err;
      }
      // The app's `outline` changed the selection, which drew the new one, or cleared it by disposing.
      if ((row ?? page) !== selected) return;
    }
    box.show(rect);
  };
  /** The latest hover left, letting go of any whose subject has gone meanwhile. */
  const newest = (): { subject: unknown } | null => {
    let latest: { subject: unknown } | null = null;
    for (const [viewer, hovered] of rows) {
      if (hooks.lists(hovered.subject)) latest = hovered;
      else rows.delete(viewer);
    }
    return latest;
  };
  const outline = (next: { subject: unknown } | null, viewer: string | undefined) => {
    if (next === null && viewer === undefined) rows.clear();
    rows.delete(viewer);
    if (next !== null) rows.set(viewer, next);
    row = newest();
    hooks.follow();
    redraw();
  };
  /** Lets go of row hovers whose subjects the selected mix no longer knows. */
  const revalidateRows = () => {
    const left = newest();
    if (left === row) return;
    row = left;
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

  /** The subject under a point, or on the path alone where there is none, and the mix that lists it. */
  const at = (p: Point | null, path: readonly EventTarget[]): [unknown, number] | undefined => {
    const custom = p === null ? undefined : (opts.pick ?? offered().pick)?.(p.x, p.y);
    if (custom !== undefined) {
      const e = hooks.owner(custom);
      if (e !== undefined) return [custom, e];
    }
    // Only the topmost element and what holds it: one it covers is not what was pointed at.
    for (const el of path) {
      if (!(el instanceof Element)) continue;
      const e = hooks.owner(el);
      if (e !== undefined) return [el, e];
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
    points.clear();
    pointer = null;
    hooks.follow();
    hoveredPage(null);
  };
  // By the point, not the event's own path, which under pointer capture is the element capturing.
  const onMove = hooks.unit((ev: PointerEvent) => {
    pointer = { x: ev.clientX, y: ev.clientY };
    points.delete(ev.pointerId);
    points.set(ev.pointerId, pointer);
    hooks.follow();
    hover(pointer, pathAt(pointer));
  });
  const onExit = hooks.unit((ev: PointerEvent) => {
    if (ev.relatedTarget !== null && ev.type !== 'pointercancel') return;
    const leaving = points.get(ev.pointerId);
    points.delete(ev.pointerId);
    if (leaving !== pointer) return;
    pointer = null;
    for (const point of points.values()) pointer = point;
    hooks.follow();
    if (pointer === null) hoveredPage(null);
    else hover(pointer, pathAt(pointer));
  });
  const onClick = hooks.unit((ev: MouseEvent) => {
    const own = ev.composedPath();
    if (inPanel(own)) return;
    // A click from the keyboard, or a script's `click()`, points nowhere and reports 0,0.
    const point = ev.detail === 0 ? null : { x: ev.clientX, y: ev.clientY };
    const path = point === null ? own : pathAt(point);
    if (inPanel(path)) return;
    // The app's `pick` can disarm, arm again or dispose: the click is then no longer this arm's.
    const arming = arms;
    let hit: ReturnType<typeof at>;
    try {
      hit = at(point, path);
    } catch {
      if (arms === arming) arm(false);
      return;
    }
    if (arms !== arming) return;
    if (point === null && hit === undefined) return;
    ev.preventDefault();
    ev.stopPropagation();
    try {
      arm(false);
    } finally {
      // The outline a disarm redraws is the app's, and its throw takes no pick back.
      if (hit !== undefined) hooks.picked(hit[0], hit[1]);
    }
  });
  const onKey = (ev: KeyboardEvent) => {
    if (ev.key !== 'Escape') return;
    ev.preventDefault();
    ev.stopPropagation();
    arm(false);
  };
  let armed = false;
  /** Counts every arm and disarm, so one can be told from the next. */
  let arms = 0;
  const arm = hooks.unit((on: boolean) => {
    if (on === armed) return;
    armed = on;
    arms++;
    if (on) {
      document.addEventListener('pointermove', onMove, true);
      document.addEventListener('pointerout', onExit, true);
      document.addEventListener('pointercancel', onExit, true);
      document.addEventListener('click', onClick, true);
      document.addEventListener('keydown', onKey, true);
    } else {
      document.removeEventListener('pointermove', onMove, true);
      document.removeEventListener('pointerout', onExit, true);
      document.removeEventListener('pointercancel', onExit, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKey, true);
    }
    hooks.arming(on);
    // Last: the app's `outline` can throw from it.
    if (!on) leave();
  });

  return {
    arm,
    outline,
    revalidateRows,
    armed: () => armed,
    renewArm: () => {
      arms++;
    },
    /** Whether what is outlined can move with nothing to tell of it. */
    following: () => row !== null || pointer !== null,
    /** Finds the hover again and draws the outline where its subject is now. */
    refresh: () => {
      if (row !== null && !hooks.lists(row.subject)) {
        row = newest();
        hooks.follow();
      }
      if (pointer === null) redraw();
      else hover(pointer, pathAt(pointer));
    },
  };
}
