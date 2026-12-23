import { offered } from './offer.js';
import { Outline } from './outline.js';

interface Hooks {
  /** The mix that lists a subject, by id. */
  owner(subject: unknown): number | undefined;
  arming(on: boolean): void;
  picked(subject: unknown, mix: number): void;
  /** Wraps a handler so nothing it reports is heard before it is done. */
  unit<A>(fn: (arg: A) => void): (arg: A) => void;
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
  let frame: number | undefined;
  const redraw = () => {
    let rect: DOMRect | undefined;
    const selected = row ?? page;
    if (selected !== null) {
      const { subject } = selected;
      rect =
        (opts.outline ?? offered().outline)?.(subject) ??
        (subject instanceof Element ? subject.getBoundingClientRect() : undefined);
      // The app's `outline` changed the selection, which drew the new one, or cleared it by disposing.
      if ((row ?? page) !== selected) return;
    }
    box.show(rect);
  };
  const follow = () => {
    frame = undefined;
    redraw();
    if (row !== null) frame = requestAnimationFrame(follow);
  };
  const followLayout = (was: boolean) => {
    const showing = (row ?? page) !== null;
    if (showing && !was) {
      window.addEventListener('scroll', redraw, true);
      window.addEventListener('resize', redraw);
    } else if (was && !showing) {
      window.removeEventListener('scroll', redraw, true);
      window.removeEventListener('resize', redraw);
    }
  };
  const outline = (next: { subject: unknown } | null) => {
    const was = (row ?? page) !== null;
    row = next;
    followLayout(was);
    if (next !== null && frame === undefined && typeof requestAnimationFrame === 'function')
      frame = requestAnimationFrame(follow);
    else if (next === null && frame !== undefined) {
      cancelAnimationFrame(frame);
      frame = undefined;
    }
    redraw();
  };
  const hoveredPage = (next: { subject: unknown } | null) => {
    const was = (row ?? page) !== null;
    page = next;
    followLayout(was);
    redraw();
  };

  const inPanel = (ev: Event) =>
    ev
      .composedPath()
      .some(
        (el) =>
          el === opts.ignore || (el instanceof Element && el.hasAttribute('data-blits-panel')),
      );

  /** The subject under a point, and the mix that lists it. */
  const at = (ev: MouseEvent): [unknown, number] | undefined => {
    const { clientX: x, clientY: y } = ev;
    const custom = (opts.pick ?? offered().pick)?.(x, y);
    if (custom !== undefined) {
      const e = hooks.owner(custom);
      if (e !== undefined) return [custom, e];
    }
    // The event path reaches inside an open shadow root even when document hit testing
    // returns its host.
    for (const el of ev.composedPath()) {
      if (!(el instanceof Element)) continue;
      const e = hooks.owner(el);
      if (e !== undefined) return [el, e];
    }
    const els =
      typeof document.elementsFromPoint === 'function'
        ? document.elementsFromPoint(x, y)
        : [document.elementFromPoint(x, y)].filter((el): el is Element => el !== null);
    for (const el of els) {
      if (el === box.el || opts.ignore?.contains(el)) continue;
      for (let n: Element | null = el; n !== null; n = n.parentElement) {
        const e = hooks.owner(n);
        if (e !== undefined) return [n, e];
      }
    }
    return undefined;
  };

  const onMove = (ev: PointerEvent) => {
    if (inPanel(ev)) return hoveredPage(null);
    const hit = at(ev);
    // The app's `pick` can disarm.
    if (!armed) return;
    hoveredPage(hit === undefined ? null : { subject: hit[0] });
  };
  const onExit = (ev: PointerEvent) => {
    if (ev.relatedTarget === null) hoveredPage(null);
  };
  const onClick = hooks.unit((ev: MouseEvent) => {
    if (inPanel(ev)) return;
    let hit: ReturnType<typeof at>;
    try {
      hit = at(ev);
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
      hoveredPage(null);
    }
    hooks.arming(on);
  });

  return { arm, outline, armed: () => armed };
}
