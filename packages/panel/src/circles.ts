import { hueColor, voiceHue } from './ui/hue.js';

const SVG = 'http://www.w3.org/2000/svg';

/** A bounded voice's circle, in the units of the positions the mix was given. */
export interface Ring {
  voice: number;
  x: number;
  y: number;
  r: number;
}

/** Where a point in the mix's positions is on screen, in client coordinates. */
export type Screen = (x: number, y: number) => { x: number; y: number };

const same: Screen = (x, y) => ({ x, y });

/** Draws each bounded voice's circle over the page, in the voice's hue. */
export class Circles {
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
      this.svg.setAttribute('data-blits-panel', 'circles');
      Object.assign(this.svg.style, {
        position: 'fixed',
        inset: '0',
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: '2147483646',
        overflow: 'visible',
      });
      document.documentElement.appendChild(this.svg);
    }
    const svg = this.svg;
    while (svg.childNodes.length > rings.length) svg.lastChild?.remove();
    rings.forEach((ring, i) => {
      let c = svg.childNodes[i] as SVGEllipseElement | undefined;
      if (c === undefined) {
        c = document.createElementNS(SVG, 'ellipse');
        c.setAttribute('fill', 'none');
        c.setAttribute('stroke-width', '1.5');
        c.setAttribute('stroke-dasharray', '6 4');
        svg.appendChild(c);
      }
      const at = screen(ring.x, ring.y);
      const right = screen(ring.x + ring.r, ring.y);
      const down = screen(ring.x, ring.y + ring.r);
      c.setAttribute('cx', '0');
      c.setAttribute('cy', '0');
      c.setAttribute('rx', '1');
      c.setAttribute('ry', '1');
      c.setAttribute('vector-effect', 'non-scaling-stroke');
      c.setAttribute(
        'transform',
        `matrix(${right.x - at.x} ${right.y - at.y} ${down.x - at.x} ${down.y - at.y} ${at.x} ${at.y})`,
      );
      c.setAttribute('stroke', hueColor(voiceHue(ring.voice)));
    });
  }

  clear(): void {
    this.svg?.remove();
    this.svg = null;
  }
}
