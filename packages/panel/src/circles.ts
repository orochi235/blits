import { Overlay } from './overlay.js';
import { hueColor, voiceHue } from './ui/hue.js';

const SVG = 'http://www.w3.org/2000/svg';

/** A bounded voice's circle, in the units of the positions the mix was given. */
export interface Ring {
  voice: number;
  x: number;
  y: number;
  r: number;
}

interface Point {
  x: number;
  y: number;
}

/** Where a point in the mix's positions is on screen, in client coordinates. */
export type Screen = (x: number, y: number) => Point;

const same: Screen = (x, y) => ({ x, y });

const STROKE = 1.5;
/** The arcs a circle starts as, each sampled down to the stroke scale where possible. */
const ARCS = 16;
/**
 * How often one arc is halved at most, so a mapping that jumps still ends. What shows of a circle and is
 * narrower than an arc halved this often can stay undrawn, and gaps or seam excursions can be missed.
 */
const HALVINGS = 8;
/**
 * How many times as long as the other half of an arc one may be for the two to pass as one line. A
 * jump along the line leaves the arc's middle on its chord, but nearly all its length in one half.
 */
const UNEVEN = 1.5;

/** How far `p` is from the segment from `a` to `b`. */
function offChord(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const along = len === 0 ? 0 : ((p.x - a.x) * dx + (p.y - a.y) * dy) / len;
  const t = Math.max(0, Math.min(1, along));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

const drawn = (p: Point) => Number.isFinite(p.x) && Number.isFinite(p.y);

/** Whether the arc from `a` to `b` by way of its middle `m` cannot be told from its chord. */
function flat(a: Point, m: Point, b: Point): boolean {
  if (offChord(m, a, b) > STROKE / 2) return false;
  const [one, other] = [apart(a, m), apart(m, b)];
  const long = Math.max(one, other);
  return long <= STROKE || long <= UNEVEN * Math.min(one, other);
}

/**
 * A ring's boundary as path data, broken where `screen` puts it nowhere finite, as behind a camera,
 * and where it jumps. `screen` can be any mapping, so the boundary is followed point by point, not fitted.
 */
function outlineOf(ring: Ring, screen: Screen): string {
  const at = (turn: number): Point => {
    const a = turn * 2 * Math.PI;
    // Copied: the app may answer with one point it writes each time.
    const { x, y } = screen(ring.x + ring.r * Math.cos(a), ring.y + ring.r * Math.sin(a));
    return { x, y };
  };
  let d = '';
  let pen = false;
  let breaks = 0;
  const line = (a: Point, b: Point) => {
    if (a === b) return;
    if (!pen) d += `M${a.x} ${a.y}`;
    d += `L${b.x} ${b.y}`;
    pen = true;
  };
  const lift = () => {
    pen = false;
    breaks++;
  };
  // Refine a suspected jump locally. A continuous large arc quickly has two balanced halves.
  // A jump keeps one half unbalanced down to floating-point resolution.
  let budget = 0;
  let edgeStart: Point | undefined;
  let edgeEnd: Point | undefined;
  const flushEdge = () => {
    if (edgeStart !== undefined && edgeEnd !== undefined) line(edgeStart, edgeEnd);
    edgeStart = edgeEnd = undefined;
  };
  const edge = (a: Point, b: Point) => {
    if (edgeStart !== undefined && edgeEnd === a && offChord(a, edgeStart, b) <= STROKE / 2) {
      edgeEnd = b;
      return;
    }
    flushEdge();
    edgeStart = a;
    edgeEnd = b;
  };
  const gap = () => {
    flushEdge();
    lift();
  };
  const across = (t0: number, a: Point, t1: number, b: Point): void => {
    const tm = (t0 + t1) / 2;
    const aVisible = drawn(a);
    const bVisible = drawn(b);
    if (!aVisible && !bVisible) {
      gap();
      return;
    }
    if (budget <= 0 || tm <= t0 || tm >= t1) {
      if (aVisible && bVisible && apart(a, b) <= STROKE) edge(a, b);
      else gap();
      return;
    }
    budget--;
    const m = at(tm);
    if (aVisible && bVisible && drawn(m) && flat(a, m, b)) edge(a, b);
    else {
      across(t0, a, tm, m);
      across(tm, m, t1, b);
    }
  };
  // Return the upper bound on the distance from sampled points to this interval's chord.
  // Infinity keeps a discontinuity or an interval whose refinement could not be merged.
  const arc = (t0: number, a: Point, t1: number, b: Point, halvings: number): number => {
    const tm = (t0 + t1) / 2;
    const m = at(tm);
    const whole = drawn(a) && drawn(m) && drawn(b);
    if (whole && Math.max(apart(a, m), apart(m, b), apart(a, b)) <= STROKE) {
      line(a, b);
      return offChord(m, a, b);
    }
    if (halvings === 0) {
      budget = HALVINGS ** 2 * 2;
      across(t0, a, tm, m);
      budget = HALVINGS ** 2 * 2;
      across(tm, m, t1, b);
      flushEdge();
      return Infinity;
    }
    const length = d.length;
    const wasDown = pen;
    const left = arc(t0, a, tm, m, halvings - 1);
    const right = arc(tm, m, t1, b, halvings - 1);
    if (!whole) return Infinity;
    const error = offChord(m, a, b) + Math.max(left, right);
    if (error > STROKE / 2) return Infinity;
    d = d.slice(0, length);
    pen = wasDown;
    line(a, b);
    return error;
  };
  const start = at(0);
  let from = start;
  for (let i = 1; i <= ARCS; i++) {
    const to = i === ARCS ? start : at(i / ARCS);
    arc((i - 1) / ARCS, from, i / ARCS, to, HALVINGS);
    from = to;
  }
  return breaks > 0 ? d : `${d}Z`;
}

/** Draws each bounded voice's circle over the page, in the voice's hue. */
export class Circles {
  private readonly overlay = new Overlay('circles', 0);
  private svg: SVGSVGElement | null = null;

  private revision = 0;
  private readonly paths: string[] = [];

  /** With no rings, takes the overlay down. Maps every ring before changing the overlay. */
  draw(rings: readonly Ring[], screen: Screen = same): void {
    if (rings.length === 0) {
      this.clear();
      return;
    }
    const revision = ++this.revision;
    const paths = this.paths;
    let mapped = 0;
    for (const ring of rings) paths[mapped++] = outlineOf(ring, screen);
    if (revision !== this.revision) {
      paths.length = 0;
      return;
    }
    paths.length = rings.length;
    // An svg cannot be a popover itself.
    const el = this.overlay.open();
    if (el === null || revision !== this.revision) return;
    if (this.svg === null) {
      this.svg = document.createElementNS(SVG, 'svg');
      Object.assign(this.svg.style, {
        display: 'block',
        width: '100vw',
        height: '100vh',
        overflow: 'visible',
      });
      Object.assign(el.style, { left: '0', top: '0' });
      el.appendChild(this.svg);
    }
    const svg = this.svg;
    while (svg.childNodes.length > rings.length) svg.lastChild?.remove();
    rings.forEach((ring, i) => {
      let c = svg.childNodes[i] as SVGPathElement | undefined;
      if (c === undefined) {
        c = document.createElementNS(SVG, 'path');
        c.style.setProperty('fill', 'none', 'important');
        c.style.setProperty('stroke-width', String(STROKE), 'important');
        c.style.setProperty('stroke-dasharray', '6 4', 'important');
        svg.appendChild(c);
      }
      c.setAttribute('d', paths[i] ?? '');
      c.style.setProperty('stroke', hueColor(voiceHue(ring.voice)), 'important');
    });
  }

  clear(): void {
    this.revision++;
    this.paths.length = 0;
    this.overlay.close();
    this.svg = null;
  }
}
