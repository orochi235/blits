import { sameSubject } from './ids.js';
import { offered } from './offer.js';
import { Outline } from './outline.js';
import {
  boxToPage,
  type ClientPoint,
  frameDocument,
  frameOf,
  insideFrame,
  isDocument,
  isElement,
  isFrame,
  isShadow,
  toPage,
  watchPickingDocuments,
} from './picking-documents.js';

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
interface Point extends ClientPoint {
  readonly document: Document;
}

/** The event path out through open shadow roots and same-origin frames. */
function* outward(el: Element | null): Generator<Element> {
  for (let n: Node | null = el; n !== null; )
    if (isShadow(n)) n = n.host;
    else if (isDocument(n)) n = n === document ? null : (frameOf(n) ?? null);
    else {
      if (isElement(n)) yield n;
      n = (isElement(n) ? n.assignedSlot : null) ?? n.parentNode;
    }
}

/** What is under a point, innermost first, disregarding pointer capture. */
function pathAt(point: ClientPoint): Element[] {
  let p = point;
  let el = document.elementFromPoint(p.x, p.y);
  for (;;) {
    const inner: Element | null = el?.shadowRoot?.elementFromPoint?.(p.x, p.y) ?? null;
    if (inner !== null && inner !== el) {
      el = inner;
      continue;
    }
    if (isFrame(el)) {
      const child = frameDocument(el);
      const local = child === null ? null : insideFrame(el, p);
      const hit = local === null ? null : (child?.elementFromPoint(local.x, local.y) ?? null);
      if (hit !== null && local !== null) {
        el = hit;
        p = local;
        continue;
      }
    }
    return [...outward(el)];
  }
}

/** An element's box in the top viewport, if it can be drawn there. */
function boxOf(el: Element): DOMRect | undefined {
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0 && el.getClientRects().length === 0) return undefined;
  const doc = el.ownerDocument;
  return doc === document ? rect : boxToPage(doc, rect);
}

function eventPoint(ev: MouseEvent): Point | null {
  const doc = ev.currentTarget as Document;
  if (doc === document) return { x: ev.clientX, y: ev.clientY, document: doc };
  const point = toPage(doc, ev.clientX, ev.clientY);
  return point === null ? null : { ...point, document: doc };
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
          (isElement(subject) ? boxOf(subject) : undefined);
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
    path.some((el) => el === opts.ignore || (isElement(el) && el.hasAttribute('data-blits-panel')));

  /** The subject under a point, or on the path alone where there is none, and the mix that lists it. */
  const at = (p: Point | null, path: readonly EventTarget[]): [unknown, number] | undefined => {
    const custom = p === null ? undefined : (opts.pick ?? offered().pick)?.(p.x, p.y);
    if (custom !== undefined) {
      const e = hooks.owner(custom);
      if (e !== undefined) return [custom, e];
    }
    // Only the topmost element and what holds it: one it covers is not what was pointed at.
    for (const el of path) {
      if (!isElement(el)) continue;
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
    const point = eventPoint(ev);
    if (point === null) return;
    pointer = point;
    points.delete(ev.pointerId);
    points.set(ev.pointerId, pointer);
    hooks.follow();
    hover(pointer, pathAt(pointer));
  });
  const restoreHover = () => {
    pointer = null;
    for (const point of points.values()) pointer = point;
    hooks.follow();
    if (pointer === null) hoveredPage(null);
    else hover(pointer, pathAt(pointer));
  };
  const onExit = hooks.unit((ev: PointerEvent) => {
    if (ev.relatedTarget !== null && !isFrame(ev.relatedTarget) && ev.type !== 'pointercancel')
      return;
    const leaving = points.get(ev.pointerId);
    if (leaving?.document !== ev.currentTarget) return;
    points.delete(ev.pointerId);
    if (leaving === pointer) restoreHover();
  });
  const exitedDocument = hooks.unit((doc: Document) => {
    for (const [id, point] of points) if (point.document === doc) points.delete(id);
    if (pointer?.document === doc) restoreHover();
  });
  const onClick = hooks.unit((ev: MouseEvent) => {
    const own = ev.composedPath();
    const doc = ev.currentTarget as Document;
    if (doc !== document) {
      const frame = frameOf(doc);
      if (frame === undefined) return;
      own.push(...outward(frame));
    }
    if (inPanel(own)) return;
    // A click from the keyboard, or a script's `click()`, points nowhere and reports 0,0.
    const point = ev.detail === 0 ? null : eventPoint(ev);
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
  let stopDocuments: (() => void) | undefined;
  /** Counts every arm and disarm, so one can be told from the next. */
  let arms = 0;
  const arm = hooks.unit((on: boolean) => {
    if (on === armed) return;
    armed = on;
    arms++;
    if (on) {
      stopDocuments = watchPickingDocuments((doc) => {
        doc.addEventListener('pointermove', onMove, true);
        doc.addEventListener('pointerout', onExit, true);
        doc.addEventListener('pointercancel', onExit, true);
        doc.addEventListener('click', onClick, true);
        doc.addEventListener('keydown', onKey, true);
        return () => {
          doc.removeEventListener('pointermove', onMove, true);
          doc.removeEventListener('pointerout', onExit, true);
          doc.removeEventListener('pointercancel', onExit, true);
          doc.removeEventListener('click', onClick, true);
          doc.removeEventListener('keydown', onKey, true);
          if (armed) exitedDocument(doc);
        };
      });
    } else {
      stopDocuments?.();
      stopDocuments = undefined;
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
