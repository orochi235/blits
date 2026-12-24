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
/** How often one arc is halved at most, so a mapping that jumps still ends. */
const HALVINGS = 8;

/** How far `p` is from the segment from `a` to `b`. */
function offChord(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const along = len === 0 ? 0 : ((p.x - a.x) * dx + (p.y - a.y) * dy) / len;
  const t = Math.max(0, Math.min(1, along));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

const drawn = (p: Point) => Number.isFinite(p.x) && Number.isFinite(p.y);

/**
 * A ring's boundary as path data, broken where `screen` puts it nowhere finite, as behind a camera.
 * `screen` can be any mapping, so the boundary is followed point by point, not fitted.
 */
function outlineOf(ring: Ring, screen: Screen): string {
  const at = (turn: number): Point => {
    const a = turn * 2 * Math.PI;
    return screen(ring.x + ring.r * Math.cos(a), ring.y + ring.r * Math.sin(a));
  };
  let d = '';
  let pen = false;
  let broken = false;
  const arc = (t0: number, a: Point, t1: number, b: Point, halvings: number): void => {
    const whole = drawn(a) && drawn(b);
    const tm = (t0 + t1) / 2;
    const m = at(tm);
    if (whole && drawn(m) && offChord(m, a, b) <= STROKE / 2) {
      if (!pen) d += `M${a.x} ${a.y}`;
      d += `L${b.x} ${b.y}`;
      pen = true;
    } else if (halvings > 0 && (drawn(a) || drawn(b) || drawn(m))) {
      arc(t0, a, tm, m, halvings - 1);
      arc(tm, m, t1, b, halvings - 1);
    } else if (whole && drawn(m)) {
      if (!pen) d += `M${a.x} ${a.y}`;
      d += `L${m.x} ${m.y}L${b.x} ${b.y}`;
      pen = true;
    } else {
      pen = false;
      broken = true;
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

  /** Draws nothing where `screen` throws, and lets it out. */
  draw(rings: readonly Ring[], screen: Screen = same): void {
    try {
      this.trace(rings, screen);
    } catch (err) {
      this.clear();
      throw err;
    }
  }

  private trace(rings: readonly Ring[], screen: Screen): void {
    if (this.svg === null) {
      this.svg = document.createElementNS(SVG, 'svg');
      Object.assign(this.svg.style, {
        display: 'block',
        width: '100vw',
        height: '100vh',
        overflow: 'visible',
      });
      // An svg cannot be a popover itself.
      const el = this.overlay.open();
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
      c.setAttribute('d', outlineOf(ring, screen));
      c.setAttribute('stroke', hueColor(voiceHue(ring.voice)));
    });
  }

  clear(): void {
    this.overlay.close();
    this.svg = null;
  }
}
