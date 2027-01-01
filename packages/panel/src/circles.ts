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
/** The arcs a circle starts as, each halved until it cannot be told from its chord. */
const ARCS = 16;
/**
 * How often one arc is halved at most, so a mapping that jumps still ends. What shows of a circle and is
 * narrower than an arc halved this often can stay undrawn.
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
  let broken = false;
  const line = (a: Point, b: Point) => {
    if (a === b) return;
    if (!pen) d += `M${a.x} ${a.y}`;
    d += `L${b.x} ${b.y}`;
    pen = true;
  };
  const lift = () => {
    pen = false;
    broken = true;
  };
  /**
   * Draws from `a` to `b`, too far apart at the last halving to tell a jump from a long arc by. Going on
   * into the longer half, a continuous mapping brings its ends together; one that jumps, or hides
   * what is between them, never does, and the path is broken there.
   */
  const across = (t0: number, a: Point, t1: number, b: Point): void => {
    let [from, to, p, q] = [t0, t1, a, b];
    while (apart(p, q) > STROKE) {
      const tm = (from + to) / 2;
      const m = tm > from && tm < to ? at(tm) : undefined;
      if (m === undefined || !drawn(m)) {
        line(a, p);
        lift();
        line(q, b);
        return;
      }
      if (apart(p, m) > apart(m, q)) [to, q] = [tm, m];
      else [from, p] = [tm, m];
    }
    line(a, b);
  };
  const arc = (t0: number, a: Point, t1: number, b: Point, halvings: number): void => {
    const tm = (t0 + t1) / 2;
    const m = at(tm);
    const whole = drawn(a) && drawn(m) && drawn(b);
    if (whole && flat(a, m, b)) line(a, b);
    else if (halvings > 0) {
      arc(t0, a, tm, m, halvings - 1);
      arc(tm, m, t1, b, halvings - 1);
    } else if (!whole) lift();
    else if (apart(a, m) > apart(m, b)) {
      across(t0, a, tm, m);
      line(m, b);
    } else {
      line(a, m);
      across(tm, m, t1, b);
    }
  };
  const start = at(0);
  let from = start;
  for (let i = 1; i <= ARCS; i++) {
    const to = i === ARCS ? start : at(i / ARCS);
    arc((i - 1) / ARCS, from, i / ARCS, to, HALVINGS);
    from = to;
  }
  return broken ? d : `${d}Z`;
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
    if (this.svg === null) {
      // An svg cannot be a popover itself.
      const el = this.overlay.open();
      if (el === null || revision !== this.revision) return;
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
        c.setAttribute('fill', 'none');
        c.setAttribute('stroke-width', String(STROKE));
        c.setAttribute('stroke-dasharray', '6 4');
        svg.appendChild(c);
      }
      c.setAttribute('d', paths[i] ?? '');
      c.setAttribute('stroke', hueColor(voiceHue(ring.voice)));
    });
  }

  clear(): void {
    this.revision++;
    this.paths.length = 0;
    this.overlay.close();
    this.svg = null;
  }
}
