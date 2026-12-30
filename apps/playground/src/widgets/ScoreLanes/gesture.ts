import {
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { dragEdit, endLoop, groupDrop, type Handle } from './drag';
import { barOf, hitsBar, RULER, rowPolygon, type Scale, shownEnd, timeAt, WIDTH } from './geometry';
import type { Clip, ClipEdit, Edge, Header } from './index';

/** A gesture in progress, and the pointer that holds it. */
export type Drag = { pointerId: number; revision?: object } & (
  | { clip: Clip; handle: Handle; x0: number; y0: number; moved: boolean } // `moved` ever, even if back at x0, y0
  | { link: { clip: string; edge: Edge }; x: number; y: number }
  | { scrub: true }
  | { group: string; label: string; x: number; y: number }
);

export interface GestureOptions {
  revision?: object;
  svg: RefObject<SVGSVGElement | null>;
  clips: readonly Clip[];
  /** Group lanes, which a link can be dragged from or dropped onto. */
  headers?: readonly Header[];
  scale: Scale;
  duration: number;
  height: number;
  labelW: number;
  laneH: number;
  onSelect(id: string | null): void;
  onEdit(edit: ClipEdit): void;
  onScrub(t: number): void;
  onScrubbing?(active: boolean): void;
}

/** A press that can start a gesture: a touch, a pen, or the main mouse button. */
export const primary = (e: MouseEvent): boolean => e.button === 0;

/** Whether the button `primary` begins with is still down. Let go with another held, it sends a move, not an up. */
export const holding = (e: PointerEvent): boolean => (e.buttons & 1) !== 0;

const nearerEdge = (bar: { start: number; end: number }, t: number): Edge =>
  bar.end - t <= t - bar.start ? 'end' : 'start';

const sameEdit = (a: ClipEdit | null, b: ClipEdit | null): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** Whether Alt is held, while this window has the keyboard: a press then would start a link. */
export function useAltHeld(): boolean {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    const read = (e: globalThis.KeyboardEvent) => setHeld(e.altKey);
    const clear = () => setHeld(false);
    window.addEventListener('keydown', read);
    window.addEventListener('keyup', read);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', read);
      window.removeEventListener('keyup', read);
      window.removeEventListener('blur', clear);
    };
  }, []);
  return held;
}

/** The open score's pointer gestures: clip edits, links, group drops, and scrubbing. */
export function useGesture(o: GestureOptions) {
  const { clips, scale, duration, labelW, laneH } = o;
  const [held, setDrag] = useState<Drag | null>(null);
  const stale = held !== null && !('scrub' in held) && held.revision !== o.revision;
  const drag = stale ? null : held;
  const [preview, setPreview] = useState<ClipEdit | null>(null);
  /** The drag that has ended, which stays in `drag` until the next render. */
  const over = useRef<Drag | null>(null);

  const local = (e: PointerEvent) => {
    const box = o.svg.current?.getBoundingClientRect();
    if (!box) return { x: 0, y: 0 };
    return {
      x: ((e.clientX - box.left) / box.width) * WIDTH,
      y: ((e.clientY - box.top) / box.height) * o.height,
    };
  };
  const scrubTo = (x: number) => o.onScrub(timeAt(scale, x, duration));
  const laneAt = (y: number) => Math.floor((y - RULER) / laneH);
  /** The grouping that dropping clip `id` at `x`, `y` makes: only over the label column. */
  const dropAt = (id: string, x: number, y: number) =>
    x >= 0 && x < labelW ? groupDrop(clips, id, laneAt(y)) : null;

  // The score holds the pointer, not the handle pressed: a drag can unmount that handle.
  const capture = (e: PointerEvent) => o.svg.current?.setPointerCapture(e.pointerId);
  /** A press that only selects, `null` for the background: nothing while a gesture is held. */
  const select = (e: MouseEvent, id: string | null) => {
    if (primary(e) && !drag) o.onSelect(id);
  };
  /** Acts for a click no pointer made, as assistive technology sends: a pointer's press has acted. */
  const click = (e: MouseEvent, act: () => void) => {
    if (e.detail === 0 && !drag) act();
  };
  const begin = (e: PointerEvent, clip: Clip, handle: Handle) => {
    e.stopPropagation();
    if (!primary(e) || drag) return;
    o.onSelect(clip.id);
    if (clip.skipped) return;
    // A locked body only selects, so its press leaves the page to scroll and the score to others.
    if (clip.locked && handle === 'body' && !e.altKey) return;
    capture(e);
    const p = local(e);
    if (e.altKey && (handle === 'body' || handle === 'end'))
      setDrag({
        pointerId: e.pointerId,
        revision: o.revision,
        link: { clip: clip.id, edge: handle === 'end' ? 'end' : 'start' },
        x: p.x,
        y: p.y,
      });
    else
      setDrag({
        pointerId: e.pointerId,
        revision: o.revision,
        clip,
        handle,
        x0: p.x,
        y0: p.y,
        moved: false,
      });
  };
  /** An Alt-press on a group's bar: a link from its nearer edge, which writes the group's anchor. */
  const beginHeaderLink = (e: PointerEvent, header: Header) => {
    e.stopPropagation();
    const bar = barOf(header, scale, duration);
    if (!primary(e) || drag || !bar) return;
    o.onSelect(header.id);
    capture(e);
    const p = local(e);
    const t = scale.t(p.x);
    // An open group's too: the link is what gives it an end.
    const edge: Edge = nearerEdge(bar, t);
    setDrag({
      pointerId: e.pointerId,
      revision: o.revision,
      link: { clip: header.id, edge },
      x: p.x,
      y: p.y,
    });
  };
  const beginScrub = (e: PointerEvent) => {
    e.stopPropagation();
    if (!primary(e) || drag) return;
    capture(e);
    setDrag({ pointerId: e.pointerId, scrub: true });
    o.onScrubbing?.(true);
    scrubTo(local(e).x);
  };
  const beginGroup = (e: PointerEvent, clip: Clip) => {
    e.stopPropagation();
    if (!primary(e) || drag) return;
    o.onSelect(clip.id);
    if (clip.skipped) return;
    capture(e);
    const p = local(e);
    setDrag({
      pointerId: e.pointerId,
      revision: o.revision,
      group: clip.id,
      label: clip.label,
      x: p.x,
      y: p.y,
    });
  };
  /** Whether `e` is no part of the gesture held: from another pointer, or after it ended. */
  const stray = (e: PointerEvent) =>
    drag !== null && (e.pointerId !== drag.pointerId || drag === over.current);
  const onMove = (e: PointerEvent) => {
    if (!drag || stray(e)) return;
    if (!holding(e)) return onUp(e);
    const p = local(e);
    if ('scrub' in drag) scrubTo(p.x);
    else if ('link' in drag) setDrag({ ...drag, x: p.x, y: p.y });
    else if ('group' in drag) setDrag({ ...drag, x: p.x, y: p.y });
    else {
      if (!drag.moved && travels(drag, p)) setDrag({ ...drag, moved: true });
      const edit = editAt(drag, p.x);
      // Many moves snap to one edit, whose preview stands.
      setPreview((was) => (sameEdit(was, edit) ? was : edit));
    }
  };
  const travels = (d: { x0: number; y0: number }, p: { x: number; y: number }) =>
    p.x !== d.x0 || p.y !== d.y0;
  /** The edit a clip drag makes at `x`: none back where it began, however far it strayed up or down. */
  const editAt = (d: { clip: Clip; handle: Handle; x0: number }, x: number) =>
    x === d.x0 ? null : dragEdit(d.clip, d.handle, scale.t(x) - scale.t(d.x0), duration);
  const hitsStroke = (clip: string, p: { x: number; y: number }) => {
    const svg = o.svg.current;
    if (!svg || typeof CSS === 'undefined' || !CSS.escape) return false;
    const polygon = svg.querySelector<SVGPolygonElement>(`[data-clip-bar="${CSS.escape(clip)}"]`);
    if (!polygon?.isPointInStroke) return false;
    const point = svg.createSVGPoint();
    point.x = p.x;
    point.y = p.y;
    return polygon.isPointInStroke(point);
  };
  const onUp = (e: PointerEvent) => {
    if (stray(e)) return;
    if (drag && 'scrub' in drag) scrubTo(local(e).x);
    else if (drag && 'link' in drag) {
      const p = local(e);
      const lane = laneAt(p.y);
      const t = scale.t(p.x);
      let hit: { id: string; edge: Edge } | undefined;
      for (const row of [...clips, ...(o.headers ?? [])]) {
        if (row.lane !== lane || row.id === drag.link.clip) continue;
        const bar = barOf(row, scale, duration);
        if (
          !bar ||
          (!hitsBar(rowPolygon(row, scale, RULER + lane * laneH, laneH, duration), p.x, p.y) &&
            !('pass' in row && hitsStroke(row.id, p)))
        )
          continue;
        // An open bar is drawn to the view's edge, which is no end to wait on.
        const ends = Number.isFinite('pass' in row ? shownEnd(row) : row.end);
        hit = { id: row.id, edge: ends ? nearerEdge(bar, t) : 'start' };
        break;
      }
      if (hit) {
        o.onEdit({
          clip: drag.link.clip,
          kind: 'link',
          link: { from: drag.link, to: { clip: hit.id, edge: hit.edge } },
        });
      }
    } else if (drag && 'group' in drag) {
      const p = local(e);
      const edit = dropAt(drag.group, p.x, p.y);
      if (edit) o.onEdit(edit);
    } else if (drag) {
      const p = local(e);
      const moved = drag.moved || travels(drag, p);
      // An open loop's end is a button: pressed without a drag, it ends the loop as Enter does.
      const loop = drag.handle === 'end' && !Number.isFinite(shownEnd(drag.clip));
      const edit = moved ? editAt(drag, p.x) : loop ? endLoop(drag.clip) : null;
      if (edit) o.onEdit(edit);
    }
    reset();
  };
  const reset = (e?: PointerEvent) => {
    if (e && stray(e)) return;
    over.current = held;
    const svg = o.svg.current;
    if (held && svg?.hasPointerCapture?.(held.pointerId)) svg.releasePointerCapture(held.pointerId);
    if (held && 'scrub' in held) o.onScrubbing?.(false);
    setDrag(null);
    setPreview(null);
  };
  const cancelEdit = useEffectEvent(() => {
    if (stale) reset();
  });
  // An edit or undo can replace the composition while a pointer still holds it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: Only a changed composition cancels an edit.
  useLayoutEffect(() => cancelEdit(), [o.revision]);
  const groupDrag = drag && 'group' in drag ? drag : null;
  const dropLane =
    groupDrag && dropAt(groupDrag.group, groupDrag.x, groupDrag.y) ? laneAt(groupDrag.y) : null;

  return {
    drag,
    preview: stale ? null : preview,
    dropLane,
    select,
    click,
    begin,
    beginScrub,
    beginGroup,
    beginHeaderLink,
    onMove,
    onUp,
    reset,
  };
}
